import { describe, expect, it } from 'vitest';
import { mysteriesFor, plain, seasonDay, seasonLabel } from './liturgy';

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

describe('seasonDay and seasonLabel', () => {
	it('reads the commemorated Advent or Lent day straight from the Ordo', () => {
		expect(
			seasonLabel({
				season: 'adventus',
				feast: 'St. Peter Chrysologus',
				commemorations: ['Feria\u00a0VI after I Sunday of Advent', 'St. Barbara Virgin and Martyr']
			})
		).toBe('Friday after the First Sunday of Advent');

		expect(
			seasonLabel({
				season: 'quadragesimae',
				feast: 'St. Matthias the Apostle',
				commemorations: ['Feria\u00a0III after the I Sunday of Lent']
			})
		).toBe('Tuesday after the First Sunday of Lent');
	});

	it('falls back to the season name when the feast itself is already the feria or outside Advent/Lent', () => {
		expect(seasonDay({ season: 'adventus', feast: 'Feria III after I Sunday of Advent', commemorations: [] })).toBeUndefined();
		expect(seasonLabel({ season: 'adventus', feast: 'Feria III after I Sunday of Advent', commemorations: [] })).toBe('Advent');
		expect(seasonLabel({ season: 'postpentecosten', feast: 'St. Anne', commemorations: [] })).toBe('Time after Pentecost');
	});
});
