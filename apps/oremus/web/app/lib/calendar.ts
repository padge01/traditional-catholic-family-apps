/** The calendar page's month: which month to show, its neighbours, and the days in it worth finding first. No liturgical rules. */
import type { Day } from '@oremus/content/schema';
import { format } from 'date-fns';
import { FIRST, LAST, dateFrom, iso, today } from './dates';

/** A month as `yyyy-MM`. */
export type Month = string;

export const FIRST_MONTH: Month = iso(FIRST).slice(0, 7);
export const LAST_MONTH: Month = iso(LAST).slice(0, 7);

const asDate = (month: Month) => new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1);
const asMonth = (d: Date): Month => format(d, 'yyyy-MM');

/** Keeps a month within the years the built calendar covers. */
export const clampMonth = (month: Month): Month => (month < FIRST_MONTH ? FIRST_MONTH : month > LAST_MONTH ? LAST_MONTH : month);

/** The month `n` months before (negative) or after this one. */
export function shiftMonth(month: Month, n: number): Month {
	const d = asDate(month);
	return asMonth(new Date(d.getFullYear(), d.getMonth() + n, 1));
}

/**
 * What the address asks for: the chosen day (`?date=`, else today), and the month to show: `?month=` when it is a real
 * month, else the chosen day's; always within 2026 to 2040. `dated` says whether the address named a day.
 */
export function monthFrom(url: URL): { month: Month; selected: string; dated: boolean } {
	const selected = dateFrom(url);
	const asked = url.searchParams.get('month');
	const valid = asked && /^\d{4}-(0[1-9]|1[0-2])$/.test(asked);
	return { month: clampMonth(valid ? asked : selected.slice(0, 7)), selected, dated: url.searchParams.has('date') && selected !== today() };
}

/** The calendar's address for a month, keeping a chosen day: no more in it than it needs. */
export function calendarHref(month: Month, date?: string): string {
	if (date) return date.slice(0, 7) === month ? `/calendar?date=${date}` : `/calendar?month=${month}&date=${date}`;
	return month === today().slice(0, 7) ? '/calendar' : `/calendar?month=${month}`;
}

/** Every day of the month as `yyyy-MM-dd`. */
export function datesIn(month: Month): string[] {
	const d = asDate(month);
	const count = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
	return Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
}

/** The column, Sunday 0 to Saturday 6, the month's first day falls in. */
export const firstWeekday = (month: Month) => asDate(month).getDay();

export const monthName = (month: Month) => format(asDate(month), 'MMMM yyyy');
export const monthShort = (month: Month) => format(asDate(month), 'MMM');
export const monthLong = (month: Month) => format(asDate(month), 'MMMM');

/** The class, short: "1st class". */
export const classShort = (rank: Day['rank']) => `${['1st', '2nd', '3rd', '4th'][Number(rank) - 1]} class`;

/**
 * The month's days to find first, each in one list only: holy days of obligation, then the other first-class days, and
 * the fast days (a holy day can be a fast day too). All three read straight from the Ordo's marks on each day.
 */
export function highlights(days: Day[]) {
	return {
		holy: days.filter((d) => d.holyDay),
		first: days.filter((d) => d.rank === '1' && !d.holyDay),
		fast: days.filter((d) => d.fast)
	};
}
