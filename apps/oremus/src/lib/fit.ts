import type { Attachment } from 'svelte/attachments';

/**
 * Keeps a box's text inside it: sets --fit on the box, stepping it down until nothing overflows.
 * The box's type sizes multiply by var(--fit, 1). Runs again whenever the text changes.
 *
 *   <div class="text-[calc(22px*var(--fit,1))]" {@attach shrinkToFit()}>…</div>
 */
export function shrinkToFit(steps: number[] = [1, 0.94, 0.88, 0.82, 0.76]): Attachment<HTMLElement> {
	return (node) => {
		const fit = () => {
			for (const k of steps) {
				node.style.setProperty('--fit', String(k));
				if (node.scrollHeight <= node.clientHeight + 1 && node.scrollWidth <= node.clientWidth + 1) break;
			}
		};
		fit();
		const changes = new MutationObserver(fit);
		changes.observe(node, { childList: true, characterData: true, subtree: true });
		const resized = new ResizeObserver(fit);
		resized.observe(node);
		document.fonts?.ready.then(fit);
		return () => {
			changes.disconnect();
			resized.disconnect();
		};
	};
}
