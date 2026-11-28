/**
 * The day's Mass for the Office page. With the home server it comes from /api/missal (kept on the
 * server's disk); in the builds without a server the app asks the SSPX Ordo API itself and reads
 * the answer with the same parser. Null when it cannot be had (no network), and the page says so.
 */
import { url } from '@family/web-shell/paths';
import type { OrdoLang } from './core/extras.js';
import { massApiUrl, parseMass, validMass, type MassDay } from './core/missal.js';

const OFFLINE = import.meta.env.VITE_OFFLINE === '1';
const kept = new Map<string, MassDay>();

export async function loadMass(date: string, lang: OrdoLang, signal?: AbortSignal): Promise<MassDay | null> {
	const key = `${date}.${lang}`;
	const hit = kept.get(key);
	if (hit) return hit;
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
