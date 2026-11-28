import { describe, expect, it } from 'vitest';
import { FAMILY_PRAYERS, REGINA_CAELI } from './prayers.js';
import { ROSARY_SETS } from './rosary.js';
import { PRAYER_LINES, buildScript, chapterStart, chapters, planSteps, prayerText, stepFrom } from './rosaryScript.js';

const script = buildScript(ROSARY_SETS.joyful);
const ids = script.map((s) => s.id);

describe('the Rosary script', () => {
	it('has every bead of five decades, in order, with stable ids', () => {
		expect(script).toHaveLength(7 + 5 * 12 + 2);
		expect(ids.slice(0, 8)).toEqual(['o:sign', 'o:creed', 'o:of', 'o:hm1', 'o:hm2', 'o:hm3', 'o:gb', 'm1:of']);
		expect(ids.slice(8, 20)).toEqual([...Array.from({ length: 10 }, (_, i) => `m1:hm${i + 1}`), 'm1:gb', 'm2:of']);
		expect(ids.slice(-3)).toEqual(['m5:gb', 'c:salve', 'c:prayer']);
		expect(new Set(ids).size).toBe(ids.length);
		for (const set of Object.values(ROSARY_SETS)) expect(buildScript(set).map((s) => s.id)).toEqual(ids);
	});

	it('counts the beads of a decade: Our Father 0, Hail Marys 1–10, Glory Be 11', () => {
		const third = script.filter((s) => s.stage === 'mystery' && s.mystery === 2);
		expect(third.map((s) => s.bead)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
		expect(third.map((s) => s.short)).toEqual(['OF', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'GB']);
		expect(third[7].name).toBe('Hail Mary · 7 of 10');
	});

	it('announces each mystery before its Our Father, in English and Latin', () => {
		const of3 = script[ids.indexOf('m3:of')];
		expect(of3.lines[0]).toEqual({ role: 'title', en: 'The Third Joyful Mystery: The Nativity', la: 'Tértium Mystérium Gaudiósum: Natívitas' });
		expect(of3.lines.slice(1)).toEqual(PRAYER_LINES.ourFather);
		const sorrowful = buildScript(ROSARY_SETS.sorrowful);
		expect(sorrowful[ids.indexOf('m5:of')].lines[0].en).toBe('The Fifth Sorrowful Mystery: The Crucifixion');
	});

	it('says "Holy Ghost", never "Holy Spirit", and "sitteth"', () => {
		const english = Object.values(PRAYER_LINES)
			.flat()
			.map((l) => l.en)
			.join(' ');
		expect(english).not.toMatch(/holy spirit/i);
		expect(english.match(/Holy Ghost/g)).toHaveLength(4); // the sign of the cross, the Creed twice, the Glory Be
		expect(english).toContain('sitteth at the right hand');
		expect(prayerText('gloryBe', 'en')).toMatch(/^Glory be to the Father, and to the Son, and to the Holy Ghost\./);
		for (const p of [...FAMILY_PRAYERS, REGINA_CAELI]) expect(`${p.title} ${p.en} ${p.toddlerNote}`, p.title).not.toMatch(/holy spirit/i);
	});

	it('keeps English and Latin line for line, with leader and response marked', () => {
		for (const [id, lines] of Object.entries(PRAYER_LINES)) {
			for (const l of lines) {
				expect(l.en.trim(), id).not.toBe('');
				expect(l.la.trim(), id).not.toBe('');
			}
		}
		expect(PRAYER_LINES.hailMary.map((l) => l.role)).toEqual(['V', 'V', 'R', 'R']);
		expect(PRAYER_LINES.hailMary[2].en).toMatch(/^Holy Mary, Mother of God/);
		expect(PRAYER_LINES.hailMary[2].la).toMatch(/^Sancta Mar/);
		expect(PRAYER_LINES.ourFather.map((l) => l.role)).toEqual(['V', 'V', 'R', 'R', 'R']);
	});
});

describe('chapters and plans', () => {
	const chaps = chapters(script);

	it('groups the script into the opening, five mysteries and the closing', () => {
		expect(chaps.map((c) => `${c.stage}${c.mystery}`)).toEqual(['opening-1', 'mystery0', 'mystery1', 'mystery2', 'mystery3', 'mystery4', 'closing-1']);
		expect(chaps.map((c) => c.steps.length)).toEqual([7, 12, 12, 12, 12, 12, 2]);
		expect(chaps.flatMap((c) => c.steps)).toEqual(script.map((_, i) => i));
		expect(chapterStart(script, 'opening')).toBe(0);
		expect(chapterStart(script, 'mystery', 3)).toBe(ids.indexOf('m4:of'));
		expect(chapterStart(script, 'closing')).toBe(ids.indexOf('c:salve'));
	});

	it('the full plan goes bead to bead through everything', () => {
		const plan = planSteps(script, { kind: 'full' });
		expect(plan).toHaveLength(script.length);
		expect(stepFrom(plan, 0, -1)).toBeNull();
		expect(stepFrom(plan, ids.indexOf('m1:hm10'), 1)).toBe(ids.indexOf('m1:gb'));
		expect(stepFrom(plan, ids.indexOf('m1:gb'), 1)).toBe(ids.indexOf('m2:of'));
		expect(stepFrom(plan, ids.indexOf('m2:of'), -1)).toBe(ids.indexOf('m1:gb'));
		expect(stepFrom(plan, ids.indexOf('c:prayer'), 1)).toBeNull();
	});

	it('one decade is that mystery, then the closing prayers', () => {
		const plan = planSteps(script, { kind: 'decade', mystery: 1 });
		expect(plan.map((i) => ids[i])).toEqual(['m2:of', ...Array.from({ length: 10 }, (_, i) => `m2:hm${i + 1}`), 'm2:gb', 'c:salve', 'c:prayer']);
		expect(stepFrom(plan, ids.indexOf('m2:of'), -1)).toBeNull();
		expect(stepFrom(plan, ids.indexOf('m2:gb'), 1)).toBe(ids.indexOf('c:salve'));
		expect(stepFrom(plan, ids.indexOf('c:salve'), -1)).toBe(ids.indexOf('m2:gb'));
		// From a step outside the plan, the nearest step of the plan in that direction.
		expect(stepFrom(plan, ids.indexOf('m4:hm3'), 1)).toBe(ids.indexOf('c:salve'));
		expect(stepFrom(plan, ids.indexOf('m4:hm3'), -1)).toBe(ids.indexOf('m2:gb'));
		expect(stepFrom(plan, 0, -1)).toBeNull();
	});
});
