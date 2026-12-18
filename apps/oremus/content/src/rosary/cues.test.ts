import { expect, test } from 'vitest';
import { CUE_ORDER, cueStarts } from './cues.ts';
import { buildScript } from './script.ts';
import { ROSARY_SETS } from './mysteries.ts';

test('the cue order is the script order, the same for every set of mysteries', () => {
	for (const set of Object.values(ROSARY_SETS)) expect(buildScript(set).map(({ id }) => id)).toEqual(CUE_ORDER);
	expect(CUE_ORDER).toHaveLength(7 + 5 * 12 + 2);
});

test('a prayer starts at its first real time inside the recording, never before the prayer kept before it', () => {
	const starts = cueStarts({
		duration: 100,
		steps: {
			'o:sign': [null, -1, Number.NaN], // missing
			'o:creed': [3, 4], // repeated: the first counts
			'o:of': [2], // before the Creed: out of order
			'o:hm1': [3], // the same time as the prayer before it is kept
			'o:hm2': [10],
			'm1:of': [100], // at the very end: outside the recording
			'm1:hm1': [150],
			'c:salve': [40]
		}
	});
	expect([...starts]).toEqual([['o:creed', 3], ['o:hm1', 3], ['o:hm2', 10], ['c:salve', 40]]);
	expect(cueStarts({ duration: 0, steps: { 'o:sign': [0] } }).size).toBe(0);
});
