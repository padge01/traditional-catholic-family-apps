/** Where a picture book's reading is: its page and word, from the reader's core timing (shared with the TV). */
import { pageAt, wordAt, type Timing } from '@storybook-app/core/timing';

export type Spot = { page: number; word: number };

/** The page and word being read at time t of a reading. */
export function spotAt(timings: Timing[], t: number): Spot {
	const page = pageAt(timings, t);
	return { page, word: wordAt(timings[page]?.times ?? [], t) };
}

/** Where a page's reading starts, in seconds into the recording. */
export function pageStart(timings: Timing[], page: number): number {
	return timings[Math.min(Math.max(page, 0), timings.length - 1)]?.start ?? 0;
}
