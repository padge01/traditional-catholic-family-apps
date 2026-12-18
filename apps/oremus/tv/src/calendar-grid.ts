/** The month grid for the calendar: Sunday-to-Saturday weeks for any month in the bundled years. */

import { format, getDay, getDaysInMonth } from 'date-fns';
import { FIRST_YEAR, LAST_YEAR } from '@oremus/content/range';

export type YearMonth = { year: number; month: number };

export const FIRST_MONTH: YearMonth = { year: FIRST_YEAR, month: 1 };
export const LAST_MONTH: YearMonth = { year: LAST_YEAR, month: 12 };

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/** Rows the screen always draws, so the grid keeps one height whatever the month. */
export const GRID_ROWS = 6;

const serial = ({ year, month }: YearMonth) => year * 12 + (month - 1);
const fromSerial = (n: number): YearMonth => ({ year: Math.floor(n / 12), month: (n % 12) + 1 });

const dateOf = ({ year, month }: YearMonth, day = 1) => new Date(year, month - 1, day);

export const isoOf = (year: number, month: number, day: number) => format(dateOf({ year, month }, day), 'yyyy-MM-dd');

export const monthOf = (iso: string): YearMonth => ({ year: Number(iso.slice(0, 4)), month: Number(iso.slice(5, 7)) });

export const sameMonth = (a: YearMonth, b: YearMonth) => a.year === b.year && a.month === b.month;

export const daysInMonth = (year: number, month: number) => getDaysInMonth(dateOf({ year, month }));

export const monthLabel = (ym: YearMonth) => format(dateOf(ym), 'MMMM yyyy');

/** Keeps a month inside the bundled calendar. */
export function clampMonth(ym: YearMonth): YearMonth {
	return fromSerial(Math.min(serial(LAST_MONTH), Math.max(serial(FIRST_MONTH), serial(ym))));
}

/** The month `delta` months away, held at the first or last bundled month. */
export const shiftMonth = (ym: YearMonth, delta: number) => clampMonth(fromSerial(serial(ym) + delta));

/** Whether moving `delta` months stays inside the bundled calendar. */
export const canShiftMonth = (ym: YearMonth, delta: number) => !sameMonth(shiftMonth(ym, delta), ym);

/**
 * The month's weeks, Sunday first: each row holds 7 slots, an ISO date or `null` for days outside the month.
 * A month spans 4 to 6 rows.
 */
export function monthWeeks(ym: YearMonth): (string | null)[][] {
	const { year, month } = clampMonth(ym);
	const lead = getDay(dateOf({ year, month }));
	const count = daysInMonth(year, month);
	const slots: (string | null)[] = [
		...Array.from({ length: lead }, () => null),
		...Array.from({ length: count }, (_, i) => isoOf(year, month, i + 1))
	];
	while (slots.length % 7 !== 0) slots.push(null);
	const weeks: (string | null)[][] = [];
	for (let i = 0; i < slots.length; i += 7) weeks.push(slots.slice(i, i + 7));
	return weeks;
}

/** The day to focus when a month opens: the chosen date when it falls in that month, else the 1st. */
export function focusIsoFor(ym: YearMonth, chosenIso: string): string {
	const shown = clampMonth(ym);
	return sameMonth(monthOf(chosenIso), shown) ? chosenIso : isoOf(shown.year, shown.month, 1);
}
