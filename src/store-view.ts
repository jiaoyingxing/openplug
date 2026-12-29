import {
	App,
	ExtraButtonComponent,
	FuzzyMatch,
	FuzzySuggestModal,
	setIcon,
} from "obsidian";

import { createPager, PagerHandle } from "./pager";
import { getPresetTranslation } from "./preset-translations";
import {
	buildDefaultCategoryOptions,
	buildThemeCategoryOption,
	CategoryOption,
	fetchStoreFacets,
	fetchStorePage,
	fetchThemePage,
	formatDownloads,
	formatUpdated,
	getCategoryMeta,
	STORE_ONLINE_ENABLED,
	STORE_PAGE_SIZE,
	StoreDetailMeta,
	StoreHitDocument,
	StorePage,
	StoreSort,
	THEME_CATEGORY_SLUG,
} from "./store";
import {
	uiAddClass,
	uiButton,
	uiDiv,
	uiDivText,
	uiEl,
	uiOnClick,
	uiRemoveClass,
	uiSetAttr,
	uiSpan,
	uiSpanText,
	uiToggleClass,
} from "./dom";

/** 商店数据不可用的统一错误文案（开关关闭与请求失败共用一处）。 */
const STORE_UNAVAILABLE_MESSAGE = "插件市场数据暂时不可用，请稍后重试。";

/**
 * 分类筛选：添加按钮常驻顶部搜索行右侧；chips + 排序在下一行；
 * 结果卡只在已选分类且未搜索时出现在正文。顶部「主题」合成分类走
 * 官方主题索引，与插件分类互斥（主题没有 tags，两者不混选）。
 */
export class StoreSection {
	private readonly _app: App;
	private readonly _openPlugin: (id: string, meta: StoreDetailMeta) => void;
	private readonly _openTheme: (name: string, meta: StoreDetailMeta) => void;

	private readonly _selectedTags = new Set<string>();
	private _sort: StoreSort = "downloads";
	private _page = 1;
	private _pages = 1;
	private _categoryOptions: CategoryOption[] = buildDefaultCategoryOptions();
	private _categoriesLoaded = false;
	private _categoriesPromise: Promise<void> | null = null;
	private _requestSeq = 0;
	private _loading = false;
	private _disposed = false;
	private _searchActive = false;
	private _lastResult: StorePage | null = null;
	private _lastResultKey = "";
	private _modal: CategoryModal | null = null;

	private _addButtonRootEl: HTMLElement | null = null;
	private _resultsRootEl: HTMLElement | null = null;
	private _anchorEl: HTMLElement | null = null;
	private _chipsEl: HTMLElement | null = null;
	private _statusEl: HTMLElement | null = null;
	private _listEl: HTMLElement | null = null;
	private _pager: PagerHandle | null = null;

	constructor(
		app: App,
		openPlugin: (id: string, meta: StoreDetailMeta) => void,
		openTheme: (name: string, meta: StoreDetailMeta) => void,
	) {
		this._app = app;
		this._openPlugin = openPlugin;
		this._openTheme = openTheme;
	}

	mountAddButton(host: HTMLElement): void {
		if (this._disposed) {
			return;
		}
		if (this._addButtonRootEl !== host) {
			this._addButtonRootEl?.empty();
			uiRemoveClass(this._addButtonRootEl, "op-store-add-host");
			host.empty();
			uiAddClass(host, "op-store-add-host");
			this._addButtonRootEl = host;
			this._buildAddButton(host);
		}
	}

	mountResults(container: HTMLElement): void {
		if (this._disposed) {
			return;
		}
		this._anchorEl = container;
		if (!this._resultsRootEl) {
			container.empty();
			this._resultsRootEl = uiDiv(container, "op-store");
			this._buildResults(this._resultsRootEl);
		} else {
			container.empty();
			container.appendChild(this._resultsRootEl);
		}
		this._renderChips();
		this._updateVisibility();
		// 分类 facet 只在真正打开分类弹窗时拉（首次点「分类筛选」）。
		// 主页每次挂载都预拉会让冷启动多背一次 key 页（66KB）+ facet 请求，
		// 而默认 8 个分类已够开局使用。
		if (this._selectedTags.size === 0 || this._searchActive) {
			return;
		}
		const key = this._currentKey();
		if (this._lastResult && this._lastResultKey === key) {
			this._renderResults(this._lastResult, this._isThemeMode());
		} else if (!this._loading) {
			void this._refreshResults();
		}
	}

	setSearchActive(active: boolean): void {
		if (this._searchActive === active) {
			return;
		}
		this._searchActive = active;
		this._updateVisibility();
	}

	dispose(): void {
		this._disposed = true;
		this._requestSeq += 1;
		this._modal?.close();
		this._modal = null;
		this._addButtonRootEl?.empty();
		uiRemoveClass(this._addButtonRootEl, "op-store-add-host");
		this._addButtonRootEl = null;
		this._resultsRootEl?.remove();
		this._resultsRootEl = null;
	}

	isSelected(slug: string): boolean {
		return this._selectedTags.has(slug);
	}

	getCategoryOptions(): CategoryOption[] {
		return [buildThemeCategoryOption(), ...this._categoryOptions];
	}

	onModalClosed(modal: CategoryModal): void {
		if (this._modal === modal) {
			this._modal = null;
		}
	}

	clearCategories(): void {
		if (this._disposed || this._selectedTags.size === 0) {
			return;
		}
		this._selectedTags.clear();
		this._page = 1;
		this._renderChips();
		this._updateVisibility();
	}

	toggleCategory(slug: string): void {
		if (this._disposed) {
			return;
		}
		if (this._selectedTags.has(slug)) {
			this._selectedTags.delete(slug);
		} else {
			// 主题与插件分类互斥：互不相同的结果集与筛选条件不混在一张卡里。
			if (slug === THEME_CATEGORY_SLUG) {
				this._selectedTags.clear();
			} else {
				this._selectedTags.delete(THEME_CATEGORY_SLUG);
			}
			this._selectedTags.add(slug);
		}
		const active = this._selectedTags.size > 0;
		this._renderChips();
		this._page = 1;
		this._updateVisibility();
		if (active) {
			void this._refreshResults();
		}
	}

	private _isThemeMode(): boolean {
		return this._selectedTags.has(THEME_CATEGORY_SLUG);
	}

	private _buildAddButton(host: HTMLElement): void {
		const add = uiEl(host, "button", "op-store-add");
		const addIcon = uiSpan(add, "op-store-add-icon");
		setIcon(addIcon, "plus");
		uiSpan(add, { text: "分类筛选" });
		uiOnClick(add, () => this._openCategoryModal());
	}

	private _buildResults(card: HTMLElement): void {
		const filterRow = uiDiv(card, "op-store-toolbar");
		this._chipsEl = uiDiv(filterRow, "op-store-chips is-hidden");
		this._chipsEl.setAttribute("role", "list");
		const controls = uiDiv(filterRow, "op-store-controls");
		const sortEl = uiEl(controls, "select", "dropdown");
		sortEl.setAttribute("aria-label", "排序");
		uiEl(sortEl, "option", { value: "downloads", text: "热门" });
		uiEl(sortEl, "option", { value: "updated", text: "最近更新" });
		uiEl(sortEl, "option", { value: "name", text: "名称" });
		sortEl.value = this._sort;
		sortEl.addEventListener("change", () => {
			this._sort = sortEl.value as StoreSort;
			this._page = 1;
			void this._refreshResults();
		});
		const clear = uiEl(controls, "button", "op-close op-store-clear");
		setIcon(clear, "x");
		clear.setAttribute("aria-label", "清空筛选");
		uiOnClick(clear, () => this.clearCategories());

		this._statusEl = uiDiv(card, "op-store-status is-hidden");
		this._listEl = uiDiv(card, "op-store-list is-hidden");

		this._pager = createPager(
			card,
			() => this._changePage(-1),
			() => this._changePage(1),
		);
	}

	private _openCategoryModal(): void {
		if (this._disposed || this._modal) {
			return;
		}
		const modal = new CategoryModal(this._app, this);
		this._modal = modal;
		// 首次点开时才拉 facet；到达后重算已打开弹窗的建议列表，否则首开
		// 只显示默认 8 个分类，关闭重开才看到完整列表（2026-12-02 宿主实测）。
		void this._loadCategories().then(() => {
			if (this._modal === modal) {
				modal.refreshSuggestions();
			}
		});
		modal.open();
	}

	private _updateVisibility(): void {
		const active = this._selectedTags.size > 0;
		uiToggleClass(
			this._resultsRootEl,
			"is-hidden",
			!active || this._searchActive,
		);
		if (active) {
			return;
		}
		this._requestSeq += 1;
		this._loading = false;
		uiAddClass(this._statusEl, "is-hidden");
		this._statusEl?.empty();
		this._pager?.hide();
		this._listEl?.empty();
		this._lastResult = null;
		this._lastResultKey = "";
	}

	private async _loadCategories(): Promise<void> {
		if (!STORE_ONLINE_ENABLED || this._categoriesLoaded) {
			return;
		}
		// 进行中的请求共享同一 promise：并发调用都等到 facet 真正落表。
		if (!this._categoriesPromise) {
			this._categoriesPromise = (async () => {
				try {
					this._categoryOptions = await fetchStoreFacets();
					this._categoriesLoaded = true;
				} catch {
					// 保留默认 8 个官方分类；结果区仍按自己的错误态提示
				}
			})().finally(() => {
				this._categoriesPromise = null;
			});
		}
		return this._categoriesPromise;
	}

	private _currentKey(): string {
		return `${Array.from(this._selectedTags).sort().join(",")}|${this._sort}|${this._page}`;
	}

	private async _refreshResults(): Promise<void> {
		if (this._disposed || this._selectedTags.size === 0) {
			return;
		}
		if (!STORE_ONLINE_ENABLED) {
			this._renderError(STORE_UNAVAILABLE_MESSAGE, false);
			return;
		}
		const seq = ++this._requestSeq;
		const themeMode = this._isThemeMode();
		this._loading = true;
		this._setStatus(themeMode ? "正在加载主题…" : "正在加载插件…");
		this._listEl?.empty();
		uiAddClass(this._listEl, "is-hidden");
		this._pager?.hide();
		const key = this._currentKey();
		try {
			const result = themeMode
				? await fetchThemePage(this._sort, this._page)
				: await fetchStorePage(
						Array.from(this._selectedTags),
						this._sort,
						this._page,
					);
			if (this._disposed || seq !== this._requestSeq) {
				return;
			}
			this._lastResult = result;
			this._lastResultKey = key;
			this._loading = false;
			this._renderResults(result, themeMode);
		} catch {
			if (this._disposed || seq !== this._requestSeq) {
				return;
			}
			this._loading = false;
			this._renderError(STORE_UNAVAILABLE_MESSAGE);
		}
	}

	private _setStatus(text: string): void {
		const el = this._statusEl;
		if (!el) {
			return;
		}
		el.empty();
		uiRemoveClass(el, "is-hidden");
		uiRemoveClass(el, "is-error");
		uiSpan(el, { text });
	}

	private _renderError(message: string, retry = true): void {
		this._listEl?.empty();
		uiAddClass(this._listEl, "is-hidden");
		this._pager?.hide();
		const el = this._statusEl;
		if (!el) {
			return;
		}
		el.empty();
		uiRemoveClass(el, "is-hidden");
		uiAddClass(el, "is-error");
		uiSpan(el, { text: message });
		if (retry && STORE_ONLINE_ENABLED) {
			const button = uiButton(el, "op-store-retry", "重试");
			uiOnClick(button, () => {
				void this._loadCategories();
				void this._refreshResults();
			});
		}
	}

	private _renderResults(result: StorePage, themeMode: boolean): void {
		uiAddClass(this._statusEl, "is-hidden");
		this._statusEl?.empty();
		const list = this._listEl;
		if (!list) {
			return;
		}
		list.empty();
		uiRemoveClass(list, "is-hidden");
		const pages = Math.max(1, Math.ceil(result.found / STORE_PAGE_SIZE));
		if (this._page > pages) {
			this._page = pages;
			void this._refreshResults();
			return;
		}
		this._pages = pages;
		if (result.hits.length === 0) {
			uiDivText(
				list,
				"op-store-empty",
				themeMode ? "这个分类下暂时没有主题。" : "这个分类下暂时没有插件。",
			);
			this._pager?.hide();
			return;
		}
		for (const hit of result.hits) {
			const doc = hit.document;
			if (doc?.slug) {
				this._renderRow(list, doc, themeMode);
			}
		}
		this._pager?.setPage(this._page, pages);
	}

	private _renderRow(
		list: HTMLElement,
		doc: StoreHitDocument,
		themeMode: boolean,
	): void {
		const slug = doc.slug;
		if (!slug) {
			return;
		}
		const row = uiDiv(list, "op-result op-store-row");
		uiSetAttr(row, "role", "button");
		uiSetAttr(row, "tabindex", "0");
		const head = uiDiv(row, "op-result-head");
		uiDivText(head, "op-result-name", doc.name ?? slug);

		const parts: string[] = [];
		const author = doc.authors?.join(", ").trim() ?? "";
		if (author) {
			parts.push(author);
		}
		if (typeof doc.downloads === "number") {
			parts.push(`${formatDownloads(doc.downloads)}次下载`);
		}
		const updated = formatUpdated(doc.latest_release_at);
		if (updated) {
			parts.push(`上次更新 ${updated}`);
		}
		if (parts.length > 0) {
			uiDivText(row, "op-result-desc", parts.join(" · "));
		}
		if (doc.short_desc) {
			uiDivText(row, "op-result-desc op-store-desc", doc.short_desc);
			// 预置简翻以插件 id 为键；主题不复用，避免同名 slug 串译。
			const preset = themeMode ? undefined : getPresetTranslation(slug);
			if (preset) {
				uiDivText(row, "op-result-trans op-desc-trans", preset);
			}
		}

		const meta: StoreDetailMeta = {
			downloads:
				typeof doc.downloads === "number"
					? formatDownloads(doc.downloads)
					: "",
			updated,
		};
		const open = (): void => {
			if (themeMode) {
				this._openTheme(doc.name ?? slug, meta);
			} else {
				this._openPlugin(slug, meta);
			}
		};
		uiOnClick(row, open);
		row.addEventListener("keydown", (event) => {
			if (event.key === "Enter" || event.key === " ") {
				event.preventDefault();
				open();
			}
		});
	}

	private _changePage(delta: number): void {
		const next = Math.min(this._pages, Math.max(1, this._page + delta));
		if (next === this._page) {
			return;
		}
		this._page = next;
		this._anchorEl?.scrollIntoView({ block: "start" });
		void this._refreshResults();
	}

	private _renderChips(): void {
		const el = this._chipsEl;
		if (!el) {
			return;
		}
		el.empty();
		if (this._selectedTags.size === 0) {
			uiAddClass(el, "is-hidden");
			return;
		}
		uiRemoveClass(el, "is-hidden");
		for (const slug of this._selectedTags) {
			const meta = getCategoryMeta(slug);
			const chip = uiDiv(el, {
				cls: "op-store-chip",
				attr: { role: "listitem" },
			});
			uiSpanText(chip, "op-store-chip-label", meta.label);
			const remove = new ExtraButtonComponent(chip);
			remove.setIcon("x");
			remove.setTooltip(`移除 ${meta.label}`);
			remove.onClick(() => this.toggleCategory(slug));
			uiAddClass(remove.extraSettingsEl, "op-store-chip-remove");
			remove.extraSettingsEl.setAttribute(
				"aria-label",
				`移除 ${meta.label}`,
			);
		}
	}
}

/** 官方 FuzzySuggestModal：搜索、键盘、空态、关闭都由宿主接管。 */
class CategoryModal extends FuzzySuggestModal<CategoryOption> {
	private readonly _store: StoreSection;

	constructor(app: App, store: StoreSection) {
		super(app);
		this._store = store;
		this.limit = 100;
		this.emptyStateText = "无匹配分类";
	}

	onOpen(): void {
		void super.onOpen();
		this.setTitle("添加分类");
		this.setPlaceholder("搜索分类…");
		this.setInstructions([
			{ command: "↑↓", purpose: "移动" },
			{ command: "↵", purpose: "添加" },
			{ command: "esc", purpose: "关闭" },
		]);
	}

	getItems(): CategoryOption[] {
		return this._store.getCategoryOptions();
	}

	getItemText(item: CategoryOption): string {
		return `${item.label} ${item.slug}`;
	}

	renderSuggestion(match: FuzzyMatch<CategoryOption>, el: HTMLElement): void {
		const option = match.item;
		uiAddClass(el, "op-store-suggest-item");
		el.empty();
		const icon = uiSpan(el, "op-store-suggest-icon");
		if (option.slug === THEME_CATEGORY_SLUG) {
			uiAddClass(icon, "op-store-suggest-theme");
		}
		setIcon(icon, option.icon);
		if (!icon.querySelector("svg")) {
			icon.empty();
			setIcon(icon, "tag");
		}
		uiSpanText(el, "op-store-suggest-label", option.label);
		if (option.count !== null) {
			uiSpanText(el, "op-store-suggest-count", option.count.toLocaleString("zh-CN"));
		}
		const check = uiSpan(el, "op-store-suggest-check");
		if (this._store.isSelected(option.slug)) {
			setIcon(check, "check");
		}
	}

	onChooseItem(
		item: CategoryOption,
		_evt: MouseEvent | KeyboardEvent,
	): void {
		this._store.toggleCategory(item.slug);
	}

	onClose(): void {
		this._store.onModalClosed(this);
		super.onClose();
	}

	/** facet 迟到时重算建议列表：向宿主的输入框派发 input 事件，它按当前
	 *  过滤词重跑 `getItems()`（2026-12-02 宿主实测：首开只列 8 个默认分类，
	 *  事件后 8 → 78）。 */
	refreshSuggestions(): void {
		this.inputEl.dispatchEvent(new Event("input", { bubbles: true }));
	}
}
