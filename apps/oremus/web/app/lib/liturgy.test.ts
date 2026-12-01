import { describe, expect, it } from 'vitest';
import { mysteriesFor, plain } from './liturgy';

describe('plain', () => {
	it('names the ferias by weekday and the Sundays in words', () => {
		expect(plain('I Sunday of Advent')).toBe('First Sunday of Advent');
		expect(plain('Feria IV after I Sunday of Advent')).toBe('Wednesday after the First Sunday of Advent');
		expect(plain('Feria VII after XXIV Sunday after Pentecost')).toBe('Saturday after the Twenty-fourth Sunday after Pentecost');
	});

	it('leaves saints and Roman numerals in their names alone', () => {
		expect(plain('St. Andrew the Apostle')).toBe('St. Andrew the Apostle');
		expect(plain('Sts. Nazarius and Celsus, St. Victor I Pope and Martyr')).toBe('Sts. Nazarius and Celsus, St. Victor I Pope and Martyr');
	});
});

describe('mysteriesFor', () => {
	it('follows the weekday: Joyful Mon and Thu, Sorrowful Tue and Fri, Glorious Wed and Sat', () => {
		const week = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'].map((d) => mysteriesFor(d, 'adventus').id);
		expect(week).toEqual(['joyful', 'sorrowful', 'glorious', 'joyful', 'sorrowful', 'glorious']);
	});

	it('follows the season on Sundays', () => {
		expect(mysteriesFor('2026-11-29', 'adventus').id).toBe('joyful');
		expect(mysteriesFor('2026-03-01', 'quadragesimae').id).toBe('sorrowful');
		expect(mysteriesFor('2026-07-05', 'postpentecosten').id).toBe('glorious');
	});

	it('keeps Christmas Day Joyful whatever the weekday', () => {
		expect(mysteriesFor('2026-12-25', 'nativitatis').id).toBe('joyful');
	});
});
