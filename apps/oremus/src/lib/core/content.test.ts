import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { basketFor } from './basket.js';
import { getJesseView, jesseEntries } from './jesseTree.js';
import { FAMILY_PRAYERS, prayersForSeason } from './prayers.js';
import { favoriteDate, FAVORITE_SAINTS } from './saints.js';

describe('Jesse Tree', () => {
	it('starts on the First Sunday of Advent of any year, with no fixed "Advent Eve"', () => {
		for (const year of [2026, 2027, 2028, 2031, 2033]) {
			const titles = jesseEntries(year).map((e) => `${e.badge} ${e.title}`);
			expect(titles.join('\n')).not.toMatch(/Advent Eve/);
		}
		expect(jesseEntries(2027)[0].iso).toBe('2027-11-28');
		expect(jesseEntries(2028)[0].badge).toMatch(/^Day 1 · Dec 1/);
		expect(jesseEntries(2028).find((e) => e.md === '12-03')?.badge).toMatch(/First Sunday of Advent/);
	});

	it('has no duplicate days', () => {
		const titles = jesseEntries(2026).map((e) => e.title);
		expect(new Set(titles).size).toBe(titles.length);
	});

	it('O Root of Jesse on Dec 19, O Key of David on Dec 20, antiphons Dec 17–23 only', () => {
		const by = new Map(jesseEntries(2026).map((e) => [e.md, e]));
		expect(by.get('12-19')?.antiphon?.title).toBe('O Radix Jesse');
		expect(by.get('12-19')?.title).toMatch(/Root of Jesse/);
		expect(by.get('12-20')?.antiphon?.title).toBe('O Clavis David');
		for (const [md, e] of by) {
			const inOctave = md >= '12-17' && md <= '12-23';
			expect(Boolean(e.antiphon), md).toBe(inOctave);
		}
	});

	it('Naomi is Ruth’s mother-in-law', () => {
		const ruth = jesseEntries(2026).find((e) => /Ruth/.test(e.title + e.story));
		expect(ruth?.story).toMatch(/mother-in-law/);
	});

	it('is shown from Nov 20 to Jan 6, with Jan 1–6 on last year’s tree', () => {
		expect(getJesseView('2027-01-03').year).toBe(2026);
		expect(getJesseView('2026-12-19').todayEntry.md).toBe('12-19');
		expect(getJesseView('2026-11-10').showOnToday).toBe(false);
	});
});

describe('saints and prayers', () => {
	it('no St. Patrick card is left in the saints', () => {
		expect(readFileSync(new URL('./saints.ts', import.meta.url), 'utf8')).not.toMatch(/Patrick/);
	});

	it('favourites are month-days resolved against the year', () => {
		for (const f of FAVORITE_SAINTS) expect(f.md).toMatch(/^\d{2}-\d{2}$/);
		expect(favoriteDate('12-06', 2031)).toBe('2031-12-06');
	});

	it('the Regina Caeli replaces the Angelus in Eastertide only', () => {
		expect(prayersForSeason('paschatis').some((p) => p.title === 'Regina Caeli')).toBe(true);
		expect(prayersForSeason('paschatis').some((p) => p.title === 'The Angelus')).toBe(false);
		expect(prayersForSeason('adventus')).toBe(FAMILY_PRAYERS);
	});

	it('the Angelus has its versicles', () => {
		const angelus = FAMILY_PRAYERS.find((p) => p.id === 'angelus');
		expect(angelus?.en).toMatch(/^V\. /);
		expect(angelus?.la).toMatch(/Orémus/);
	});
});

describe('Morning Basket', () => {
	it('maps feasts to plates and chapters', () => {
		expect(basketFor('2026-12-25', 'Nativity of Our Lord Jesus Christ')).toEqual({ plate: 166, chapter: 12 });
		expect(basketFor('2026-04-03', 'Good Friday')).toEqual({ plate: 216, chapter: 19 });
	});

	it('does not mistake a Sunday after Pentecost for Pentecost', () => {
		expect(basketFor('2026-07-12', 'VI Sunday after Pentecost')).toEqual({});
	});

	it('follows the Jesse Tree in Advent', () => {
		expect(basketFor('2026-12-20', 'IV Sunday of Advent')).toEqual({ plate: 160, chapter: 11 });
	});
});
