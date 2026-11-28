/**
 * The bundled 1962 Roman Breviary: all eight hours of every day, Latin beside English, built ahead
 * of time by scripts/sync-breviary.mjs from the Divinum Officium engine (rubrics of 1960) and kept
 * in static/breviary, so it needs no server and no network.
 *
 *   <year>.json    each day: its office and the eight hours' file names
 *   common.json    texts said on many days (the psalms, the ordinary), once
 *   h/<id>.json    one hour: rows of [Latin, English], each a list of lines or of names in common.json
 */
import type { OfficeLine, OfficeRow } from './office.js';

export const HOURS = [
	{ id: 'matins', name: 'Matins', latin: 'Matutinum', ad: 'Ad Matutinum', when: 'In the night' },
	{ id: 'lauds', name: 'Lauds', latin: 'Laudes', ad: 'Ad Laudes', when: 'At dawn' },
	{ id: 'prime', name: 'Prime', latin: 'Prima', ad: 'Ad Primam', when: 'Early morning' },
	{ id: 'terce', name: 'Terce', latin: 'Tertia', ad: 'Ad Tertiam', when: 'Mid-morning' },
	{ id: 'sext', name: 'Sext', latin: 'Sexta', ad: 'Ad Sextam', when: 'Midday' },
	{ id: 'none', name: 'None', latin: 'Nona', ad: 'Ad Nonam', when: 'Mid-afternoon' },
	{ id: 'vespers', name: 'Vespers', latin: 'Vesperæ', ad: 'Ad Vesperas', when: 'Evening' },
	{ id: 'compline', name: 'Compline', latin: 'Completorium', ad: 'Ad Completorium', when: 'Before bed' }
] as const;

export type HourId = (typeof HOURS)[number]['id'];

export function validHour(raw?: string | null): HourId | null {
	return HOURS.find((h) => h.id === raw)?.id ?? null;
}

/** The hour that belongs to the time of day (the clock's hour, 0 to 23). */
export function hourForTime(clock: number): HourId {
	if (clock < 5) return 'matins';
	if (clock < 8) return 'lauds';
	if (clock < 9) return 'prime';
	if (clock < 11) return 'terce';
	if (clock < 14) return 'sext';
	if (clock < 17) return 'none';
	if (clock < 20) return 'vespers';
	return 'compline';
}

/** An office as the Breviary names it: "S. Silvestri Abbatis", "III. classis". */
export interface OfficeName {
	/** title */
	t: string;
	/** rank */
	r: string;
	/** commemorations and the like */
	n?: string[];
}

/** A day in <year>.json. */
export interface BreviaryDay extends OfficeName {
	/** The office of Vespers and Compline, when they are the next day's first Vespers. */
	e?: OfficeName;
	/** The eight hours' file names, Matins to Compline. */
	h: string[];
}

/** A cell as stored: lists of lines, with names of common texts standing in for theirs. */
export type StoredCell = (OfficeLine[] | string)[];
export type StoredRow = [StoredCell, StoredCell];

/** The office an hour of the day belongs to. */
export function officeOf(day: BreviaryDay, hour: HourId): OfficeName {
	return day.e && (hour === 'vespers' || hour === 'compline') ? day.e : day;
}

/** Where a day's table and an hour's file are, under static/breviary. */
export function yearPath(date: string): string {
	return `/breviary/${date.slice(0, 4)}.json`;
}
export function hourPath(id: string): string | null {
	return /^[A-Za-z0-9_-]{6,16}$/.test(id) ? `/breviary/h/${id.slice(0, 2).toLowerCase()}/${id}.json` : null;
}

/** An hour as the page shows it: every name replaced by the common text it stands for. */
export function resolveRows(rows: StoredRow[], common: Record<string, OfficeLine[]>): OfficeRow[] {
	const cell = (parts: StoredCell): OfficeLine[] => parts.flatMap((part) => (typeof part === 'string' ? (common[part] ?? []) : part));
	return rows.map(([la, en]) => [cell(la), cell(en)]);
}
