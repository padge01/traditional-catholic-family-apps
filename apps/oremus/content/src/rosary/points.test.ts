import { describe, expect, it } from 'vitest';
import { ROSARY_SETS } from './mysteries.ts';
import { POINTS, pointFor } from './points.ts';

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

	it('follow the mystery: the Annunciation begins with the Holy Trinity and the Crucifixion ends with His Spirit given up', () => {
		expect(pointFor('joyful', 0, 1)).toBe('The most Holy Trinity consents to the Incarnation of Jesus Christ.');
		expect(pointFor('sorrowful', 4, 10)).toBe('Jesus gives up His Spirit into the hands of God His Father.');
		expect(pointFor('glorious', 4, 11)).toBeUndefined();
	});
});
