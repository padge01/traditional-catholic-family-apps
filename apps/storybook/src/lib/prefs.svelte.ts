/**
 * What this device remembers, synced to the server when DATA is configured:
 * day or evening (per device), and the family's page & film time per book. There is one shared
 * family place, so nobody is asked for a name.
 * Places & film times live in reactive $state maps so server hydration updates the shelf immediately.
 */
import type { LibraryState } from './server/store.js';
import { url } from '@family/web-shell/paths';

const get = (k: string) => {
	try {
		return localStorage.getItem(k);
	} catch {
		return null;
	}
};
const put = (k: string, v: string) => {
	try {
		localStorage.setItem(k, v);
	} catch {
		/* a private window: just not remembered */
	}
};

export const prefs = $state({
	evening: false,
	child: 'family',
	places: {} as Record<string, number>,
	filmPlaces: {} as Record<string, number>,
	loaded: false,
	serverSync: false
});

const placeKey = (child: string, slug: string) => `storybook:place:${child}:${slug}`;
const filmKey = (child: string, slug: string) => `storybook:film:${child}:${slug}`;
const voiceKey = (slug: string) => `storybook:voice:${slug}`;
const mapKey = (child: string, slug: string) => `${child}\0${slug}`;

/**
 * Saves that haven't reached the server yet (in flight, or failed because Jess was unreachable). They are
 * kept in localStorage too, so a reload or a closed tab never loses them, and a server snapshot that is
 * older than them never rolls them back. They are sent again the next time the app is shown.
 */
const PENDING_KEY = 'storybook:pending';
const pending = new Map<string, Record<string, unknown>>();

function storePending() {
	if (pending.size) put(PENDING_KEY, JSON.stringify(Object.fromEntries(pending)));
	else {
		try {
			localStorage.removeItem(PENDING_KEY);
		} catch {
			/* nothing to forget */
		}
	}
}

function loadPending() {
	try {
		const saved = JSON.parse(get(PENDING_KEY) ?? '{}') as Record<string, Record<string, unknown>>;
		for (const [id, body] of Object.entries(saved)) if (body && typeof body === 'object') pending.set(id, body);
	} catch {
		/* a damaged list: the local copies in localStorage still hold the places */
	}
}

async function post(body: Record<string, unknown>, keepalive = false): Promise<boolean> {
	const res = await fetch(url('/api/state'), {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(body),
		keepalive
	});
	return res.ok;
}

async function sync(pendingId: string, body: Record<string, unknown>) {
	if (!prefs.serverSync || typeof fetch === 'undefined') return;
	pending.set(pendingId, body);
	storePending();
	try {
		if ((await post(body, true)) && pending.get(pendingId) === body) {
			pending.delete(pendingId);
			storePending();
		}
	} catch {
		/* kept in pending, and sent again on the next refresh */
	}
}

async function flushPending() {
	if (!prefs.serverSync || !pending.size || typeof fetch === 'undefined') return;
	for (const [id, body] of Array.from(pending.entries())) {
		try {
			if ((await post(body)) && pending.get(id) === body) pending.delete(id);
		} catch {
			break;
		}
	}
	storePending();
}

export function hydrateServer(state: LibraryState | null) {
	if (!state) return;
	const first = !prefs.serverSync;
	prefs.serverSync = true;

	for (const [child, books] of Object.entries(state.places)) {
		for (const [slug, page] of Object.entries(books)) {
			const mk = mapKey(child, slug);
			if (pending.has(`place:${mk}`)) continue;
			prefs.places[mk] = page;
			put(placeKey(child, slug), String(page));
		}
	}
	for (const [child, books] of Object.entries(state.filmPlaces)) {
		for (const [slug, sec] of Object.entries(books)) {
			const mk = mapKey(child, slug);
			if (pending.has(`film:${mk}`)) continue;
			prefs.filmPlaces[mk] = sec;
			put(filmKey(child, slug), String(sec));
		}
	}
	// Saves left over from an earlier visit go to the server now that it is known to be there.
	if (first && pending.size) flushPending();
}

export async function refreshFromServer() {
	if (!prefs.serverSync || typeof fetch === 'undefined') return;
	await flushPending();
	try {
		const res = await fetch(url('/api/state'), { cache: 'no-store' });
		if (!res.ok) return;
		const data = (await res.json()) as { enabled?: boolean; state?: LibraryState | null };
		if (data.enabled && data.state) hydrateServer(data.state);
	} catch {}
}

export function loadPrefs() {
	prefs.evening = document.documentElement.dataset.paper === 'evening';
	loadPending();
	try {
		for (let i = 0; i < localStorage.length; i++) {
			const k = localStorage.key(i);
			if (!k) continue;
			if (k.startsWith('storybook:place:')) {
				const rest = k.slice('storybook:place:'.length);
				const sep = rest.lastIndexOf(':');
				if (sep > 0) {
					const mk = mapKey(prefs.child, rest.slice(sep + 1));
					prefs.places[mk] = Math.max(prefs.places[mk] ?? 0, Number(localStorage.getItem(k)) || 0);
				}
			} else if (k.startsWith('storybook:film:')) {
				const rest = k.slice('storybook:film:'.length);
				const sep = rest.lastIndexOf(':');
				if (sep > 0) {
					const mk = mapKey(prefs.child, rest.slice(sep + 1));
					prefs.filmPlaces[mk] = Math.max(prefs.filmPlaces[mk] ?? 0, Number(localStorage.getItem(k)) || 0);
				}
			}
		}
	} catch {}
	prefs.loaded = true;
}

export function setEvening(on: boolean) {
	prefs.evening = on;
	document.documentElement.dataset.paper = on ? 'evening' : 'day';
	document.querySelector<HTMLMetaElement>('meta[name=theme-color]')?.setAttribute('content', on ? '#1c1814' : '#f3ecdf');
	put('storybook:paper', on ? 'evening' : 'day');
}

/** The page (from 0) this child reached in this book. */
export function placeOf(slug: string, child = prefs.child): number {
	const mk = mapKey(child, slug);
	return prefs.places[mk] ?? (Number(get(placeKey(child, slug))) || 0);
}

export function savePlace(slug: string, page: number, child = prefs.child) {
	const mk = mapKey(child, slug);
	prefs.places[mk] = page;
	put(placeKey(child, slug), String(page));
	sync(`place:${mk}`, { action: 'place', child, slug, page });
}

/** Seconds into the film where this child paused. */
export function filmPlaceOf(slug: string, child = prefs.child): number {
	const mk = mapKey(child, slug);
	return prefs.filmPlaces[mk] ?? (Number(get(filmKey(child, slug))) || 0);
}

export function saveFilmPlace(slug: string, time: number, child = prefs.child) {
	const t = Math.max(0, Math.round(time));
	const mk = mapKey(child, slug);
	prefs.filmPlaces[mk] = t;
	put(filmKey(child, slug), String(t));
	sync(`film:${mk}`, { action: 'film', child, slug, time: t });
}

/** Remembered narrator id per book (when a book has multiple readings). */
export function voiceOf(slug: string): string | null {
	return get(voiceKey(slug));
}

export function saveVoice(slug: string, id: string) {
	put(voiceKey(slug), id);
}

if (typeof window !== 'undefined') loadPrefs();
