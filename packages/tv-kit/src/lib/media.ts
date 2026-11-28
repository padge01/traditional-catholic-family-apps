/**
 * media-chrome on a TV remote. media-chrome keeps its own auto-hide and keyboard handling; this
 * attachment only makes them agree with spatial focus:
 *
 *   <media-controller {@attach tvMedia({ id: 'film' })} autohide="4">…</media-controller>
 *
 * - the controller is an area: arrows move between its controls;
 * - its arrow hotkeys are turned off, so arrows move focus instead of seeking (the time range
 *   still seeks with arrows while it has focus, and ±seek buttons are easier on a remote);
 * - when media-chrome hides the controls, focus moves off them onto the player itself, so OK can
 *   never press an invisible button. There, OK plays or pauses, and the first arrow brings the
 *   controls back with focus on the last control used.
 */
import type { Attachment } from 'svelte/attachments';
import { registerArea, restoreFocus, type AreaOptions } from './spatial.js';

const NO_ARROWS = 'noarrowleft noarrowright noarrowup noarrowdown';

export function tvMedia(opts: AreaOptions = {}): Attachment<HTMLElement> {
	return (node) => {
		if (!node.hasAttribute('tabindex')) node.tabIndex = -1;
		const hotkeys = node.getAttribute('hotkeys');
		node.setAttribute('hotkeys', [hotkeys, NO_ARROWS].filter(Boolean).join(' '));
		const unregister = registerArea(node, opts);

		const onInactive = (e: Event) => {
			const active = document.activeElement;
			if ((e as CustomEvent<boolean>).detail && active && active !== node && node.contains(active)) {
				restoreFocus(node.dataset.tvKey);
			}
		};
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== 'Enter' || e.target !== node) return;
			e.preventDefault();
			const request = node.hasAttribute('mediapaused') ? 'mediaplayrequest' : 'mediapauserequest';
			node.dispatchEvent(new CustomEvent(request, { composed: true, bubbles: true }));
		};
		node.addEventListener('userinactivechange', onInactive);
		node.addEventListener('keydown', onKey);
		return () => {
			node.removeEventListener('userinactivechange', onInactive);
			node.removeEventListener('keydown', onKey);
			if (hotkeys === null) node.removeAttribute('hotkeys');
			else node.setAttribute('hotkeys', hotkeys);
			unregister();
		};
	};
}
