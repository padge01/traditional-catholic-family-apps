import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';

/** One book on the shelf: a folder in BOOKS (or static/books/ in dev) made by tools/build_books.py. */
export type Page = {
	img: string;
	w: number;
	h: number;
	/** Seconds into the default recording when this page begins. */
	start: number;
	/** When each word on the page is spoken, in reading order (see src/lib/words.ts). */
	times: number[];
	heading?: string;
	text: string[];
	moral?: string;
	/** Printed, not read aloud. */
	note?: string;
	title?: boolean;
	verse?: boolean;
};

export type Reading = {
	id: string;
	label: string;
	audio: string;
	duration: number;
	/** Per-page start & word times for alternate narrations; defaults to the book's top-level pages. */
	pages?: { start: number; times: number[] }[];
};

export type MusicTrack = {
	label: string;
	audio: string;
	duration: number;
};

export type VideoTrack = {
	label: string;
	file: string;
	duration: number;
	poster?: string;
	/** WebVTT captions for the film, in the book's folder. Found by itself when `<film>.vtt` sits beside the film. */
	captions?: string;
};

export type Book = {
	slug: string;
	title: string;
	author: string;
	blurb: string;
	credits: string[];
	cover: string;
	/** Optional downscaled WebP shelf thumbnail (e.g. cover.thumb.webp) for low-RAM TV sticks. */
	coverThumb?: string;
	coverW: number;
	coverH: number;
	audio: string;
	duration: number;
	readings?: Reading[];
	music?: MusicTrack;
	video?: VideoTrack;
	/** Which shelf collection the book belongs to (see src/lib/shelf/collections.ts); found from the author when left out. */
	collection?: string;
	pages: Page[];
};

export function booksDir(): string {
	return resolve(process.env.BOOKS || join(process.cwd(), 'static', 'books'));
}

const ORDER = ['peter-rabbit', 'aesop', 'mother-goose']; // the rest follow by name

/**
 * The shelf is read once and kept in memory. It is read again only when the books folder changes (a book
 * added or removed) or one of the book.json files does, so page turns and saves never rescan the disk.
 */
let cache: { dir: string; dirMtime: number; files: Map<string, number>; books: Book[] } | null = null;

function mtime(path: string): number {
	try {
		return statSync(path).mtimeMs;
	} catch {
		return -1;
	}
}

function fresh(dir: string): boolean {
	if (!cache || cache.dir !== dir || cache.dirMtime !== mtime(dir)) return false;
	for (const [file, m] of cache.files) if (mtime(file) !== m) return false;
	return true;
}

export function books(): Book[] {
	const dir = booksDir();
	if (fresh(dir)) return cache!.books;
	if (!existsSync(dir)) {
		cache = null;
		return [];
	}
	const slugs = readdirSync(dir).filter((s) => /^[a-z0-9-]+$/.test(s) && existsSync(join(dir, s, 'book.json')));
	slugs.sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99) || a.localeCompare(b));
	const files = new Map<string, number>();
	const list: Book[] = [];
	for (const s of slugs) {
		const file = join(dir, s, 'book.json');
		try {
			files.set(file, mtime(file));
			const parsed = JSON.parse(readFileSync(file, 'utf8')) as Book;
			const thumbRel = parsed.cover.replace(/\.[^.]+$/, '.thumb.webp');
			if (existsSync(join(dir, s, thumbRel))) parsed.coverThumb = thumbRel;
			list.push(parsed);
		} catch {
			/* a half-written book.json: skipped until it is whole */
		}
	}
	cache = { dir, dirMtime: mtime(dir), files, books: list };
	return list;
}

export function book(slug: string): Book | undefined {
	if (!/^[a-z0-9-]+$/.test(slug)) return undefined;
	return books().find((b) => b.slug === slug);
}

/** The only kinds of file /media serves, with their types. */
export const MEDIA_TYPES: Record<string, string> = {
	'.mp4': 'video/mp4',
	'.m4v': 'video/mp4',
	'.webm': 'video/webm',
	'.mp3': 'audio/mpeg',
	'.m4a': 'audio/mp4',
	'.ogg': 'audio/ogg',
	'.opus': 'audio/ogg',
	'.wav': 'audio/wav',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.png': 'image/png',
	'.webp': 'image/webp',
	'.avif': 'image/avif',
	'.vtt': 'text/vtt; charset=utf-8'
};

/**
 * The same recording or picture may be kept in another encoding than the one asked for: the TV app's smaller
 * builds ask for audio.m4a or p01.webp where this server keeps audio.mp3 and p01.jpg.
 */
const SAME_KIND = [
	['.mp3', '.m4a', '.ogg', '.opus', '.wav'],
	['.jpg', '.jpeg', '.webp', '.png', '.avif']
];

/** The file asked for, or the same name in another encoding of its kind when that one isn't here. */
function inAnyEncoding(path: string): string {
	if (existsSync(path)) return path;
	const ext = extname(path).toLowerCase();
	const stem = path.slice(0, path.length - ext.length);
	const other = SAME_KIND.find((kind) => kind.includes(ext))?.find((e) => existsSync(stem + e));
	return other ? stem + other : path;
}

/** Shared folders that hold media but are not books. Every other `_` folder (such as _tv, the APKs) stays private. */
const SHARED = new Set(['_listen', '_films']);

/**
 * Resolve a media file inside a book's folder (or _listen / _films). Only pictures, audio, video and captions
 * are served: never book.json, dotfiles, the _tv folder, or anything a symlink would lead outside the books folder.
 */
export function bookFile(slug: string, rel: string): string | null {
	if (!rel || rel.includes('\0') || rel.includes('\\')) return null;
	if (!/^[a-z0-9-]+$/.test(slug) && !SHARED.has(slug)) return null;
	const parts = rel.split('/');
	if (parts.some((p) => !p || p.startsWith('.') || p.startsWith('_'))) return null;
	if (!MEDIA_TYPES[extname(rel).toLowerCase()]) return null;
	try {
		const top = realpathSync(booksDir());
		const root = resolve(top, slug);
		const full = realpathSync(inAnyEncoding(resolve(root, rel)));
		const realRoot = realpathSync(root);
		// The folder itself must be inside the books folder, and the file inside the folder, after symlinks.
		if (!realRoot.startsWith(top + sep) || !full.startsWith(realRoot + sep)) return null;
		if (!MEDIA_TYPES[extname(full).toLowerCase()]) return null; // a media-named symlink to something else
		return statSync(full).isFile() ? full : null;
	} catch {
		return null;
	}
}
