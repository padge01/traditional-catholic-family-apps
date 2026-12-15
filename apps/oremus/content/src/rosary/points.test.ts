import { describe, expect, it } from 'vitest';
import { ROSARY_SETS } from './mysteries.ts';
import { POINTS, meditationFor } from './points.ts';

describe('the 1870 points of meditation', () => {
	it('give ten points, one for each Hail Mary, to every one of the fifteen mysteries', () => {
		for (const set of Object.keys(ROSARY_SETS) as (keyof typeof ROSARY_SETS)[]) {
			expect(POINTS[set]).toHaveLength(ROSARY_SETS[set].mysteries.length);
			for (const points of POINTS[set]) expect(points).toHaveLength(10);
		}
	});

	it('are clean sentences, without the scan’s stray marks', () => {
		for (const point of Object.values(POINTS).flat(2)) {
			expect(point).toMatch(/^[A-Z“]/);
			expect(point).toMatch(/[.!?]”?$/);
			expect(point).not.toMatch(/["'«<*]|\s[?!:;,.]|\s{2}|\d/);
			expect(point.length).toBeLessThan(110);
		}
	});

	for (const { id, mysteries } of Object.values(ROSARY_SETS)) {
		for (const [index, mystery] of mysteries.entries()) {
			it(`rotate one short, verbatim point daily for ${mystery.title}`, () => {
				const dates = Array.from({ length: 17 }, (_, offset) => new Date(Date.UTC(2028, 1, 23 + offset)).toISOString().slice(0, 10));
				const lines = dates.map((date) => meditationFor(id, index, date));
				for (const [day, line] of lines.entries()) {
					expect(POINTS[id][index]).toContain(line);
					expect(line.length).toBeLessThanOrEqual(70);
					expect(meditationFor(id, index, dates[day])).toBe(line);
					if (day >= 1) expect(line).not.toBe(lines[day - 1]);
					if (day >= 7) expect(line).not.toBe(lines[day - 7]);
				}
				expect(new Set(lines).size).toBeGreaterThanOrEqual(5);
			});
		}
	}
});
