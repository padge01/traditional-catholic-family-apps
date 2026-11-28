import { describe, expect, it } from 'vitest';
import { ROSARY_SETS } from './rosary.js';
import { alignScript, normalizeWord, similarity, splitWords, type HeardWord } from './rosaryAlign.js';
import { flattenCues, follow, type Cue } from './rosaryCues.js';
import { buildScript, planSteps, type Lang, type ScriptStep } from './rosaryScript.js';

const script = buildScript(ROSARY_SETS.glorious);
const SAINT_MICHAEL =
	'Saint Michael the Archangel, defend us in battle; be our protection against the wickedness and snares of the devil. May God rebuke him, we humbly pray.';

/**
 * A recording said from the script, as Whisper would hear it: each word 0.4 s, a pause after each
 * line. `change` can respell a line (or drop it with null); `after` adds words after a step.
 */
function say(
	steps: ScriptStep[],
	lang: Lang,
	opts: { change?: (step: ScriptStep, line: number, text: string) => string | null; after?: (step: ScriptStep) => string | undefined } = {}
) {
	const heard: HeardWord[] = [];
	const truth: Record<string, (number | null)[]> = {};
	let t = 1;
	const speak = (text: string) => {
		for (const w of text.split(/\s+/).filter(Boolean)) {
			heard.push({ w, s: t, e: t + 0.3 });
			t += 0.4;
		}
		t += 0.8;
	};
	for (const s of steps) {
		truth[s.id] = s.lines.map((l, i) => {
			const text = opts.change ? opts.change(s, i, l[lang]) : l[lang];
			if (text === null) return null;
			const at = t;
			speak(text);
			return at;
		});
		const added = opts.after?.(s);
		if (added) speak(added);
	}
	return { heard, truth, duration: t };
}

describe('comparing words', () => {
	it('ignores case, accents and punctuation; evens out Latin spelling', () => {
		expect(normalizeWord('Ghost.', 'en')).toBe('ghost');
		expect(normalizeWord('“Amen!”', 'en')).toBe('amen');
		expect(normalizeWord('cælis,', 'la')).toBe(normalizeWord('celis', 'la'));
		expect(normalizeWord('Jesum', 'la')).toBe(normalizeWord('Iesum', 'la'));
		expect(normalizeWord('peccatóribus', 'la')).toBe(normalizeWord('pecatoribus', 'la'));
		expect(splitWords('Thy kingdom come; Thy will be done', 'en')).toEqual(['thy', 'kingdom', 'come', 'thy', 'will', 'be', 'done']);
	});

	it('scores how alike two words are', () => {
		expect(similarity('ghost', 'ghost')).toBe(1);
		expect(similarity('ghost', '')).toBe(0);
		expect(similarity('trespasses', 'trespass')).toBeCloseTo(0.8);
		expect(similarity('first', 'fires')).toBeLessThan(0.67);
	});
});

describe('alignScript', () => {
	it('finds when every line of every prayer starts', () => {
		const { heard, truth } = say(script, 'en');
		const { steps, extras, report } = alignScript(script, 'en', heard);
		expect(report.matched).toBeGreaterThan(0.99);
		expect(report.missing).toEqual([]);
		expect(report.interpolated).toEqual([]);
		expect(extras).toEqual([]);
		for (const s of script) {
			s.lines.forEach((_, line) => expect(steps[s.id][line], `${s.id} line ${line}`).toBeCloseTo(truth[s.id][line]!, 1));
		}
		// A Hail Mary here is 42 words and 4 pauses long.
		expect(report.hailMary.min).toBeCloseTo(20, 0);
		expect(report.hailMary.max).toBeCloseTo(20, 0);
	});

	it('keeps its place through a prayer the recording adds after each decade, and names it', () => {
		const { heard, truth } = say(script, 'en', { after: (s) => (/^m\d:gb$/.test(s.id) ? SAINT_MICHAEL : undefined) });
		const { steps, extras, report } = alignScript(script, 'en', heard);
		expect(report.missing).toEqual([]);
		for (const s of script) {
			s.lines.forEach((_, line) => expect(steps[s.id][line], `${s.id} line ${line}`).toBeCloseTo(truth[s.id][line]!, 1));
		}
		expect(extras.map((x) => x[1])).toEqual(Array(5).fill('Prayer to Saint Michael'));
		// The room shows the Glory Be while it is said, with no line lit, then the next mystery.
		const cues = flattenCues(script, { duration: 9999, steps, extras });
		const ids = script.map((s) => s.id);
		const added = cues.filter((c) => c.line === -1);
		expect(added.map((c) => ids[c.step])).toEqual(['m1:gb', 'm2:gb', 'm3:gb', 'm4:gb', 'm5:gb']);
		expect(added[0].t).toBeGreaterThan(steps['m1:gb'][3]!);
		expect(added[0].t).toBeLessThan(steps['m2:of'][0]!);
	});

	it('leaves a prayer the recording does not say without cues', () => {
		const noOpening = script.filter((s) => s.stage !== 'opening' && s.stage !== 'closing');
		const { heard, truth } = say(noOpening, 'en');
		const { steps, report } = alignScript(script, 'en', heard);
		expect(report.missing).toEqual(['o:sign', 'o:creed', 'o:of', 'o:hm1', 'o:hm2', 'o:hm3', 'o:gb', 'c:salve', 'c:prayer']);
		expect(steps['o:creed']).toEqual(Array(10).fill(null));
		expect(steps['m1:of'][1]).toBeCloseTo(truth['m1:of'][1]!, 1);
		expect(steps['m5:hm10'][2]).toBeCloseTo(truth['m5:hm10'][2]!, 1);
	});

	it('gives Hail Marys that were not heard their own beads, by the time they took', () => {
		const mumbled = ['m2:hm4', 'm2:hm5', 'm4:hm1', 'm5:hm10'];
		const { heard, truth } = say(script, 'en', { change: (s, _line, text) => (mumbled.includes(s.id) ? 'mm mm mm mm mm mm mm mm mm mm' : text) });
		const { steps, report } = alignScript(script, 'en', heard);
		expect(report.interpolated).toEqual(mumbled);
		expect(report.missing).toEqual([]);
		for (const id of mumbled) {
			expect(Math.abs(steps[id][0]! - truth[id][0]!), id).toBeLessThan(1.5);
			expect(steps[id].slice(1)).toEqual([null, null, null]);
		}
		// The Hail Marys around them keep their own lines and times.
		for (const id of ['m2:hm3', 'm2:hm6', 'm4:hm2', 'm5:hm9']) {
			steps[id].forEach((t, line) => expect(t, `${id} line ${line}`).toBeCloseTo(truth[id][line]!, 1));
		}
	});

	it('spaces a decade evenly when too little of it was heard to measure by', () => {
		const { heard, truth } = say(script, 'en', { change: (s, _line, text) => (/^m3:hm([2-9]|10)$/.test(s.id) ? 'mm mm mm mm mm mm mm mm mm mm' : text) });
		const { steps, report } = alignScript(script, 'en', heard);
		expect(report.missing).toEqual([]);
		expect(report.interpolated).toHaveLength(9);
		const starts = Array.from({ length: 10 }, (_, i) => steps[`m3:hm${i + 1}`].find((t) => t !== null)!);
		for (let i = 1; i < 10; i++) expect(starts[i]).toBeGreaterThan(starts[i - 1]);
		expect(starts[0]).toBeGreaterThanOrEqual(truth['m3:of'][5]!);
		expect(starts[9]).toBeLessThan(truth['m3:gb'][0]!);
	});

	it('with `steady`, sets a decade at an even pace when Whisper lost the responses and mistimed what follows', () => {
		// The responses are not heard at all, and every third Hail Mary is timed six seconds early.
		const { heard, truth } = say(script, 'en', { change: (s, line, text) => (/:hm\d+$/.test(s.id) && line >= 2 ? 'mm mm mm mm mm mm mm mm mm' : text) });
		const early = script.filter((s) => /^m\d:hm[369]$/.test(s.id)).map((s) => truth[s.id][0]!);
		for (const h of heard) if (early.some((t) => h.s >= t && h.s < t + 3.5)) ((h.s -= 6), (h.e -= 6));
		const quiet = heard.filter((h) => h.w !== 'mm');

		const raw = alignScript(script, 'en', quiet);
		expect(raw.report.hailMary.max - raw.report.hailMary.min).toBeGreaterThan(10);
		expect(raw.report.steadied).toBeUndefined();

		const { steps, report } = alignScript(script, 'en', quiet, { steady: true });
		expect(report.hailMary.max - report.hailMary.min).toBeLessThan(0.5);
		expect(report.steadied!.max).toBeGreaterThan(5);
		for (const s of script.filter((x) => x.stage === 'mystery' && /:hm\d+$/.test(x.id))) {
			expect(Math.abs(steps[s.id][0]! - truth[s.id][0]!), s.id).toBeLessThan(1);
			expect(steps[s.id][1]).toBeGreaterThan(steps[s.id][0]!);
		}
	});

	it('finds a mystery announced in other words: after the Amen before it', () => {
		const { heard, truth } = say(script, 'en', {
			change: (s, line, text) => (s.id === 'm3:of' && line === 0 ? 'Now let us turn our hearts to Pentecost and the coming of the Paraclete' : text)
		});
		const { steps } = alignScript(script, 'en', heard);
		expect(steps['m3:of'][0]).toBeCloseTo(truth['m3:of'][0]!, 1);
		expect(steps['m3:of'][1]).toBeCloseTo(truth['m3:of'][1]!, 1);
	});

	it('survives Whisper’s mishearings, and steps back for a line’s unheard first words', () => {
		const { heard, truth } = say(script, 'en', {
			change: (s, line, text) => {
				if (s.id === 'm4:hm2' && line === 0) return text.replace('Hail Mary, full', 'Hale Marry fall').replace('thee', 'the');
				return text;
			}
		});
		// The first two words of a line are lost altogether.
		const lost = heard.findIndex((h) => h.s === truth['m4:hm6'][2]);
		heard.splice(lost, 2);
		const { steps } = alignScript(script, 'en', heard);
		expect(steps['m4:hm2'][0]).toBeCloseTo(truth['m4:hm2'][0]!, 0);
		expect(steps['m4:hm6'][2]).toBeCloseTo(truth['m4:hm6'][2]!, 0);
		expect(steps['m4:hm6'][2]).toBeGreaterThanOrEqual(steps['m4:hm6'][1]!);
	});

	it('aligns a Latin recording against the Latin script, however it is spelled', () => {
		const { heard, truth } = say(script, 'la', { change: (_s, _line, text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/æ/g, 'ae').replace(/j/g, 'i') });
		const { steps, report } = alignScript(script, 'la', heard);
		expect(report.matched).toBeGreaterThan(0.99);
		expect(report.missing).toEqual([]);
		for (const s of script) {
			s.lines.forEach((_, line) => expect(steps[s.id][line], `${s.id} line ${line}`).toBeCloseTo(truth[s.id][line]!, 1));
		}
	});
});

describe('aligned cues drive the room', () => {
	it('light each line as it is said, bead after bead, and one decade leads to the Salve', () => {
		const { heard, truth, duration } = say(script, 'en', { after: (s) => (/^m\d:gb$/.test(s.id) ? SAINT_MICHAEL : undefined) });
		const { steps, extras } = alignScript(script, 'en', heard);
		const cues = flattenCues(script, { duration, steps, extras });
		const ids = script.map((s) => s.id);
		const full = planSteps(script, { kind: 'full' });

		// Half a second into every line, that line is lit.
		for (const s of script) {
			s.lines.forEach((_, line) => {
				const cue = follow(cues, full, truth[s.id][line]! + 0.5).cue as Cue;
				expect(`${ids[cue.step]} ${cue.line}`).toBe(`${s.id} ${line}`);
			});
		}

		// One decade: playing on from the fourth mystery, the recording is sent to the Salve Regina.
		const fourth = planSteps(script, { kind: 'decade', mystery: 3 });
		const visited: string[] = [];
		let t = steps['m4:of'][0]!;
		for (let guard = 0; guard < 20000 && t < duration; guard++) {
			const at = follow(cues, fourth, t);
			if (at.seek === null) break;
			if (typeof at.seek === 'number') {
				expect(at.seek).toBeCloseTo(truth['c:salve'][0]!, 1);
				t = at.seek;
				continue;
			}
			const id = ids[at.cue!.step];
			if (visited[visited.length - 1] !== id) visited.push(id);
			t += 0.25;
		}
		expect(visited).toEqual(['m4:of', ...Array.from({ length: 10 }, (_, i) => `m4:hm${i + 1}`), 'm4:gb', 'c:salve', 'c:prayer']);
	});
});
