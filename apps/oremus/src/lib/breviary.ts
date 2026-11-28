/** Reads the bundled Breviary (static/breviary, see core/breviary.ts) for the Office page. */
import { url } from '@family/web-shell/paths';
import { hourPath, HOURS, resolveRows, yearPath, type BreviaryDay, type HourId, type StoredRow } from './core/breviary.js';
import type { OfficeLine, OfficeRow } from './core/office.js';

// Each file is asked for once; a failure is forgotten so the next try asks again.
const files = new Map<string, Promise<unknown>>();

function file<T>(path: string): Promise<T> {
	let run = files.get(path);
	if (!run) {
		run = fetch(url(path)).then((r) => {
			if (!r.ok) throw new Error(`${path}: ${r.status}`);
			return r.json();
		});
		run.catch(() => files.delete(path));
		files.set(path, run);
	}
	return run as Promise<T>;
}

/** The day's office, or null when the bundled Breviary does not reach that date. */
export async function breviaryDay(date: string): Promise<BreviaryDay | null> {
	try {
		const year = await file<Record<string, BreviaryDay>>(yearPath(date));
		return year[date.slice(5)] ?? null;
	} catch {
		return null;
	}
}

/** One hour of a day as rows of Latin beside English. */
export async function breviaryHour(day: BreviaryDay, hour: HourId): Promise<OfficeRow[]> {
	const path = hourPath(day.h[HOURS.findIndex((h) => h.id === hour)] ?? '');
	if (!path) throw new Error(`no ${hour}`);
	const [rows, common] = await Promise.all([file<StoredRow[]>(path), file<Record<string, OfficeLine[]>>('/breviary/common.json')]);
	return resolveRows(rows, common);
}
