import fs from "node:fs";
import ts from "typescript";

/**
 * 生产产物后处理：三处语义等价、只影响字节数的改写。
 *
 * 1. `require("obsidian")` 去重：esbuild 每个入口模块各发一次 require，
 *    后续声明改为复用第一个变量（顶层赋值顺序不变）。
 * 2. 入口 interop 收直：esbuild 为 `export default` 生成 `__esModule` 包装
 *    （defineProperty / getter 等约 400B）；本插件只被宿主按 `.default`
 *    取类，直接 `module.exports={default:X}` 即可。
 * 3. 重复字符串字面量提升：把出现多次的字符串提到顶部短变量，等值替换。
 *    只处理表达式位置（属性键、指令、模板串不动），别名避开产物里出现的
 *    所有标识符，避免遮蔽。
 *
 * 失败策略：解析失败直接抛错（不让带病产物进 release）；interop 结构
 * 不认识时跳过该项（继续后面的安全项）。
 */

const RESERVED = new Set([
	"arguments", "await", "break", "case", "catch", "class", "const", "continue",
	"debugger", "default", "delete", "do", "else", "enum", "eval", "export",
	"extends", "false", "finally", "for", "function", "if", "implements",
	"import", "in", "instanceof", "interface", "let", "new", "null", "package",
	"private", "protected", "public", "return", "static", "super", "switch",
	"this", "throw", "true", "try", "typeof", "undefined", "var", "void",
	"while", "with", "yield", "NaN", "Infinity",
]);

function parse(text) {
	return ts.createSourceFile(
		"bundle.js",
		text,
		ts.ScriptTarget.Latest,
		true,
		ts.ScriptKind.JS,
	);
}

/** 属性名/属性访问名不是变量引用：字符串提升跳过前者，interop 泄漏检查
 *  两者都要排除（`this.gt` 只是属性，不是对顶部辅助变量的引用）。 */
function isPropertyName(node) {
	const parent = node.parent;
	if (!parent) {
		return false;
	}
	return (
		(ts.isPropertyAssignment(parent) && parent.name === node)
		|| (ts.isMethodDeclaration(parent) && parent.name === node)
		|| (ts.isGetAccessorDeclaration(parent) && parent.name === node)
		|| (ts.isSetAccessorDeclaration(parent) && parent.name === node)
		|| (ts.isPropertyDeclaration(parent) && parent.name === node)
		|| (ts.isEnumMember(parent) && parent.name === node)
		|| (ts.isPropertyAccessExpression(parent) && parent.name === node)
	);
}

function walk(node, visit) {
	visit(node);
	ts.forEachChild(node, (child) => walk(child, visit));
}

function applyEdits(text, edits) {
	edits.sort((a, b) => b.start - a.start);
	let out = text;
	for (const edit of edits) {
		out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
	}
	return out;
}

/** 顶层 `var X=require("m")`：后续同模块声明直接复用 X。 */
function dedupeRequires(text) {
	const sf = parse(text);
	const firstByModule = new Map();
	const edits = [];
	for (const statement of sf.statements) {
		if (!ts.isVariableStatement(statement)) {
			continue;
		}
		for (const declaration of statement.declarationList.declarations) {
			const init = declaration.initializer;
			if (!init || !ts.isCallExpression(init)) {
				continue;
			}
			const callee = init.expression;
			const arg = init.arguments[0];
			if (
				!ts.isIdentifier(callee)
				|| callee.text !== "require"
				|| !arg
				|| !ts.isStringLiteral(arg)
			) {
				continue;
			}
			const first = firstByModule.get(arg.text);
			if (!first) {
				firstByModule.set(arg.text, declaration.name);
				continue;
			}
			if (!ts.isIdentifier(first)) {
				continue;
			}
			edits.push({
				start: init.getStart(sf),
				end: init.getEnd(),
				text: first.text,
			});
		}
	}
	return applyEdits(text, edits);
}

/** 收直 `export default` 的 interop 头部；结构不认识时原样返回。 */
function collapseInterop(text) {
	const sf = parse(text);
	const statements = sf.statements;
	let exportStatement = null;
	let exportArg = null;
	for (const statement of statements) {
		if (!ts.isExpressionStatement(statement)) {
			continue;
		}
		const expr = statement.expression;
		if (
			ts.isBinaryExpression(expr)
			&& expr.operatorToken.kind === ts.SyntaxKind.EqualsToken
			&& ts.isPropertyAccessExpression(expr.left)
			&& ts.isIdentifier(expr.left.expression)
			&& expr.left.expression.text === "module"
			&& expr.left.name.text === "exports"
			&& ts.isCallExpression(expr.right)
			&& ts.isIdentifier(expr.right.expression)
			&& expr.right.arguments.length === 1
			&& ts.isIdentifier(expr.right.arguments[0])
		) {
			exportStatement = statement;
			exportArg = expr.right.arguments[0];
			break;
		}
	}
	if (!exportStatement || !exportArg) {
		return text;
	}
	// 找出 `ni(X,{default:()=>Y})` 里的类变量 Y。
	let classVar = null;
	for (const statement of statements) {
		if (!ts.isExpressionStatement(statement)) {
			continue;
		}
		const expr = statement.expression;
		if (!ts.isCallExpression(expr) || expr.arguments.length < 2) {
			continue;
		}
		const [target, options] = expr.arguments;
		if (
			!ts.isObjectLiteralExpression(options)
			|| options.properties.length !== 1
		) {
			continue;
		}
		const prop = options.properties[0];
		if (
			!ts.isPropertyAssignment(prop)
			|| prop.name.getText(sf) !== "default"
			|| !ts.isArrowFunction(prop.initializer)
			|| !ts.isIdentifier(prop.initializer.body)
		) {
			continue;
		}
		if (!ts.isIdentifier(target) || target.text !== exportArg.text) {
			continue;
		}
		classVar = prop.initializer.body;
		break;
	}
	if (!classVar) {
		return text;
	}
	// 头部声明的辅助标识符必须在后面不再作为变量引用（属性名如 `.gt` 不算）。
	const headerNames = new Set();
	let headerEnd = exportStatement.getEnd();
	for (const statement of statements) {
		if (statement.getStart(sf) >= headerEnd) {
			break;
		}
		if (ts.isVariableStatement(statement)) {
			for (const declaration of statement.declarationList.declarations) {
				if (ts.isIdentifier(declaration.name)) {
					headerNames.add(declaration.name.text);
				}
			}
		}
	}
	if (headerNames.size === 0) {
		return text;
	}
	let leaked = false;
	walk(sf, (node) => {
		if (leaked || !ts.isIdentifier(node)) {
			return;
		}
		if (node.getStart(sf) < headerEnd || isPropertyName(node)) {
			return;
		}
		if (headerNames.has(node.text)) {
			leaked = true;
		}
	});
	if (leaked) {
		return text;
	}
	// 头部从 directive 之后的第一条语句开始；没有 directive 时保留 banner
	// 注释，从第一条语句本体开始删。
	const first = statements[0];
	let removeStart = first ? first.getStart(sf) : 0;
	if (
		first
		&& ts.isExpressionStatement(first)
		&& ts.isStringLiteral(first.expression)
	) {
		removeStart = first.getEnd();
	}
	if (removeStart >= headerEnd) {
		return text;
	}
	const before = text.slice(0, removeStart);
	const after = text.slice(headerEnd);
	return (
		before
		+ after
		+ `module.exports={default:${classVar.text}};`
	);
}

/** 重复字符串字面量提升：只动表达式位置，别名避开全部既有标识符。 */
function hoistStrings(text) {
	const sf = parse(text);
	const taken = new Set();
	const groups = new Map();
	const skips = new Set();
	walk(sf, (node) => {
		if (ts.isIdentifier(node) || ts.isPrivateIdentifier(node)) {
			taken.add(node.text);
		}
		if (!ts.isStringLiteral(node)) {
			return;
		}
		const parent = node.parent;
		if (ts.isExpressionStatement(parent)) {
			skips.add(node.getStart(sf));
			return;
		}
		if (isPropertyName(node)) {
			return;
		}
		const start = node.getStart(sf);
		const raw = text.slice(start, node.getEnd());
		const group = groups.get(node.text) ?? { raw, nodes: [] };
		group.nodes.push({ start, end: node.getEnd() });
		groups.set(node.text, group);
	});
	const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
	let cursor = 0;
	const nextFree = () => {
		for (;;) {
			let index = cursor++;
			let name = "";
			let length = 1;
			while (index >= Math.pow(alphabet.length, length)) {
				index -= Math.pow(alphabet.length, length);
				length += 1;
			}
			for (let i = 0; i < length; i++) {
				name = alphabet[index % alphabet.length] + name;
				index = Math.floor(index / alphabet.length);
			}
			if (!taken.has(name) && !RESERVED.has(name)) {
				taken.add(name);
				return name;
			}
		}
	};
	const candidates = [...groups.entries()]
		.filter(([, group]) => group.nodes.length > 1)
		.sort((a, b) => b[1].nodes.length * b[1].raw.length - a[1].nodes.length * a[1].raw.length);
	const picks = [];
	for (const [, group] of candidates) {
		const count = group.nodes.length;
		const rawLength = group.raw.length;
		const name = nextFree();
		// 最坏情况下每个替换点两侧各补 1 个空格（`return"x"` / `"x"in y`）。
		const gain = count * (rawLength - name.length - 2) - (name.length + 2 + rawLength);
		if (gain > 3) {
			picks.push({ raw: group.raw, name, nodes: group.nodes });
		}
	}
	if (picks.length === 0) {
		return text;
	}
	const isWordChar = (char) => /[A-Za-z0-9_$]/.test(char ?? "");
	const edits = [];
	for (const pick of picks) {
		for (const node of pick.nodes) {
			// 字面量与相邻 token 之间可能没有空白（压缩产物 `return"x"`、
			// `"x"in y`）：用标识符替换时必须补空格，否则 token 会粘连。
			const lead = isWordChar(text[node.start - 1]) ? " " : "";
			const trail = isWordChar(text[node.end]) ? " " : "";
			edits.push({
				start: node.start,
				end: node.end,
				text: `${lead}${pick.name}${trail}`,
			});
		}
	}
	let out = applyEdits(text, edits);
	const declaration = `var ${picks.map((p) => `${p.name}=${p.raw}`).join(",")};`;
	const first = sf.statements[0];
	let insertAt = 0;
	if (
		first
		&& ts.isExpressionStatement(first)
		&& ts.isStringLiteral(first.expression)
	) {
		// 位置以原文计；edits 都在其后，前面部分未变。
		insertAt = first.getEnd();
	}
	return out.slice(0, insertAt) + declaration + out.slice(insertAt);
}

/** 后处理入口：返回处理前后的字节数（构建日志用）。 */
export function slimBundle(file) {
	const before = fs.readFileSync(file);
	let text = before.toString("utf8");
	text = dedupeRequires(text);
	text = collapseInterop(text);
	text = hoistStrings(text);
	if (text !== before.toString("utf8")) {
		fs.writeFileSync(file, text);
	}
	return { before: before.length, after: Buffer.byteLength(text) };
}
