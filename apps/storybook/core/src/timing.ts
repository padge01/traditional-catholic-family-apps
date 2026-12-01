/** Where a reading is, in pages and words, at a moment of its recording. Times are seconds into the recording. */

export type Timing = { start: number; times: number[] };

/** The page being read at time t: the last page that has started (page 0 before any has). */
export function pageAt(timings: Timing[], t: number): number {
	let p = 0;
	for (let i = 0; i < timings.length; i++) if (timings[i].start <= t + 0.01) p = i;
	return p;
}

/** The word being read at time t on a page: the last word that has been reached (-1 before the first). */
export function wordAt(times: number[], t: number): number {
	let w = -1;
	while (w + 1 < times.length && times[w + 1] <= t) w++;
	return w;
}
