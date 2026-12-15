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
const dictionary = v.pipe(v.string(), v.regex(/^common-[a-f0-9]{16}$/));

export const OfficeMonth = v.object({
	common: dictionary,
	days: v.record(v.pipe(v.string(), v.isoDate()), v.record(v.picklist(HOURS.map(hour => hour.id)), entry)),
	rows: v.array(part),
	lines: v.array(Line)
});

export async function loadOffice(date: string, hour: HourId, read: (path: string) => Promise<unknown>): Promise<Office | undefined> {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !HOURS.some(({ id }) => id === hour)) return;
	const month = await read(`content/office/${date.slice(0, 7)}.json`) as {
		common: string;
		days: Record<string, Partial<Record<HourId, unknown>>>;
		rows: unknown[];
		lines: unknown[];
	} | null;
	const selection = month?.days?.[date]?.[hour];
	if (!month || !selection) return;
	const { title, rank, rows } = v.parse(entry, selection);
	const common = await read(`content/office/${v.parse(dictionary, month.common)}.json`);
	if (!Array.isArray(common) || !Array.isArray(month.lines) || !Array.isArray(month.rows)) throw new Error('Incomplete Office');
	const expand = (indices: number[]) => indices.map(index => v.parse(Line, index < common.length ? common[index] : month.lines[index - common.length]));
	const parts = rows.map(index => {
		const row = v.parse(part, month.rows[index]);
		return { title: row.title, la: expand(row.la), en: expand(row.en) };
	});
	return { title, rank, parts };
}
