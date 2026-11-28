import { describe, expect, it } from 'vitest';
import cal2026 from './data/ordo/calendar_2026.json';
import cal2027 from './data/ordo/calendar_2027.json';
import cal2028 from './data/ordo/calendar_2028.json';
import manifest from './data/ordo/manifest.json';
import { adventSunday, computeDay, isoOf, parseIso } from './calendar1962.js';
import { BUNDLED_YEARS, getDay, getMonth } from './ordo.js';

type BundledDay = { date: string; season: string; marian: string; celebration: { name: string; rank: string; color: string }; observances?: { ofPrecept?: boolean } };
const BUNDLED: Record<number, BundledDay[]> = {
	2026: (cal2026 as { days: BundledDay[] }).days,
	2027: (cal2027 as { days: BundledDay[] }).days,
	2028: (cal2028 as { days: BundledDay[] }).days
};

describe('fast and abstinence (1962, US)', () => {
	it('Ash Wednesday is a fast day with abstinence', () => {
		const d = getDay('2026-02-18');
		expect(d.feast).toMatch(/Ash Wednesday/);
		expect(d.badges).toContain('Fast Day');
		expect(d.badges).toContain('Abstinence');
	});

	it('Good Friday is a fast day with abstinence, and shows the Crucifixion', () => {
		const d = getDay('2026-04-03');
		expect(d.feast).toMatch(/Good Friday/);
		expect(d.badges).toContain('Fast Day');
		expect(d.badges).toContain('Abstinence');
		expect(d.saint.art).toBe('sorrowful-5-crucifixion.jpg');
	});

	it('Christmas Eve is a fast day with abstinence', () => {
		const d = getDay('2026-12-24');
		expect(d.badges).toContain('Fast Day');
		expect(d.badges).toContain('Abstinence');
	});

	it('Ember days keep abstinence', () => {
		for (const iso of ['2026-12-16', '2026-12-18', '2026-12-19']) {
			expect(getDay(iso).badges, iso).toContain('Abstinence');
		}
	});

	it('Christmas on a Friday is a Holy Day of Obligation, without abstinence', () => {
		const d = getDay('2026-12-25');
		expect(new Date('2026-12-25T12:00:00Z').getUTCDay()).toBe(5);
		expect(d.badges).toContain('Holy Day of Obligation');
		expect(d.badges).not.toContain('Abstinence');
		expect(d.badges).not.toContain('Fast Day');
	});

	it('an ordinary Friday keeps abstinence', () => {
		expect(getDay('2026-07-10').badges).toContain('Abstinence');
	});

	it('marks the US Holy Days of Obligation', () => {
		for (const iso of ['2026-01-01', '2026-05-14', '2026-08-15', '2026-11-01', '2026-12-08', '2026-12-25']) {
			expect(getDay(iso).badges, iso).toContain('Holy Day of Obligation');
		}
		expect(getDay('2026-01-06').badges).not.toContain('Holy Day of Obligation');
	});
});

describe('the calendar never runs out', () => {
	const ash: Record<number, string> = {
		2027: '2027-02-10',
		2028: '2028-03-01',
		2029: '2029-02-14',
		2030: '2030-03-06',
		2031: '2031-02-26',
		2032: '2032-02-11',
		2033: '2033-03-02',
		2034: '2034-02-22',
		2035: '2035-02-07'
	};
	const advent: Record<number, string> = {
		2027: '2027-11-28',
		2028: '2028-12-03',
		2029: '2029-12-02',
		2030: '2030-12-01',
		2031: '2031-11-30',
		2032: '2032-11-28',
		2033: '2033-11-27',
		2034: '2034-12-03',
		2035: '2035-12-02'
	};

	it.each(Object.entries(ash))('Ash Wednesday %s', (_, iso) => {
		const d = getDay(iso);
		expect(d.feast).toMatch(/Ash Wednesday/);
		expect(d.badges).toEqual(expect.arrayContaining(['Fast Day', 'Abstinence']));
	});

	it.each(Object.entries(advent))('First Sunday of Advent %s', (year, iso) => {
		expect(adventSunday(Number(year))).toBe(iso);
		expect(getDay(iso).feast).toMatch(/Advent/);
	});

	it('every day of 2027–2035 has a feast, and February is never after Pentecost', () => {
		for (let n = parseIso('2027-01-01'); n <= parseIso('2035-12-31'); n++) {
			const iso = isoOf(n);
			const d = getDay(iso);
			expect(d.feast, iso).toBeTruthy();
			if (iso.slice(5, 7) === '02') expect(d.seasonCode, iso).not.toBe('postpentecosten');
		}
	});

	it('month views work far ahead', () => {
		const m = getMonth(2035, 8);
		expect(m.cells).toHaveLength(31);
		expect(m.cells.every((c) => c.feast)).toBe(true);
	});
});

describe('computed calendar agrees with the bundled US Ordo', () => {
	it.each([2026, 2027, 2028])('season, colour, rank and Marian antiphon for every day of %i', (year) => {
		const days = BUNDLED[year];
		const mismatches = days
			.map((b) => ({ b, c: computeDay(b.date) }))
			.filter(({ b, c }) => b.season !== c.season || b.marian !== c.marian || b.celebration.rank !== c.celebration.rank || b.celebration.color !== c.celebration.color)
			.map(({ b }) => b.date);
		expect(mismatches).toEqual([]);
	});
});

describe('the bundled US proper Ordo (civitates-foederatae), 2026–2028', () => {
	it('bundles whole years 2026, 2027 and 2028, from the US calendar', () => {
		expect(BUNDLED_YEARS).toEqual(expect.arrayContaining([2026, 2027, 2028]));
		for (const [year, cal] of [[2026, cal2026], [2027, cal2027], [2028, cal2028]] as const) {
			expect(cal.source, String(year)).toBe('civitates-foederatae');
			expect(cal.days.length, String(year)).toBe(year === 2028 ? 366 : 365);
		}
	});

	it.each([2026, 2027, 2028])('Dec 8 and Dec 25 of %i are of precept in the Ordo and on Today', (year) => {
		for (const md of ['12-08', '12-25']) {
			const iso = `${year}-${md}`;
			const raw = BUNDLED[year].find((d) => d.date === iso);
			expect(raw?.observances?.ofPrecept, iso).toBe(true);
			const d = getDay(iso);
			expect(d.source, iso).toBe('ordo');
			expect(d.badges, iso).toContain('Holy Day of Obligation');
		}
		expect(getMonth(year, 12).cells.filter((c) => c.holyDay).map((c) => c.day)).toEqual(expect.arrayContaining([8, 25]));
	});

	it('the Immaculate Conception is named Patroness of the United States', () => {
		expect(getDay('2027-12-08').badges).toContain('Principal Patroness of the United States');
		expect(getDay('2031-12-08').badges).toContain('Principal Patroness of the United States');
	});

	it('2027 and 2028 come from the bundled Ordo, 2029 on from the computed calendar', () => {
		expect(getDay('2027-06-15').source).toBe('ordo');
		expect(getDay('2028-12-31').source).toBe('ordo');
		expect(getDay('2029-01-01').source).toBe('computed');
	});

	it('keeps the US feasts, bundled and computed', () => {
		expect(getDay('2027-07-24').feast).toBe('St. Francis Solanus');
		expect(getDay('2028-09-26').feast).toMatch(/Isaac Jogues/);
		expect(getDay('2029-04-27').feast).toBe('St. Turibius of Mogrovejo');
		expect(getDay('2030-02-05').commemorations).toContain('St. Agatha');
	});

	it('keeps leap-year February and the Seven Sorrows after St. Joseph', () => {
		expect(getDay('2028-02-25').feast).toBe('St. Matthias the Apostle');
		expect(computeDay('2032-02-25').celebration.name).toBe('St. Matthias the Apostle');
		expect(computeDay('2032-02-24').celebration.name).not.toMatch(/Matthias/);
		expect(getDay('2027-03-20').feast).toBe('Our Lady of the Seven Sorrows');
		expect(getDay('2027-03-19').feast).toBe('St. Joseph');
	});

	it('lists the bundled Liturgical Year Wheels', () => {
		expect(manifest.wheels).toEqual(expect.arrayContaining([2026, 2027]));
	});
});
