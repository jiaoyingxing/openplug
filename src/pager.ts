import {
	uiAddClass,
	uiButton,
	uiDiv,
	uiOnClick,
	uiRemoveClass,
	uiSetText,
	uiSpan,
} from "./dom";

/**
 * 列表翻页条：上一页 / 第 X / Y 页 / 下一页。
 *
 * 只负责呈现与按钮状态（页码文本、首尾禁用、只有一页时整条隐藏）；页码、
 * 数据切片与翻页后的刷新由调用方持有——商店是服务端分页（翻页重新请求，
 * 带请求竞态与错误态），主页「插件更新」是本地切片（翻页不重新检查），
 * 失败与恢复路径不同，不合并状态机。
 */
export interface PagerHandle {
	/** 落笔当前页；只有一页时整条隐藏。 */
	setPage(page: number, pages: number): void;
	/** 隐藏翻页条（加载中、错误态、结果清空时调用）。 */
	hide(): void;
}

export function createPager(
	parent: HTMLElement,
	onPrev: () => void,
	onNext: () => void,
): PagerHandle {
	const el = uiDiv(parent, "op-pager is-hidden");
	const prev = uiButton(el, "op-pager-btn", "上一页");
	const info = uiSpan(el);
	const next = uiButton(el, "op-pager-btn", "下一页");
	uiOnClick(prev, onPrev);
	uiOnClick(next, onNext);
	return {
		setPage(page, pages) {
			if (pages <= 1) {
				uiAddClass(el, "is-hidden");
				return;
			}
			uiRemoveClass(el, "is-hidden");
			uiSetText(info, `第 ${page} / ${pages} 页`);
			prev.disabled = page <= 1;
			next.disabled = page >= pages;
		},
		hide() {
			uiAddClass(el, "is-hidden");
		},
	};
}
