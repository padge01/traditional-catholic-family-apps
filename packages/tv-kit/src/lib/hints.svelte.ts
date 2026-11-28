/**
 * The brief key hint: one line of remote keys, shown for a few seconds after a key press, in one
 * place at the foot of the screen, so hints never pile up or overlap. Screens say what their keys do:
 *
 *   $effect(() => setKeyHints([{ key: 'OK', label: 'Read to me' }, { key: '◀ ▶', label: 'Turn the page' }]));
 */
import { untrack } from 'svelte';

export interface KeyHint {
	key: string;
	label: string;
}

export const keyHints = $state({ items: [] as KeyHint[], shown: false });

let timer: ReturnType<typeof setTimeout> | undefined;

/** Sets this screen's hints. Returns a function that puts the previous ones back (for $effect). */
export function setKeyHints(items: KeyHint[]): () => void {
	const before = untrack(() => keyHints.items);
	keyHints.items = items;
	return () => {
		if (untrack(() => keyHints.items) === items) keyHints.items = before;
	};
}

/** Shows the hints for a while; called by TvKit after each key press. */
export function flashKeyHints(ms = 3500) {
	if (!keyHints.items.length) return;
	keyHints.shown = true;
	clearTimeout(timer);
	timer = setTimeout(() => (keyHints.shown = false), ms);
}

export function hideKeyHints() {
	clearTimeout(timer);
	keyHints.shown = false;
}
