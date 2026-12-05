import type { Day } from '@oremus/content/schema';
import { describe, expect, it } from 'vitest';
import { calendarHref, clampMonth, classShort, datesIn, firstWeekday, highlights, monthFrom, monthName, shiftMonth } from './calendar';
import { today } from './dates';

const url = (q: string) => new URL(`https://x/calendar${q}`);

describe('monthFrom', () => {
	it("opens the chosen day's month, with that day chosen", () => {
		expect(monthFrom(url('?date=2026-12-08'))).toEqual({ month: '2026-12', selected: '2026-12-08', dated: true });
	});

	it('takes ?month= over the chosen day, and keeps the day chosen', () => {
		expect(monthFrom(url('?month=2027-03&date=2026-12-08'))).toEqual({ month: '2027-03', selected: '2026-12-08', dated: true });
	});

	it("falls back to today's month for a missing or malformed month", () => {
		for (const q of ['', '?month=2027-13', '?month=2027-3', '?month=soon']) {
			const { month, selected, dated } = monthFrom(url(q));
			expect(selected).toBe(today());
			expect(dated).toBe(false);
			expect(month).toBe(clampMonth(today().slice(0, 7)));
		}
	});

	it('keeps to the months the calendar covers, 2026 to 2040', () => {
		expect(monthFrom(url('?month=2025-12')).month).toBe('2026-01');
		expect(monthFrom(url('?month=2041-01')).month).toBe('2040-12');
		expect(monthFrom(url('?month=2040-12')).month).toBe('2040-12');
	});
});

describe('shiftMonth', () => {
	it('crosses years both ways', () => {
		expect(shiftMonth('2026-12', 1)).toBe('2027-01');
		expect(shiftMonth('2027-01', -1)).toBe('2026-12');
		expect(shiftMonth('2026-05', 12)).toBe('2027-05');
	});
});

describe('calendarHref', () => {
	it('keeps a chosen day, and the month only when it is another', () => {
		expect(calendarHref('2026-12', '2026-12-08')).toBe('/calendar?date=2026-12-08');
		expect(calendarHref('2027-01', '2026-12-08')).toBe('/calendar?month=2027-01&date=2026-12-08');
	});

	it("needs nothing in the address for this month", () => {
		expect(calendarHref(today().slice(0, 7))).toBe('/calendar');
		expect(calendarHref('2039-02')).toBe('/calendar?month=2039-02');
	});
});

describe('the month grid', () => {
	it('counts every day, leap years included', () => {
		expect(datesIn('2026-12')).toHaveLength(31);
		expect(datesIn('2026-02')).toHaveLength(28);
		expect(datesIn('2028-02').at(-1)).toBe('2028-02-29');
		expect(datesIn('2026-04')[0]).toBe('2026-04-01');
	});

	it('starts each month under its weekday, Sunday first', () => {
		expect(firstWeekday('2026-12')).toBe(2); // Tuesday 1 December 2026
		expect(firstWeekday('2026-02')).toBe(0); // Sunday 1 February 2026
		expect(firstWeekday('2026-08')).toBe(6); // Saturday 1 August 2026
	});

	it('names the month and the class', () => {
		expect(monthName('2026-12')).toBe('December 2026');
		expect(classShort('1')).toBe('1st class');
		expect(classShort('3')).toBe('3rd class');
	});
});

describe('highlights', () => {
	const day = (date: string, marks: Partial<Day>): Day => ({
		date,
		season: 'adventus',
		feast: date,
		rank: '3',
		color: 'violaceus',
		kind: 'feria',
		commemorations: [],
		holyDay: false,
		fast: false,
		abstinence: false,
		...marks
	});

	it('lists holy days once, other first-class days, and fast days, from the marks on each day', () => {
		const days = [
			day('2026-12-06', { rank: '1' }),
			day('2026-12-07', { fast: true, abstinence: true }),
			day('2026-12-08', { rank: '1', holyDay: true }),
			day('2026-12-11', { abstinence: true }),
			day('2026-12-24', { rank: '1', fast: true })
		];
		const { holy, first, fast } = highlights(days);
		expect(holy.map((d) => d.date)).toEqual(['2026-12-08']);
		expect(first.map((d) => d.date)).toEqual(['2026-12-06', '2026-12-24']);
		expect(fast.map((d) => d.date)).toEqual(['2026-12-07', '2026-12-24']);
	});
});
