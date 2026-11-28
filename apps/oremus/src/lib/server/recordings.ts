/**
 * Family recordings: a grown-up reads a saint's story, a Jesse Tree day or a prayer aloud on a phone or
 * laptop at home, and Today, the Jesse Tree and Prayers offer it as "Family recording" from then on.
 *
 * Home-only: it exists only on the server build. The offline APK, the desktop app and the public Pages
 * site never have it. Files live in RECORDINGS_DIR (else DATA/recordings, else MEDIA/recordings), one
 * per key: saving again replaces the old one.
 */
import { existsSync, mkdirSync, readdirSync, renameSync, statSync, unlinkSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { confined, MEDIA_ROOT } from './media.js';

/** Audio the browsers' MediaRecorder makes, and the file ending each is kept with. */
export const RECORDING_TYPES: Record<string, string> = {
	'audio/webm': 'webm',
	'audio/ogg': 'ogg',
	'audio/mp4': 'm4a',
	'audio/x-m4a': 'm4a',
	'audio/mpeg': 'mp3'
};
const TYPE_OF_EXT: Record<string, string> = { webm: 'audio/webm', ogg: 'audio/ogg', m4a: 'audio/mp4', mp3: 'audio/mpeg' };

/** A story read aloud is a few minutes; this is far above that at speech bitrates. */
export const MAX_RECORDING_BYTES = 20 * 1024 * 1024;

/** What can be recorded: a saint or feast card, a Jesse Tree day (MM-DD), a prayer, or a Station of the Cross. */
export const KEY = /^(saint|jesse|prayer|station)\/[a-z0-9-]{1,80}$/;

export function recordingEnabled(): boolean {
	return import.meta.env.VITE_OFFLINE !== '1';
}

export function recordingsRoot(): string {
	const env = process.env.RECORDINGS_DIR ?? (process.env.DATA ? join(process.env.DATA, 'recordings') : undefined);
	return resolve(env ?? join(MEDIA_ROOT, 'recordings'));
}

export interface Recording {
	key: string;
	type: string;
	size: number;
	at: string;
}

/** Every recording kept, by key. */
export function listRecordings(): Recording[] {
	const root = recordingsRoot();
	const out: Recording[] = [];
	for (const kind of ['saint', 'jesse', 'prayer', 'station']) {
		const dir = join(root, kind);
		if (!existsSync(dir)) continue;
		for (const file of readdirSync(dir).sort()) {
			const m = /^([a-z0-9-]{1,80})\.(webm|ogg|m4a|mp3)$/.exec(file);
			if (!m) continue;
			const s = statSync(join(dir, file));
			out.push({ key: `${kind}/${m[1]}`, type: TYPE_OF_EXT[m[2]], size: s.size, at: s.mtime.toISOString() });
		}
	}
	return out;
}

/** The file kept for a key, if any. */
export function findRecording(key: string): { file: string; type: string } | null {
	if (!KEY.test(key)) return null;
	for (const ext of Object.keys(TYPE_OF_EXT)) {
		const file = confined(recordingsRoot(), `${key}.${ext}`);
		if (file) return { file, type: TYPE_OF_EXT[ext] };
	}
	return null;
}

/** Keeps a recording for a key, replacing any earlier one. Written to a temporary file first. */
export async function saveRecording(key: string, type: string, audio: Uint8Array): Promise<void> {
	const ext = RECORDING_TYPES[type];
	if (!KEY.test(key) || !ext) throw new Error('bad recording');
	const target = join(recordingsRoot(), `${key}.${ext}`);
	mkdirSync(dirname(target), { recursive: true });
	const temp = `${target}.${process.pid}.${Date.now()}.part`;
	await writeFile(temp, audio, { flag: 'wx' });
	deleteRecording(key);
	renameSync(temp, target);
}

export function deleteRecording(key: string): boolean {
	let removed = false;
	for (;;) {
		const found = findRecording(key);
		if (!found) return removed;
		unlinkSync(found.file);
		removed = true;
	}
}
