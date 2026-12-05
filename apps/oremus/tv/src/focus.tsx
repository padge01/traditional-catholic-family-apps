/**
 * TV remote & keyboard focus layer:
 * - On native Android TV / Apple TV, React Native's built-in focus engine handles D-pad movement and BackHandler handles Back.
 * - On Web TV preview, arrow keys move focus spatially to the nearest visible focusable control (no empty-region focus traps!),
 *   Enter/Space activates it, and Escape/Backspace triggers Back.
 */
import { useEffect } from 'react';
import { BackHandler, Platform } from 'react-native';

export type RemoteKey = 'up' | 'down' | 'left' | 'right' | 'select' | 'back';

const backStack: (() => boolean)[] = [];

/** Registers a Back handler; the most recently mounted screen/modal gets first crack at Back. */
export function useBackHandler(handler: () => boolean) {
	useEffect(() => {
		backStack.push(handler);
		const sub = Platform.OS !== 'web' ? BackHandler.addEventListener('hardwareBackPress', handler) : null;
		return () => {
			sub?.remove();
			const idx = backStack.lastIndexOf(handler);
			if (idx >= 0) backStack.splice(idx, 1);
		};
	}, [handler]);
}

function getFocusableElements(): HTMLElement[] {
	if (Platform.OS !== 'web' || typeof document === 'undefined') return [];
	// If a modal scope is open, restrict focus strictly to controls inside it so nothing leaks behind the modal.
	const modals = [...document.querySelectorAll<HTMLElement>('[data-tv-scope="modal"]')].filter((el) => el.offsetParent !== null);
	const root: ParentNode = modals.at(-1) ?? document;
	return [...root.querySelectorAll<HTMLElement>('[data-tv-focusable="true"]')].filter((el) => {
		if (el.getAttribute('aria-disabled') === 'true') return false;
		const r = el.getBoundingClientRect();
		return r.width > 0 && r.height > 0;
	});
}

function moveSpatial(dir: 'up' | 'down' | 'left' | 'right') {
	const items = getFocusableElements();
	if (!items.length) return;
	const active = document.activeElement as HTMLElement | null;
	if (!active || !items.includes(active)) {
		const preferred = items.find((el) => el.getAttribute('data-tv-preferred') === 'true') ?? items[0];
		preferred.focus();
		return;
	}
	const cur = active.getBoundingClientRect();
	const cx = cur.left + cur.width / 2;
	const cy = cur.top + cur.height / 2;

	let best: HTMLElement | null = null;
	let bestScore = Infinity;

	for (const el of items) {
		if (el === active) continue;
		const r = el.getBoundingClientRect();
		const tx = r.left + r.width / 2;
		const ty = r.top + r.height / 2;
		const dx = tx - cx;
		const dy = ty - cy;

		if (dir === 'right' && dx <= 4) continue;
		if (dir === 'left' && dx >= -4) continue;
		if (dir === 'down' && dy <= 4) continue;
		if (dir === 'up' && dy >= -4) continue;

		// Primary axis distance + weighted perpendicular offset keeps row/column navigation crisp and predictable.
		const primary = dir === 'left' || dir === 'right' ? Math.abs(dx) : Math.abs(dy);
		const cross = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
		const score = primary + cross * 2.4;
		if (score < bestScore) {
			bestScore = score;
			best = el;
		}
	}

	if (best) best.focus();
}

export function triggerRemoteKey(key: RemoteKey) {
	if (Platform.OS !== 'web' || typeof document === 'undefined') return;
	if (key === 'back') {
		for (let i = backStack.length - 1; i >= 0; i--) {
			if (backStack[i]()) return;
		}
		return;
	}
	if (key === 'select') {
		const items = getFocusableElements();
		const active = document.activeElement as HTMLElement | null;
		if (active && items.includes(active)) active.click();
		else if (items[0]) items[0].focus();
		return;
	}
	moveSpatial(key);
}

/** Ensures a sensible element receives focus on web preview whenever a screen or modal changes. */
export function focusPreferred(delayMs = 40) {
	if (Platform.OS !== 'web' || typeof document === 'undefined') return;
	setTimeout(() => {
		const items = getFocusableElements();
		if (!items.length) return;
		const active = document.activeElement as HTMLElement | null;
		if (active && items.includes(active)) return;
		const preferred = items.find((el) => el.getAttribute('data-tv-preferred') === 'true') ?? items[0];
		preferred.focus();
	}, delayMs);
}

/** Hooks up keyboard arrow / Enter / Escape keys on web preview to act like a real TV remote. */
export function useWebRemoteKeys() {
	useEffect(() => {
		if (Platform.OS !== 'web' || typeof window === 'undefined') return;
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.altKey || e.ctrlKey || e.metaKey) return;
			if (e.key === 'ArrowUp') {
				e.preventDefault();
				triggerRemoteKey('up');
			} else if (e.key === 'ArrowDown') {
				e.preventDefault();
				triggerRemoteKey('down');
			} else if (e.key === 'ArrowLeft') {
				e.preventDefault();
				triggerRemoteKey('left');
			} else if (e.key === 'ArrowRight') {
				e.preventDefault();
				triggerRemoteKey('right');
			} else if (e.key === 'Enter' || e.key === ' ') {
				const items = getFocusableElements();
				const active = document.activeElement as HTMLElement | null;
				if (active && items.includes(active)) {
					e.preventDefault();
					active.click();
				}
			} else if (e.key === 'Escape' || e.key === 'Backspace') {
				e.preventDefault();
				triggerRemoteKey('back');
			}
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, []);
}
