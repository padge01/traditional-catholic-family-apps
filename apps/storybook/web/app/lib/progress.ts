/**
 * Where the family got to in each audiobook and picture book, kept in this browser (localStorage), so the front page
 * can offer one "Carry on" and every book shows its place.
 */
import { clock } from './format';

export type Kind = 'audiobook' | 'book';
export type Place = {
	kind: Kind;
	id: string;
	/** The chapter (an audiobook) or the reading (a picture book). */
	index: number;
	/** Seconds into that chapter's or reading's recording. */
	time: number;
	/** When it was saved (milliseconds). */
	at: number;
	/** Heard or read to the end. */
	done: boolean;
	/** A picture book's page (the title page is 0), and how many pages it has. */
	page?: number;
	pages?: number;
};
export type Places = Record<string, Place>;

/** The part of Storage this needs, so tests can give a plain object. */
export type Store = Pick<Storage, 'getItem' | 'setItem'>;

const KEY = 'storybook:places';

export const placeKey = (kind: Kind, id: string) => `${kind}:${id}`;

function isPlace(p: unknown): p is Place {
	if (!p || typeof p !== 'object') return false;
	const o = p as Record<string, unknown>;
	return (
		(o.kind === 'audiobook' || o.kind === 'book') &&
		typeof o.id === 'string' &&
		Number.isInteger(o.index) &&
		typeof o.time === 'number' &&
		Number.isFinite(o.time) &&
		typeof o.at === 'number' &&
		typeof o.done === 'boolean' &&
		(o.page === undefined || Number.isInteger(o.page)) &&
		(o.pages === undefined || Number.isInteger(o.pages))
	);
}

/** Every saved place; anything unreadable is left out. */
export function readPlaces(store: Store | undefined): Places {
	try {
		const raw = JSON.parse(store?.getItem(KEY) ?? '{}') as Record<string, unknown>;
		const out: Places = {};
		for (const [k, p] of Object.entries(raw ?? {})) if (isPlace(p) && k === placeKey(p.kind, p.id)) out[k] = p;
		return out;
	} catch {
		return {};
	}
}

/** Saves one place over the last saved for the same book. */
export function savePlace(store: Store | undefined, place: Place): void {
	try {
		const all = readPlaces(store);
		all[placeKey(place.kind, place.id)] = place;
		store?.setItem(KEY, JSON.stringify(all));
	} catch {
		/* not remembered (private browsing, or storage full) */
	}
}

export function placeOf(places: Places, kind: Kind, id: string): Place | undefined {
	return places[placeKey(kind, id)];
}

/** The book to carry on with: the one saved most recently that is begun and not finished. */
export function carryOn(places: Places): Place | undefined {
	return Object.values(places)
		.filter((p) => !p.done && (p.index > 0 || p.time >= 1))
		.sort((a, b) => b.at - a.at)[0];
}

/** The browser's own store, when there is one. */
export function browserStore(): Store | undefined {
	try {
		return typeof localStorage === 'undefined' ? undefined : localStorage;
	} catch {
		return undefined;
	}
}

/**
 * A place in words: "Chapter 3 · 4:12" in an audiobook, "Page 5 of 12" in a picture book (whose title page comes
 * before page 1), and "Heard to the end" or "Read to the end" once finished.
 */
export function placeText(place: Place): string {
	if (place.done) return place.kind === 'audiobook' ? 'Heard to the end' : 'Read to the end';
	if (place.kind === 'audiobook') return `Chapter ${place.index + 1} · ${clock(place.time)}`;
	if (place.page === undefined || place.pages === undefined) return 'Begun';
	return place.page === 0 ? 'At the title page' : `Page ${place.page} of ${place.pages - 1}`;
}

/** Progress through a book or audiobook as a whole number 0..100 for the Progress bar. */
export function placePercent(place: Place | undefined, totalChapters?: number): number {
	if (!place) return 0;
	if (place.done) return 100;
	if (place.kind === 'book') {
		const last = (place.pages ?? 1) - 1;
		if (last <= 0 || place.page === undefined) return 0;
		return Math.round(Math.min(1, Math.max(0, place.page / last)) * 100);
	}
	if (!totalChapters || totalChapters <= 0) return 0;
	return Math.round(Math.min(1, Math.max(0, place.index / totalChapters)) * 100);
}
