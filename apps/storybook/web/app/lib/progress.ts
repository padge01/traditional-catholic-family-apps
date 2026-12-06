/**
 * Where the family got to in each audiobook and picture book, kept in this browser (localStorage), so the front page
 * can offer one "Carry on", every book shows its place and completion, and audiobooks resume at the exact second.
 */
import { useSyncExternalStore } from 'react';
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
	/** Chapter indices heard to the end (audiobooks). */
	completed?: number[];
};
export type Places = Record<string, Place>;

export const SPEEDS = [0.75, 1, 1.25, 1.5] as const;
export type Speed = (typeof SPEEDS)[number];

/** The part of Storage this needs, so tests can give a plain object. */
export type Store = Pick<Storage, 'getItem' | 'setItem'>;

const KEY = 'storybook:places';
const SPEED_KEY = 'storybook:speed';

export const placeKey = (kind: Kind, id: string) => `${kind}:${id}`;

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedPlaces: Places = {};

function notify() {
	cachedRaw = undefined;
	for (const l of listeners) l();
}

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
		(o.pages === undefined || Number.isInteger(o.pages)) &&
		(o.completed === undefined || (Array.isArray(o.completed) && o.completed.every((n) => Number.isInteger(n) && n >= 0)))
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

/** Saves one place over the last saved for the same book, preserving completed chapters when not replaced. */
export function savePlace(store: Store | undefined, place: Place): void {
	try {
		const all = readPlaces(store);
		const key = placeKey(place.kind, place.id);
		const prev = all[key];
		const completed =
			place.completed !== undefined
				? [...new Set(place.completed)].sort((a, b) => a - b)
				: prev?.completed;
		all[key] = completed ? { ...place, completed } : place;
		store?.setItem(KEY, JSON.stringify(all));
		if (store === browserStore()) notify();
	} catch {
		/* not remembered (private browsing, or storage full) */
	}
}

/** Records one chapter as heard to the end, keeping any previously completed chapters. */
export function addCompletedChapter(store: Store | undefined, id: string, chapterIndex: number): number[] {
	const prev = placeOf(readPlaces(store), 'audiobook', id)?.completed ?? [];
	return [...new Set([...prev, chapterIndex])].sort((a, b) => a - b);
}

/** Removes saved progress for a book or audiobook ("Start over"). */
export function resetPlace(store: Store | undefined, kind: Kind, id: string): void {
	try {
		const all = readPlaces(store);
		delete all[placeKey(kind, id)];
		store?.setItem(KEY, JSON.stringify(all));
		if (store === browserStore()) notify();
	} catch {
		/* not remembered */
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

/** Live subscription to saved places in this browser so cards, chapters, and Carry On stay in sync. */
export function usePlaces(): Places {
	return useSyncExternalStore(
		(cb) => {
			listeners.add(cb);
			const onStorage = (e: StorageEvent) => {
				if (e.key === KEY) notify();
			};
			window.addEventListener('storage', onStorage);
			return () => {
				listeners.delete(cb);
				window.removeEventListener('storage', onStorage);
			};
		},
		() => {
			const store = browserStore();
			const raw = store?.getItem(KEY) ?? null;
			if (raw !== cachedRaw) {
				cachedRaw = raw;
				cachedPlaces = readPlaces(store);
			}
			return cachedPlaces;
		},
		() => ({})
	);
}

export function readSpeed(store: Store | undefined): Speed {
	const raw = Number(store?.getItem(SPEED_KEY));
	return (SPEEDS as readonly number[]).includes(raw) ? (raw as Speed) : 1;
}

export function saveSpeed(store: Store | undefined, speed: Speed): void {
	try {
		store?.setItem(SPEED_KEY, String(speed));
	} catch {
		/* not remembered */
	}
}

/**
 * A place in words: "Chapter 3 · 4:12" in an audiobook, "Page 5 of 12" in a picture book (whose title page comes
 * before page 1), and "Finished" once read or heard to the end.
 */
export function placeText(place: Place): string {
	if (place.done) return 'Finished';
	if (place.kind === 'audiobook') return `Chapter ${place.index + 1} · ${clock(place.time)}`;
	if (place.page === undefined || place.pages === undefined) return 'Begun';
	return place.page === 0 ? 'At the title page' : `Page ${place.page} of ${place.pages - 1}`;
}

/** Progress through a book or audiobook as a whole number 0..100 for the Progress bar. */
export function placePercent(place: Place | undefined, chapters?: readonly { duration: number }[]): number {
	if (!place) return 0;
	if (place.done) return 100;
	if (place.kind === 'book') {
		const last = (place.pages ?? 1) - 1;
		if (last <= 0 || place.page === undefined) return 0;
		return Math.round(Math.min(1, Math.max(0, place.page / last)) * 100);
	}
	if (!chapters || chapters.length === 0) return 0;
	return audiobookProgress(place, chapters).percent;
}

/** Exact second-level progress and completion across all chapters of an audiobook. */
export function audiobookProgress(
	place: Place | undefined,
	chapters: readonly { duration: number }[],
	live?: { index: number; time: number }
) {
	const totalSeconds = chapters.reduce((sum, c) => sum + c.duration, 0);
	if (totalSeconds <= 0) return { heardSeconds: 0, totalSeconds: 0, remainingSeconds: 0, percent: 0, completed: new Set<number>() };
	if (place?.done && !live) {
		return {
			heardSeconds: totalSeconds,
			totalSeconds,
			remainingSeconds: 0,
			percent: 100,
			completed: new Set(chapters.map((_, i) => i))
		};
	}
	const activeIndex = live ? live.index : (place?.index ?? 0);
	const activeTime = live ? live.time : (place?.time ?? 0);
	const completed = new Set<number>(place?.completed ?? []);
	// Any chapter before the active index is also treated as heard when no explicit list was recorded yet.
	for (let i = 0; i < activeIndex; i++) completed.add(i);

	let heardSeconds = 0;
	for (let i = 0; i < chapters.length; i++) {
		if (i === activeIndex) {
			heardSeconds += Math.min(Math.max(0, activeTime), chapters[i].duration);
		} else if (completed.has(i)) {
			heardSeconds += chapters[i].duration;
		}
	}
	heardSeconds = Math.min(totalSeconds, heardSeconds);
	const remainingSeconds = Math.max(0, totalSeconds - heardSeconds);
	const percent = Math.round((heardSeconds / totalSeconds) * 100);
	return { heardSeconds, totalSeconds, remainingSeconds, percent, completed };
}
