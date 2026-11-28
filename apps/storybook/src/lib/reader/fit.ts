import type { Attachment } from 'svelte/attachments';

/**
 * The words fit their page: the type steps down from its full size, and if that isn't enough the picture gives
 * up a little room, before the text would ever have to scroll. (From Lectern's picture Bible.) On the TV the
 * type never goes below 22px, read from the sofa; a page that still doesn't fit scrolls with the reading.
 *
 * Attach to a page's words box; it sizes [data-story] inside it and sets --picw / --pich on [data-page].
 */
export function fit(tv: boolean): Attachment<HTMLElement> {
	return (node) => {
		const story = node.querySelector<HTMLElement>('[data-story]');
		const leaf = node.closest<HTMLElement>('[data-page]');
		if (!story || !leaf) return;
		const floor = tv ? 22 : 15;
		const over = () => node.scrollHeight > node.clientHeight + 1 || node.scrollWidth > node.clientWidth + 1;
		const run = () => {
			story.style.fontSize = '';
			// A wide picture (a film still) gets more of a wide page, and less of a phone's height.
			const wide = Number(leaf.dataset.ratio) > 1.3;
			const base = wide ? 1.65 : tv ? 1.15 : 1.2;
			leaf.style.setProperty('--picw', `${base}fr`);
			leaf.style.setProperty('--pich', wide ? '34%' : '50%');
			let size = parseFloat(getComputedStyle(story).fontSize);
			let k = 0;
			const room = [1, 0.875, 0.75, 0.625, 0.5]; // of the picture's share of a wide page; on a phone, of its height
			while (over()) {
				if (size > 26) size -= 2;
				else if (k < room.length - 1) k++;
				else if (size > floor) size -= 1;
				else break;
				story.style.fontSize = `${size}px`;
				leaf.style.setProperty('--picw', `${room[k] * base}fr`);
				leaf.style.setProperty('--pich', `${Math.round(room[k] * (wide ? 34 : 50))}%`);
			}
		};
		const ro = new ResizeObserver(run);
		ro.observe(node);
		document.fonts.ready.then(run);
		return () => ro.disconnect();
	};
}
