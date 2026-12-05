import { format, getDay, parseISO } from 'date-fns';
import { describe, expect, it } from 'vitest';
import {
	FIRST_MONTH,
	GRID_ROWS,
	LAST_MONTH,
	canShiftMonth,
	clampMonth,
	daysInMonth,
	focusIsoFor,
	monthLabel,
	monthOf,
	monthWeeks,
	shiftMonth
} from './calendar-grid.ts';

describe('TV calendar grid', () => {
	it('lays December 2026 out Sunday first, starting on Tuesday the 1st', () => {
		const weeks = monthWeeks({ year: 2026, month: 12 });
		expect(weeks).toHaveLength(5);
		expect(weeks[0]).toEqual([null, null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
		expect(weeks[4]).toEqual(['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null]);
	});

	it('fits February 2026 (begins on a Sunday) in exactly four rows', () => {
		const weeks = monthWeeks({ year: 2026, month: 2 });
		expect(weeks).toHaveLength(4);
		expect(weeks[0][0]).toBe('2026-02-01');
		expect(weeks[3][6]).toBe('2026-02-28');
	});

	it('needs six rows for August 2026 (Saturday the 1st, 31 days)', () => {
		const weeks = monthWeeks({ year: 2026, month: 8 });
		expect(weeks).toHaveLength(6);
		expect(weeks[0][6]).toBe('2026-08-01');
		expect(weeks[5][1]).toBe('2026-08-31');
	});

	it('places every day of every bundled month under its true weekday, once, within six rows', () => {
		for (let year = FIRST_MONTH.year; year <= LAST_MONTH.year; year++) {
			for (let month = 1; month <= 12; month++) {
				const weeks = monthWeeks({ year, month });
				expect(weeks.length).toBeGreaterThanOrEqual(4);
				expect(weeks.length).toBeLessThanOrEqual(GRID_ROWS);
				const seen: string[] = [];
				for (const week of weeks) {
					expect(week).toHaveLength(7);
					week.forEach((iso, col) => {
						if (!iso) return;
						expect(getDay(parseISO(iso)), iso).toBe(col);
						seen.push(iso);
					});
				}
				expect(seen).toHaveLength(daysInMonth(year, month));
				expect(seen[0]).toBe(format(new Date(year, month - 1, 1), 'yyyy-MM-dd'));
			}
		}
	});

	it('knows leap Februaries', () => {
		expect(daysInMonth(2028, 2)).toBe(29);
		expect(daysInMonth(2027, 2)).toBe(28);
		expect(daysInMonth(2040, 2)).toBe(29);
	});

	it('moves across year ends and holds at the first and last bundled months', () => {
		expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
		expect(shiftMonth({ year: 2027, month: 1 }, -1)).toEqual({ year: 2026, month: 12 });
		expect(shiftMonth(FIRST_MONTH, -1)).toEqual(FIRST_MONTH);
		expect(shiftMonth(LAST_MONTH, 1)).toEqual(LAST_MONTH);
		expect(canShiftMonth(FIRST_MONTH, -1)).toBe(false);
		expect(canShiftMonth(FIRST_MONTH, 1)).toBe(true);
		expect(canShiftMonth(LAST_MONTH, 1)).toBe(false);
		expect(canShiftMonth(LAST_MONTH, -1)).toBe(true);
		expect(clampMonth({ year: 2025, month: 6 })).toEqual(FIRST_MONTH);
		expect(clampMonth({ year: 2041, month: 2 })).toEqual(LAST_MONTH);
		expect(monthWeeks({ year: 2050, month: 1 })).toEqual(monthWeeks(LAST_MONTH));
	});

	it('names the month and picks the day to focus when a month opens', () => {
		expect(monthLabel({ year: 2026, month: 12 })).toBe('December 2026');
		expect(monthOf('2026-12-04')).toEqual({ year: 2026, month: 12 });
		expect(focusIsoFor({ year: 2026, month: 12 }, '2026-12-04')).toBe('2026-12-04');
		expect(focusIsoFor({ year: 2027, month: 1 }, '2026-12-04')).toBe('2027-01-01');
	});
});
