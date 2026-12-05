/** What plays next when a chapter or piece ends. */

export type Repeat = 'off' | 'all' | 'one';

/** The track after `index` in a list of `count`, or null when playing should stop. */
export function nextIndex(index: number, count: number, repeat: Repeat): number | null {
	if (repeat === 'one') return index;
	if (index + 1 < count) return index + 1;
	return repeat === 'all' && count > 0 ? 0 : null;
}

/** The track before `index`, or null at the start (the list wraps only when it repeats). */
export function previousIndex(index: number, count: number, repeat: Repeat): number | null {
	if (index > 0) return index - 1;
	return repeat === 'all' && count > 0 ? count - 1 : null;
}
