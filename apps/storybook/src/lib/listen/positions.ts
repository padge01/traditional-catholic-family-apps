/**
 * Where each audiobook or piece of music was left, per device. Keys are storybook:listen:<profile>:<id>.
 * Older saves under another profile still count until the family saves its own.
 */
import { clock } from '#lib/time.js';

export type SavedPos = { chapterIdx: number; time: number };

const PREFIX = 'storybook:listen:';

export function loadPositions(profile: string): Record<string, SavedPos> {
	const map: Record<string, SavedPos> = {};
	try {
		for (let i = 0; i < localStorage.length; i++) {
			const k = localStorage.key(i);
			if (!k || !k.startsWith(PREFIX)) continue;
			const rest = k.slice(PREFIX.length);
			const sep = rest.indexOf(':');
			if (sep < 0) continue;
			const own = rest.slice(0, sep) === profile;
			const id = rest.slice(sep + 1);
			if (!own && map[id]) continue;
			const parsed = JSON.parse(localStorage.getItem(k) ?? 'null');
			if (parsed && typeof parsed.chapterIdx === 'number') map[id] = { chapterIdx: parsed.chapterIdx, time: Number(parsed.time) || 0 };
		}
	} catch {
		/* nothing remembered */
	}
	return map;
}

export function storePosition(profile: string, id: string, pos: SavedPos) {
	try {
		localStorage.setItem(`${PREFIX}${profile}:${id}`, JSON.stringify(pos));
	} catch {
		/* not remembered */
	}
}

/** "Resume Ch. 3 · 4:05", or null when there is nothing worth resuming. */
export function resumeLabel(pos: SavedPos | undefined, chapters: number): string | null {
	if (!pos || (pos.chapterIdx === 0 && pos.time < 10)) return null;
	if (chapters > 1) return `Resume Ch. ${pos.chapterIdx + 1} · ${clock(pos.time)}`;
	return `Resume ${clock(pos.time)}`;
}
