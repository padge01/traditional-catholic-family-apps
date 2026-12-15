import { describe, expect, it } from 'vitest';
import { CHILDREN_LINES, childLineFor, meditationFor, meditationsOf, turnFor } from './lines.ts';
import { ROSARY_SETS, type RosarySetId } from './mysteries.ts';
import { POINTS } from './points.ts';

const SETS = Object.keys(ROSARY_SETS) as RosarySetId[];
/** The weekdays each set is prayed on (0 is Sunday); any Sunday may belong to any set, by season. */
const WEEKDAYS: Record<RosarySetId, number[]> = { joyful: [1, 4], sorrowful: [2, 5], glorious: [3, 6] };

function dates(from: string, days: number): string[] {
	const start = Date.parse(`${from}T00:00:00Z`);
	return Array.from({ length: days }, (_, day) => new Date(start + day * 86_400_000).toISOString().slice(0, 10));
}
const TWO_YEARS = dates('2027-01-01', 730);
const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

describe('the lines each decade opens with', () => {
	it('give every mystery a bank of meditations and five children’s lines, each a clean sentence', () => {
		for (const set of SETS) {
			expect(CHILDREN_LINES[set]).toHaveLength(5);
			for (const [mystery, lines] of CHILDREN_LINES[set].entries()) {
				expect(lines).toHaveLength(5);
				expect(new Set(lines).size).toBe(5);
				const meditations = meditationsOf(set, mystery);
				expect(meditations.length).toBeGreaterThanOrEqual(10);
				expect(new Set(meditations.map((m) => m.text)).size).toBe(meditations.length);
				for (const line of [...lines, ...meditations.map((m) => m.text)]) {
					expect(line).toMatch(/^[A-Z“]/);
					expect(line).toMatch(/[.!?]”?$/);
					expect(line).not.toMatch(/["']|\s[?!:;,.]|\s{2}/);
				}
			}
		}
	});

	it('quote the 1870 points word for word, and give every verse its reference', () => {
		for (const set of SETS) {
			for (const mystery of POINTS[set].keys()) {
				for (const meditation of meditationsOf(set, mystery)) {
					if (meditation.ref) expect(meditation.ref).toMatch(/^[1-4]? ?[A-Z][a-z]+( of [A-Z][a-z]+)? \d+:\d+(–\d+)?$/);
					else expect(POINTS[set][mystery]).toContain(meditation.text);
				}
			}
		}
	});

	for (const set of SETS) {
		it(`step through every line in turn on the ${set} days, without repeating on the next day it is prayed`, () => {
			const prayed = TWO_YEARS.filter((date) => WEEKDAYS[set].includes(weekday(date)) || weekday(date) === 0);
			const weekdays = prayed.filter((date) => weekday(date) !== 0);
			for (const mystery of ROSARY_SETS[set].mysteries.keys()) {
				const meditations = weekdays.map((date) => meditationFor(set, mystery, date).text);
				const children = weekdays.map((date) => childLineFor(set, mystery, date));
				for (const [lines, count] of [[meditations, meditationsOf(set, mystery).length], [children, 5]] as const) {
					for (let start = 0; start + count <= lines.length; start += count) {
						expect(new Set(lines.slice(start, start + count)).size).toBe(count);
					}
				}
				for (let day = 1; day < prayed.length; day++) {
					expect(meditationFor(set, mystery, prayed[day]).text).not.toBe(meditationFor(set, mystery, prayed[day - 1]).text);
					expect(childLineFor(set, mystery, prayed[day])).not.toBe(childLineFor(set, mystery, prayed[day - 1]));
				}
			}
		});
	}

	it('choose by date alone, so every screen agrees', () => {
		expect(turnFor('2027-03-01', 14)).toBe(turnFor('2027-03-01', 14));
		expect(meditationFor('joyful', 2, '2027-12-25')).toEqual(meditationFor('joyful', 2, '2027-12-25'));
		for (const date of TWO_YEARS) expect(turnFor(date, 13, 4)).toBeGreaterThanOrEqual(0);
	});
});
