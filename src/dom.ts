/**
 * DOM 高频操作的本地薄封装（2026-12-03 构筑物减负）：
 * 源码仍用宿主 API 语义，构建后每个调用点少一次长属性名。
 * 只做一一转发，不加分支、不改行为；`ui*` 前缀避免与局部变量重名。
 * 可选链调用（`el?.empty()`）由封装内的空值判断承接，参数均为无副作用的
 * 字面量或已有值，短路语义不变。
 */

export function uiDiv(
	parent: Node,
	options?: DomElementInfo | string,
): HTMLDivElement {
	return parent.createDiv(options);
}

export function uiSpan(
	parent: Node,
	options?: DomElementInfo | string,
): HTMLSpanElement {
	return parent.createSpan(options);
}

export function uiEl<K extends keyof HTMLElementTagNameMap>(
	parent: Node,
	tag: K,
	options?: DomElementInfo | string,
): HTMLElementTagNameMap[K] {
	return parent.createEl(tag, options);
}

/** `{ cls, text }` 是最常见的建元素形态：类别 + 文本来回转发。 */
export function uiDivText(
	parent: Node,
	cls: string | string[],
	text: string | DocumentFragment,
): HTMLDivElement {
	return parent.createDiv({ cls, text });
}

export function uiSpanText(
	parent: Node,
	cls: string | string[],
	text: string | DocumentFragment,
): HTMLSpanElement {
	return parent.createSpan({ cls, text });
}

export function uiButton(
	parent: Node,
	cls: string | string[],
	text: string | DocumentFragment,
): HTMLButtonElement {
	return parent.createEl("button", { cls, text });
}

export function uiOnClick(
	el: HTMLElement | null | undefined,
	handler: (event: MouseEvent) => void,
): void {
	el?.addEventListener("click", handler);
}

export function uiEmpty(el: Node | null | undefined): void {
	el?.empty();
}

export function uiSetText(
	el: Element | null | undefined,
	text: string | DocumentFragment,
): void {
	el?.setText(text);
}

export function uiAddClass(
	el: Element | null | undefined,
	...classes: string[]
): void {
	el?.addClass(...classes);
}

export function uiRemoveClass(
	el: Element | null | undefined,
	...classes: string[]
): void {
	el?.removeClass(...classes);
}

export function uiToggleClass(
	el: Element | null | undefined,
	classes: string | string[],
	value: boolean,
): void {
	el?.toggleClass(classes, value);
}

export function uiSetAttr(
	el: Element | null | undefined,
	name: string,
	value: string | number | boolean | null,
): void {
	el?.setAttr(name, value);
}
