import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/** The TV apps keep one shared place for the whole family; nobody is asked for a name. */
export const FAMILY = 'family';
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export type LibraryState = {
	children: string[];
	child: string;
	places: Record<string, Record<string, number>>;
	filmPlaces: Record<string, Record<string, number>>;
};

export function isSafeKey(k: unknown): k is string {
	return typeof k === 'string' && k.length > 0 && k.length <= 64 && !FORBIDDEN_KEYS.has(k);
}

/**
 * Older saves kept a place per child. They fold into the one family place, keeping the furthest
 * page (or film time) anyone reached in each book.
 */
function familyPlaces(raw: unknown): Record<string, Record<string, number>> {
	const inner: Record<string, number> = Object.create(null);
	if (raw && typeof raw === 'object') {
		for (const [who, books] of Object.entries(raw as Record<string, unknown>)) {
			if (!isSafeKey(who) || !books || typeof books !== 'object') continue;
			for (const [slug, val] of Object.entries(books as Record<string, unknown>)) {
				if (!isSafeKey(slug) || typeof val !== 'number' || !Number.isFinite(val) || val < 0) continue;
				inner[slug] = Math.max(inner[slug] ?? 0, val);
			}
		}
	}
	const out: Record<string, Record<string, number>> = Object.create(null);
	out[FAMILY] = inner;
	return out;
}

function emptyState(): LibraryState {
	return {
		children: [FAMILY],
		child: FAMILY,
		places: familyPlaces(null),
		filmPlaces: familyPlaces(null)
	};
}

export function hasServerStore(): boolean {
	return Boolean(process.env.DATA);
}

function storePath(): string {
	const dir = process.env.DATA!;
	mkdirSync(dir, { recursive: true });
	return join(dir, 'state.json');
}

export function readState(): LibraryState | null {
	if (!hasServerStore()) return null;
	const p = storePath();
	if (!existsSync(p)) return emptyState();
	try {
		const raw = JSON.parse(readFileSync(p, 'utf8')) as Partial<LibraryState>;
		return {
			children: [FAMILY],
			child: FAMILY,
			places: familyPlaces(raw.places),
			filmPlaces: familyPlaces(raw.filmPlaces)
		};
	} catch {
		return emptyState();
	}
}

/** Every change to state.json goes through this one queue, so two saves at once can't overwrite each other. */
let queue: Promise<unknown> = Promise.resolve();
let seq = 0;

/**
 * Reads the state, lets `change` edit it, and writes it back (atomically: a temp file, then a rename),
 * one change at a time. `change` returns false to leave the file alone (e.g. for a bad request).
 */
export function updateState<T>(change: (state: LibraryState) => T | false): Promise<{ state: LibraryState; result: T | false }> {
	const run = async () => {
		const state = readState() ?? emptyState();
		const result = change(state);
		if (result !== false && hasServerStore()) {
			const p = storePath();
			const tmp = `${p}.${process.pid}.${++seq}.tmp`;
			await writeFile(tmp, JSON.stringify(state, null, '\t'));
			await rename(tmp, p);
		}
		return { state, result };
	};
	const next = queue.then(run, run);
	queue = next.catch(() => {});
	return next;
}
