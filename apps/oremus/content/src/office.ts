import * as v from 'valibot';
import { Line } from './schema.ts';
import type { Part } from './mass.ts';

export const HOURS = [
	{ id: 'matins', name: 'Matins', latin: 'Matutinum', when: 'In the night' },
	{ id: 'lauds', name: 'Lauds', latin: 'Laudes', when: 'At dawn' },
	{ id: 'prime', name: 'Prime', latin: 'Prima', when: 'Early morning' },
	{ id: 'terce', name: 'Terce', latin: 'Tertia', when: 'Mid-morning' },
	{ id: 'sext', name: 'Sext', latin: 'Sexta', when: 'Midday' },
	{ id: 'none', name: 'None', latin: 'Nona', when: 'Mid-afternoon' },
	{ id: 'vespers', name: 'Vespers', latin: 'Vesperæ', when: 'Evening' },
	{ id: 'compline', name: 'Compline', latin: 'Completorium', when: 'Before bed' }
] as const;

export type HourId = (typeof HOURS)[number]['id'];
export type Office = { title: string; rank: string; parts: Part[] };

const references = v.pipe(v.array(v.pipe(v.number(), v.integer(), v.minValue(0))), v.nonEmpty());
const entry = v.object({ title: v.pipe(v.string(), v.nonEmpty()), rank: v.string(), rows: references });
const part = v.object({ title: v.pipe(v.string(), v.nonEmpty()), la: references, en: references });
const dictionaries = v.pipe(v.array(v.pipe(v.string(), v.regex(/^common-[a-f0-9]{16}$/))), v.nonEmpty());
const contents = { rows: v.array(part), lines: v.array(Line) };

/** A book of sections and lines that several months share; a month names its books in order. */
export const OfficeBook = v.object(contents);
export const OfficeMonth = v.object({
	common: dictionaries,
	days: v.record(v.pipe(v.string(), v.isoDate()), v.record(v.picklist(HOURS.map(hour => hour.id)), entry)),
	...contents
});

type Book = { rows?: unknown; lines?: unknown } | null;

/**
 * The lines and sections of a month's books, then of the month itself, are numbered as one list: a section's lines and
 * an hour's sections are indices into it.
 */
export async function loadOffice(date: string, hour: HourId, read: (path: string) => Promise<unknown>): Promise<Office | undefined> {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !HOURS.some(({ id }) => id === hour)) return;
	const month = await read(`content/office/${date.slice(0, 7)}.json`) as Book & {
		common: unknown;
		days: Record<string, Partial<Record<HourId, unknown>>>;
	} | null;
	const selection = month?.days?.[date]?.[hour];
	if (!month || !selection) return;
	const { title, rank, rows } = v.parse(entry, selection);
	const names = v.parse(dictionaries, month.common);
	const books = [...await Promise.all(names.map(name => read(`content/office/${name}.json`) as Promise<Book>)), month];
	const lists = books.map(book => {
		if (!Array.isArray(book?.lines) || !Array.isArray(book.rows)) throw new Error('Incomplete Office');
		return { lines: book.lines as unknown[], rows: book.rows as unknown[] };
	});
	function find(list: 'lines' | 'rows', index: number) {
		for (const book of lists) {
			if (index < book[list].length) return book[list][index];
			index -= book[list].length;
		}
	}
	const expand = (indices: number[]) => indices.map(index => v.parse(Line, find('lines', index)));
	const parts = rows.map(index => {
		const row = v.parse(part, find('rows', index));
		return { title: row.title, la: expand(row.la), en: expand(row.en) };
	});
	return { title, rank, parts };
}
