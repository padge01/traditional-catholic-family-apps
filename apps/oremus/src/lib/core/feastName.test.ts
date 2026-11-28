import { describe, expect, it } from 'vitest';
import { getDay, getMonth } from './ordo.js';
import { humanizeFeast, ordinal, romanToInt } from './feastName.js';

describe('feast names in plain English', () => {
	it('turns ferias into weekdays and numerals into ordinals', () => {
		expect(humanizeFeast('Feria VI after XXIV Sunday after Pentecost')).toBe('Friday after the 24th Sunday after Pentecost');
		expect(humanizeFeast('Feria II after I Sunday of Advent')).toBe('Monday after the 1st Sunday of Advent');
		expect(humanizeFeast('Feria III after the II Sunday of Lent')).toBe('Tuesday after the 2nd Sunday of Lent');
		expect(humanizeFeast('Feria IV of Holy Week')).toBe('Wednesday of Holy Week');
		expect(humanizeFeast('Feria V after Ash Wednesday')).toBe('Thursday after Ash Wednesday');
		expect(humanizeFeast('Feria II after Epiphany')).toBe('Monday after Epiphany');
		expect(humanizeFeast('XXIII Sunday after Pentecost')).toBe('23rd Sunday after Pentecost');
		expect(humanizeFeast('Friday after III Sunday after Easter')).toBe('Friday after the 3rd Sunday after Easter');
		expect(humanizeFeast('VI Sunday after Epiphany (Transferred)')).toBe('6th Sunday after Epiphany (Transferred)');
	});

	it('leaves saints and other names alone', () => {
		expect(humanizeFeast('St. Pius X')).toBe('St. Pius X');
		expect(humanizeFeast('St. Xystus II')).toBe('St. Xystus II');
		expect(humanizeFeast('Saturday of Our Lady')).toBe('Saturday of Our Lady');
		expect(humanizeFeast('Epiphany of the Lord')).toBe('Epiphany of the Lord');
	});

	it('counts and orders', () => {
		expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 24, 28].map(ordinal).join(' ')).toBe('1st 2nd 3rd 4th 11th 12th 13th 21st 22nd 23rd 24th 28th');
		expect(['I', 'IV', 'IX', 'XIV', 'XIX', 'XXIV', 'XXVIII'].map(romanToInt)).toEqual([1, 4, 9, 14, 19, 24, 28]);
	});

	it('gives the day and the calendar a plain title, keeping the Ordo name', () => {
		const d = getDay('2026-11-27');
		expect(d.feast).toBe('Feria VI after XXIV Sunday after Pentecost');
		expect(d.feastTitle).toBe('Friday after the 24th Sunday after Pentecost');
		const cell = getMonth(2026, 11).cells.find((c) => c.date === '2026-11-27');
		expect(cell?.title).toBe('Friday after the 24th Sunday after Pentecost');
	});
});

import { shortDayName } from './feastName.js';

describe('shortDayName', () => {
	it('says the same day in fewer words', () => {
		expect(shortDayName('Friday after the 24th Sunday after Pentecost')).toBe('Friday after the 24th Sunday');
		expect(shortDayName('Monday after the 5th Sunday after Epiphany (Transferred)')).toBe('Monday after the 5th Sunday');
		expect(shortDayName('Friday after the Sunday after the Ascension')).toBe('Friday after the Sunday');
		expect(shortDayName('Tuesday in the 1st week of Advent')).toBe('Tuesday, 1st week of Advent');
		expect(shortDayName('Immaculate Conception of the Blessed Virgin Mary')).toBe('Immaculate Conception');
		expect(shortDayName('The Apparition of the Blessed Virgin Mary at Lourdes')).toBe('The Apparition at Lourdes');
		expect(shortDayName('Transfiguration of Our Lord Jesus Christ')).toBe('Transfiguration');
		expect(shortDayName('Nativity of Our Lord Jesus Christ')).toBe('Christmas Day');
		expect(shortDayName('St. Sylvester')).toBe('St. Sylvester');
	});
});
