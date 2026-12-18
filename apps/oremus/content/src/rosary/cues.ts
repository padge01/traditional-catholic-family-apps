import { ROSARY_SETS } from './mysteries.ts';
import { buildScript } from './script.ts';

/** A recording's timings: for each prayer of the script, the times its lines begin, in seconds. */
export type RosaryCues = { duration: number; steps: Record<string, (number | null)[]> };

/** The script's prayers in the order they are said. The ids are the same for every set of mysteries. */
export const CUE_ORDER: readonly string[] = buildScript(ROSARY_SETS.joyful).map((step) => step.id);

/**
 * When each prayer starts in a recording. A prayer's first real time counts, and only when it falls inside the
 * recording and not before the prayer kept before it; a prayer without one is left out.
 */
export function cueStarts(cues: RosaryCues): Map<string, number> {
	const starts = new Map<string, number>();
	let last = 0;
	for (const id of CUE_ORDER) {
		const start = cues.steps[id]?.find((time) => time !== null && Number.isFinite(time) && time >= 0);
		if (start == null || start >= cues.duration || start < last) continue;
		starts.set(id, start);
		last = start;
	}
	return starts;
}
