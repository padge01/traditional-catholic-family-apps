/**
 * The day's Mass (1962 Missal propers and readings) for the Office page, from the public SSPX Ordo
 * API, in any of its nine languages.
 *
 * Home-server only, like the Ordo extras beside it: each day and language is asked of the API once
 * and kept on disk (the Ordo cache folder, under missal/); a failed fetch is retried after a few
 * minutes, never cached. What is kept is already plain lines (core/missal.ts), never the API's HTML.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { OrdoLang } from '../core/extras.js';
import { MASS_VERSION, ORDO_SOURCE, parseMass, validMass, type MassDay } from '../core/missal.js';
import { getJson, ordoCacheRoot, ordoExtrasEnabled, writeAtomic } from './ordoExtras.js';

const RETRY_AFTER_MS = 10 * 60_000;
const MEMORY_DAYS = 64;

const memory = new Map<string, MassDay>();
const failedAt = new Map<string, number>();
const pending = new Map<string, Promise<MassDay | null>>();

function remember(key: string, day: MassDay) {
	memory.set(key, day);
	// A long-running server keeps only the days lately read; the rest are on disk.
	if (memory.size > MEMORY_DAYS) memory.delete(memory.keys().next().value!);
}

/** The Mass of a day in one language: from memory, disk, or (once) the API. Null when it cannot be had. */
export async function massDay(date: string, lang: OrdoLang): Promise<MassDay | null> {
	if (!ordoExtrasEnabled()) return null;
	const key = `${date}.${lang}`;
	const hit = memory.get(key);
	if (hit) return hit;
	const file = join(ordoCacheRoot(), 'missal', `v${MASS_VERSION}`, `${key}.json`);
	try {
		const disk: unknown = JSON.parse(readFileSync(file, 'utf8'));
		if (validMass(disk, date, lang)) {
			remember(key, disk);
			return disk;
		}
	} catch {
		// not kept yet
	}
	if (Date.now() - (failedAt.get(key) ?? 0) < RETRY_AFTER_MS) return null;
	let run = pending.get(key);
	if (!run) {
		const [y, m, d] = date.split('-').map(Number);
		run = getJson(`/calendar/${y}/${m}/${d}/texts?lang=${lang}&source=${ORDO_SOURCE}`)
			.then((api) => {
				const day = parseMass(api, date, lang);
				if (!day) throw new Error('no Mass in the answer');
				remember(key, day);
				try {
					writeAtomic(file, JSON.stringify(day));
				} catch (e) {
					console.warn('[missal] could not keep', key, (e as Error).message);
				}
				return day;
			})
			.catch((e) => {
				failedAt.set(key, Date.now());
				console.warn('[missal] unavailable for', key, (e as Error).message);
				return null;
			})
			.finally(() => pending.delete(key));
		pending.set(key, run);
	}
	return run;
}
