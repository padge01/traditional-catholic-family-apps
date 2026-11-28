/** Small, pure helpers for lengths and clocks (tested in time.test.ts). */

/** "7 min": never less than a minute. */
export function minutes(sec: number | undefined): string {
	if (!sec) return '';
	return `${Math.max(1, Math.round(sec / 60))} min`;
}

/** "12:05" (m:ss), or 0:00 for nothing or not-a-number. */
export function clock(sec: number): string {
	if (!sec || !Number.isFinite(sec) || sec < 0) return '0:00';
	const m = Math.floor(sec / 60);
	const s = Math.floor(sec % 60);
	return `${m}:${String(s).padStart(2, '0')}`;
}

/** Where the family got to in a book of `pages` pages (page 0 is the title page). */
export function shelfPlace(place: number, pages: number): { text: string; done: boolean; frac: number } {
	if (place >= pages) return { text: 'Finished', done: true, frac: 1 };
	if (place <= 0) return { text: 'New', done: false, frac: 0 };
	return { text: `Page ${place} of ${pages - 1}`, done: false, frac: place / (pages - 1) };
}

/** The sleep timer's steps: off → 15 → 30 → 45 minutes → off. */
export function nextSleepMinutes(leftSec: number): number {
	const steps = [0, 15, 30, 45];
	const current = leftSec > 0 ? Math.ceil(leftSec / 60) : 0;
	return steps.find((s) => s > current) ?? 0;
}
