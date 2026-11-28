/**
 * The day's Mass for the Office page.
 *
 * Latin and English for the bundled years (static/missal, built by scripts/sync-missal.mjs) load
 * straight from the app's own assets so Mass readings work 100% offline. Any other year or
 * vernacular language falls back to /api/missal (home server) or the SSPX Ordo API directly.
 */
import { url } from '@family/web-shell/paths';
import type { OrdoLang } from './core/extras.js';
import {
	MASS_VERSION,
	massApiUrl,
	missalItemPath,
	missalYearPath,
	parseMass,
	validMass,
	type MassDay,
	type MissalDayRef,
	type StoredMass
} from './core/missal.js';

const OFFLINE = import.meta.env.VITE_OFFLINE === '1';
const kept = new Map<string, MassDay>();
const files = new Map<string, Promise<unknown>>();

function bundledFile<T>(path: string): Promise<T> {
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

async function loadBundledMass(date: string, lang: OrdoLang): Promise<MassDay | null> {
	if (lang !== 'la' && lang !== 'en') return null;
	try {
		const year = await bundledFile<Record<string, MissalDayRef>>(missalYearPath(date));
		const id = year[date.slice(5)]?.[lang];
		const path = id ? missalItemPath(id) : null;
		if (!path) return null;
		const stored = await bundledFile<StoredMass>(path);
		const day: MassDay = { v: MASS_VERSION, date, lang, title: stored.title, masses: stored.masses };
		return validMass(day, date, lang) ? day : null;
	} catch {
		return null;
	}
}

export async function loadMass(date: string, lang: OrdoLang, signal?: AbortSignal): Promise<MassDay | null> {
	const key = `${date}.${lang}`;
	const hit = kept.get(key);
	if (hit) return hit;

	const bundled = await loadBundledMass(date, lang);
	if (bundled) {
		kept.set(key, bundled);
		return bundled;
	}
	if (signal?.aborted) return null;

	try {
		let day: MassDay | null;
		if (OFFLINE) {
			const res = await fetch(massApiUrl(date, lang), { signal, headers: { accept: 'application/json' } });
			day = res.ok ? parseMass(await res.json(), date, lang) : null;
		} else {
			const res = await fetch(url(`/api/missal/${date}?lang=${lang}`), { signal });
			const found: unknown = res.ok ? await res.json() : null;
			day = validMass(found, date, lang) ? found : null;
		}
		if (day) kept.set(key, day);
		return day;
	} catch {
		return null;
	}
}
