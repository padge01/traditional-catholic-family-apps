import { describe, expect, it } from 'vitest';
import type { RosarySetId } from './ordo.js';
import { ROSARY_SETS } from './rosary.js';
import { clock, cueAt, flattenCues, follow, seekTarget, stepEnd, stepStart, type SetCues, type VoiceCues } from './rosaryCues.js';
import { buildScript, planSteps } from './rosaryScript.js';

const script = buildScript(ROSARY_SETS.joyful);
const ids = script.map((s) => s.id);
const at = (id: string) => ids.indexOf(id);

/** A made-up recording: every line 4 seconds long, a Saint Michael prayer after each decade, no closing prayer. */
function recording(): SetCues {
	const steps: SetCues['steps'] = {};
	const extras: NonNullable<SetCues['extras']> = [];
	let t = 0;
	for (const s of script) {
		if (s.id === 'c:prayer') {
			steps[s.id] = s.lines.map(() => null);
			continue;
		}
		steps[s.id] = s.lines.map(() => (t += 4) - 4);
		if (/^m\d:gb$/.test(s.id)) {
			extras.push([t, 'Prayer to Saint Michael']);
			t += 20;
		}
	}
	return { duration: t, steps, extras };
}

const set = recording();
const cues = flattenCues(script, set);

describe('flattenCues', () => {
	it('lists every line the recording says, in time order, with its added passages', () => {
		const lines = script.filter((s) => s.id !== 'c:prayer').reduce((n, s) => n + s.lines.length, 0);
		expect(cues).toHaveLength(lines + 5);
		for (let i = 1; i < cues.length; i++) expect(cues[i].t).toBeGreaterThan(cues[i - 1].t);
		expect(cues[0]).toEqual({ t: 0, step: 0, line: 0 });
		const added = cues.filter((c) => c.line === -1);
		expect(added.map((c) => ids[c.step])).toEqual(['m1:gb', 'm2:gb', 'm3:gb', 'm4:gb', 'm5:gb']);
		expect(added[0].extra).toBe('Prayer to Saint Michael');
	});

	it('is empty without cues, and leaves out times that are missing or run backwards', () => {
		expect(flattenCues(script, undefined)).toEqual([]);
		const broken: SetCues = { duration: 60, steps: { 'o:sign': [0], 'o:creed': [5, 9, 7, Number.NaN, null, 12, -3, 14, 15, 16], 'o:of': [1, 20] } };
		expect(flattenCues(script, broken).map((c) => [ids[c.step], c.line, c.t])).toEqual([
			['o:sign', 0, 0],
			['o:creed', 0, 5],
			['o:creed', 1, 9],
			['o:creed', 5, 12],
			['o:creed', 7, 14],
			['o:creed', 8, 15],
			['o:creed', 9, 16],
			['o:of', 1, 20]
		]);
	});

	it('ignores an added passage that starts on a line', () => {
		const one: SetCues = { duration: 30, steps: { 'o:sign': [0], 'o:creed': [5] }, extras: [[5, ''], [2, 'Hymn']] };
		expect(flattenCues(script, one)).toEqual([
			{ t: 0, step: 0, line: 0 },
			{ t: 2, step: 0, line: -1, extra: 'Hymn' },
			{ t: 5, step: 1, line: 0 }
		]);
	});
});

describe('cueAt', () => {
	it('is the line being said: the last cue at or before the time', () => {
		expect(cueAt([], 10)).toBeNull();
		expect(cueAt(cues, -1)).toBe(cues[0]);
		expect(cueAt(cues, 0)).toBe(cues[0]);
		const hm = stepStart(cues, at('m2:hm3'))!;
		expect(cueAt(cues, hm - 0.01)).toMatchObject({ step: at('m2:hm2'), line: 3 });
		expect(cueAt(cues, hm)).toMatchObject({ step: at('m2:hm3'), line: 0 });
		expect(cueAt(cues, hm + 4)).toMatchObject({ step: at('m2:hm3'), line: 1 });
		expect(cueAt(cues, hm + 11.9)).toMatchObject({ step: at('m2:hm3'), line: 2 });
		expect(cueAt(cues, hm + 16)).toMatchObject({ step: at('m2:hm4'), line: 0 });
		expect(cueAt(cues, 1e6)).toBe(cues[cues.length - 1]);
	});

	it('walks every bead once, in order, as the recording plays', () => {
		const seen: number[] = [];
		for (let t = 0; t < set.duration; t += 0.5) {
			const c = cueAt(cues, t)!;
			if (seen[seen.length - 1] !== c.step) seen.push(c.step);
		}
		expect(seen).toEqual(script.map((_, i) => i).filter((i) => ids[i] !== 'c:prayer'));
	});

	it('lights no line during an added passage, and keeps its step on the page', () => {
		const gb = at('m1:gb');
		const t = stepEnd(cues, gb, set.duration) - 10;
		expect(cueAt(cues, t)).toMatchObject({ step: gb, line: -1, extra: 'Prayer to Saint Michael' });
	});
});

describe('seeking by bead', () => {
	it('finds where a step starts, and where it ends', () => {
		expect(stepStart(cues, 0)).toBe(0);
		expect(stepStart(cues, 1)).toBe(4);
		expect(stepEnd(cues, 0, set.duration)).toBe(4);
		expect(stepStart(cues, at('c:prayer'))).toBeNull();
		expect(stepEnd(cues, at('c:salve'), set.duration)).toBe(set.duration);
	});

	it('seeks to the step, or to the next one the recording has; never backwards', () => {
		expect(seekTarget(cues, at('m3:hm7'))).toBe(stepStart(cues, at('m3:hm7')));
		expect(seekTarget(cues, at('c:prayer'))).toBeNull();
		const noOpening = flattenCues(script, { duration: 100, steps: { 'm1:of': [1, 8, 12, 17, 20, 26], 'm1:hm1': [31, 35, 41, 43] } });
		expect(seekTarget(noOpening, 0)).toBe(1);
		expect(stepStart(noOpening, 0)).toBeNull();
	});
});

describe('follow', () => {
	const full = planSteps(script, { kind: 'full' });
	const second = planSteps(script, { kind: 'decade', mystery: 1 });

	it('follows the whole Rosary line by line', () => {
		const t = stepStart(cues, at('m4:hm9'))! + 9;
		expect(follow(cues, full, t)).toEqual({ cue: cueAt(cues, t) });
		expect(follow(cues, full, t).cue).toMatchObject({ step: at('m4:hm9'), line: 2 });
		expect(follow([], full, 3)).toEqual({ cue: null });
	});

	it('after one decade (and what the recording adds to it), jumps to the closing prayers', () => {
		const start = stepStart(cues, at('m2:of'))!;
		expect(follow(cues, second, start + 1).cue).toMatchObject({ step: at('m2:of'), line: 0 });
		const added = stepEnd(cues, at('m2:gb'), set.duration) - 1;
		expect(follow(cues, second, added).cue).toMatchObject({ step: at('m2:gb'), line: -1 });
		const third = stepStart(cues, at('m3:of'))!;
		expect(follow(cues, second, third + 0.1)).toEqual({ cue: null, seek: stepStart(cues, at('c:salve')) });
	});

	it('before the decade, jumps forward to it; with nothing left to say, stops', () => {
		expect(follow(cues, second, 2)).toEqual({ cue: null, seek: stepStart(cues, at('m2:of')) });
		const noClosing = flattenCues(script, { ...set, steps: { ...set.steps, 'c:salve': [null] } });
		const third = stepStart(noClosing, at('m3:of'))!;
		expect(follow(noClosing, second, third + 0.1)).toEqual({ cue: null, seek: null });
	});
});

describe('clock', () => {
	it('shows minutes and seconds, and hours past one', () => {
		expect(clock(0)).toBe('0:00');
		expect(clock(65.9)).toBe('1:05');
		expect(clock(1572.88)).toBe('26:12');
		expect(clock(3725)).toBe('1:02:05');
		expect(clock(-4)).toBe('0:00');
	});
});

describe('the cue files in git', () => {
	const files = import.meta.glob<VoiceCues>('./data/rosary-cues/*.json', { eager: true, import: 'default' });
	const voices = Object.entries(files).map(([path, cues]) => [path.replace(/^.*\/|\.json$/g, ''), cues] as const);

	it('has cues for Mother Angelica', () => {
		expect(voices.map(([id]) => id)).toContain('angelica');
	});

	for (const [voice, voiceCues] of voices) {
		for (const [setId, setCues] of Object.entries(voiceCues) as [RosarySetId, SetCues][]) {
			describe(`${voice} · ${setId}`, () => {
				const s = buildScript(ROSARY_SETS[setId]);
				const flat = flattenCues(s, setCues);

				it('names only steps of the script, one time per line', () => {
					for (const step of s) expect(setCues.steps[step.id]?.length ?? step.lines.length, step.id).toBe(step.lines.length);
					expect(Object.keys(setCues.steps).filter((id) => !s.some((x) => x.id === id))).toEqual([]);
				});

				it('runs forward in time, inside the recording, with nothing dropped', () => {
					const given = Object.values(setCues.steps)
						.flat()
						.filter((t) => t !== null).length;
					expect(flat.filter((c) => c.line >= 0)).toHaveLength(given);
					for (const c of flat) {
						expect(c.t).toBeGreaterThanOrEqual(0);
						expect(c.t).toBeLessThan(setCues.duration);
					}
				});

				it('has every bead of every decade, each Hail Mary a believable length', () => {
					for (const step of s.filter((x) => x.stage === 'mystery')) expect(stepStart(flat, s.indexOf(step)), step.id).not.toBeNull();
					for (let i = 0; i + 1 < s.length; i++) {
						if (s[i].stage !== 'mystery' || !/:hm\d+$/.test(s[i].id) || !/:hm\d+$/.test(s[i + 1].id)) continue;
						const length = stepStart(flat, i + 1)! - stepStart(flat, i)!;
						expect(length, s[i].id).toBeGreaterThan(8);
						expect(length, s[i].id).toBeLessThan(100);
					}
				});
			});
		}
	}
});
