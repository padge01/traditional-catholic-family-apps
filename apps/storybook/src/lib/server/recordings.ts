/**
 * Family recordings: a grown-up reads a page aloud on a phone or laptop at home, and the recording is kept
 * in DATA/recordings/<book>/ beside a small JSON note of what was read, so Jess can align the family's
 * voices with the words later (as tools/transcribe.py and refine_onsets.py do for the bought narrations).
 *
 * Home-only: it exists only on the server build with DATA set. The offline APK, the desktop app and the
 * public Pages site never have it.
 */
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { hasServerStore } from './store.js';

/** Audio the browsers' MediaRecorder makes, and the file ending each is kept with. */
export const RECORDING_TYPES: Record<string, string> = {
	'audio/webm': 'webm',
	'audio/ogg': 'ogg',
	'audio/mp4': 'm4a',
	'audio/x-m4a': 'm4a',
	'audio/mpeg': 'mp3',
	'audio/wav': 'wav'
};

/** A page read aloud is well under ten minutes; this is far above that at speech bitrates. */
export const MAX_RECORDING_BYTES = 25 * 1024 * 1024;

export function recordingEnabled(): boolean {
	return import.meta.env.VITE_OFFLINE !== '1' && hasServerStore();
}

function recordingsDir(slug: string): string {
	return join(process.env.DATA!, 'recordings', slug);
}

/** A short name for who is reading ("mum", "grandad"), safe as part of a file name. */
export function voiceName(raw: unknown): string | null {
	if (typeof raw !== 'string') return null;
	const v = raw
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
	return /^[a-z0-9][a-z0-9-]{0,31}$/.test(v) ? v : null;
}

export type SavedRecording = { file: string; page: number; voice: string; at: string };

const NAME = /^p(\d{3})-([a-z0-9-]{1,32})-(\d{8}T\d{6,9}Z)\.(webm|ogg|m4a|mp3|wav)$/;

/** The recordings already made for one book. */
export function listRecordings(slug: string): SavedRecording[] {
	if (!recordingEnabled()) return [];
	const dir = recordingsDir(slug);
	if (!existsSync(dir)) return [];
	const out: SavedRecording[] = [];
	for (const file of readdirSync(dir).sort()) {
		const m = NAME.exec(file);
		if (m) out.push({ file, page: Number(m[1]), voice: m[2], at: m[3] });
	}
	return out;
}

/** Keeps one recording (and its note) and returns its file name. */
export async function saveRecording(opts: {
	slug: string;
	page: number;
	voice: string;
	type: string;
	audio: Uint8Array;
	note: Record<string, unknown>;
}): Promise<string> {
	const ext = RECORDING_TYPES[opts.type];
	const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.(\d+)Z$/, '$1Z');
	const base = `p${String(opts.page).padStart(3, '0')}-${opts.voice}-${stamp}`;
	const dir = recordingsDir(opts.slug);
	mkdirSync(dir, { recursive: true });
	await writeFile(join(dir, `${base}.${ext}`), opts.audio, { flag: 'wx' });
	await writeFile(join(dir, `${base}.json`), JSON.stringify(opts.note, null, '\t'), { flag: 'wx' });
	return `${base}.${ext}`;
}
