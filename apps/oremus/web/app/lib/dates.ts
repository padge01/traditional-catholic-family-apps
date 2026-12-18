import { addDays, format, isValid, parseISO } from 'date-fns';

import { FIRST_YEAR, LAST_YEAR } from '@oremus/content/range';

/** The days the built content covers. */
export const FIRST = new Date(FIRST_YEAR, 0, 1);
export const LAST = new Date(LAST_YEAR, 11, 31);

export const iso = (d: Date) => format(d, 'yyyy-MM-dd');
export const today = () => iso(new Date());

/** The ?date= in the address when it is a real date, else today. */
export function dateFrom(url: URL): string {
	const asked = url.searchParams.get('date');
	return asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) && isValid(parseISO(asked)) ? asked : today();
}

export const shift = (date: string, days: number) => iso(addDays(parseISO(date), days));
export const long = (date: string) => format(parseISO(date), 'EEEE, MMMM d, yyyy');
export const short = (date: string) => format(parseISO(date), 'EEE, MMM d, yyyy');
