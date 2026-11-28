import { describe, expect, it } from 'vitest';
import { getDay } from './ordo.js';
import { MONTH_DEVOTIONS, WEEKDAY_DEVOTIONS, isEasterSeason, isLentSeason, monthDevotionFor, seasonalNavFor, weekdayDevotionFor } from './seasons.js';
import { STATIONS } from './stations.js';

describe('seasonal devotions engine', () => {
	it('shows Jesse Tree only during pre-Advent, Advent, and Christmastide (Nov 20 – Jan 6)', () => {
		expect(seasonalNavFor(getDay('2026-11-19'))).toBeNull();
		expect(seasonalNavFor(getDay('2026-11-26'))?.id).toBe('jesse');
		expect(seasonalNavFor(getDay('2026-12-15'))?.id).toBe('jesse');
		expect(seasonalNavFor(getDay('2027-01-06'))?.id).toBe('jesse');
		expect(seasonalNavFor(getDay('2027-01-07'))).toBeNull();
	});

	it('shows Stations of the Cross during Lent and Passiontide', () => {
		// 2026 Ash Wednesday is Feb 18, Easter is Apr 5
		expect(seasonalNavFor(getDay('2026-02-18'))?.id).toBe('stations');
		expect(seasonalNavFor(getDay('2026-03-20'))?.id).toBe('stations');
		expect(seasonalNavFor(getDay('2026-04-03'))?.id).toBe('stations'); // Good Friday
		expect(isLentSeason(getDay('2026-03-20').seasonCode)).toBe(true);
		// Easter Sunday transitions out of Lent
		expect(seasonalNavFor(getDay('2026-04-05'))).toBeNull();
		expect(isEasterSeason(getDay('2026-04-05').seasonCode)).toBe(true);
	});

	it('keeps a clean 4-tab nav during Ordinary Time / Time after Pentecost', () => {
		expect(seasonalNavFor(getDay('2026-05-15'))).toBeNull();
		expect(seasonalNavFor(getDay('2026-07-15'))).toBeNull();
		expect(seasonalNavFor(getDay('2026-10-07'))).toBeNull();
	});

	it('covers all 12 traditional monthly devotions and all 14 Stations of the Cross', () => {
		expect(MONTH_DEVOTIONS).toHaveLength(12);
		for (let m = 1; m <= 12; m++) {
			const dev = monthDevotionFor(`2026-${String(m).padStart(2, '0')}-15`);
			expect(dev.month).toBe(m);
			expect(dev.aspirationEn.length).toBeGreaterThan(5);
			expect(dev.aspirationLa.length).toBeGreaterThan(5);
		}
		expect(STATIONS).toHaveLength(14);
		expect(STATIONS[0].art).toBe('station-01.jpg');
		expect(STATIONS[13].art).toBe('station-14.jpg');
		expect(WEEKDAY_DEVOTIONS).toHaveLength(7);
		expect(weekdayDevotionFor('2026-11-28').title).toBe('Our Lady'); // Saturday
		expect(weekdayDevotionFor('2026-12-04').special).toBe('First Friday');
		expect(weekdayDevotionFor('2026-12-05').special).toBe('First Saturday');
	});
});
