import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';

// Media lives outside git: MEDIA on the server, otherwise the shared family media cache.
const CACHE = join(homedir(), '.cache/family-tv-media/oremus');
export const MEDIA_ROOT = resolve(process.env.MEDIA ?? (existsSync(CACHE) ? CACHE : 'static/media'));

/** The only kinds of file the media route serves. Scripts, dotfiles and data files are never served. */
export const MEDIA_TYPES: Record<string, string> = {
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.png': 'image/png',
	'.webp': 'image/webp',
	'.avif': 'image/avif',
	'.mp3': 'audio/mpeg',
	'.m4a': 'audio/mp4',
	'.aac': 'audio/aac',
	'.ogg': 'audio/ogg',
	'.oga': 'audio/ogg',
	'.opus': 'audio/ogg',
	'.webm': 'audio/webm'
};

/** Public manifests the app reads, served as JSON. Nothing else with a data extension is. */
const MANIFESTS = new Set(['audio/rosary.json']);

/**
 * Resolves a path inside a root, or null. Both are resolved through symlinks first, so a link inside
 * the media folder can never reach a file outside it.
 */
export function confined(root: string, relPath: string): string | null {
	const cleaned = relPath.replace(/^\/+/, '');
	if (!cleaned || cleaned.includes('\0')) return null;
	// No dotfiles or dot-directories ('.', '..', '.git', '.DS_Store').
	if (cleaned.split(/[\\/]/).some((part) => !part || part.startsWith('.'))) return null;
	let realRoot: string;
	let full: string;
	try {
		realRoot = realpathSync(root);
		full = realpathSync(resolve(realRoot, cleaned));
	} catch {
		return null; // missing file or broken link
	}
	if (!full.startsWith(realRoot + sep)) return null;
	try {
		if (!statSync(full).isFile()) return null;
	} catch {
		return null;
	}
	return full;
}

/** A media file the route may serve, and its type; null when missing, outside MEDIA or not allowed. */
export function mediaFile(relPath: string): { file: string; type: string } | null {
	const cleaned = relPath.replace(/^\/+/, '');
	// Family recordings are served by /api/recordings only.
	if (cleaned.startsWith('recordings/')) return null;
	const type = MANIFESTS.has(cleaned) ? 'application/json' : MEDIA_TYPES[extname(cleaned).toLowerCase()];
	if (!type) return null;
	const file = confined(MEDIA_ROOT, cleaned);
	return file ? { file, type } : null;
}

/** Streams a file, with HTTP range support (audio seeking). */
export function fileResponse(request: Request, file: string, type: string, headOnly: boolean, cache: string): Response {
	const size = statSync(file).size;
	const headers: Record<string, string> = {
		'Content-Type': type,
		'Accept-Ranges': 'bytes',
		'Cache-Control': cache,
		'X-Content-Type-Options': 'nosniff'
	};

	const range = request.headers.get('range');
	if (range) {
		const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
		const unsatisfiable = () => new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
		if (!m || (!m[1] && !m[2])) return unsatisfiable();
		let start: number;
		let end: number;
		if (!m[1]) {
			const suffix = parseInt(m[2], 10);
			if (!suffix || suffix <= 0) return unsatisfiable();
			start = Math.max(0, size - suffix);
			end = size - 1;
		} else {
			start = parseInt(m[1], 10);
			end = m[2] ? Math.min(parseInt(m[2], 10), size - 1) : size - 1;
		}
		if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= size) return unsatisfiable();
		headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
		headers['Content-Length'] = String(end - start + 1);
		if (headOnly) return new Response(null, { status: 206, headers });
		const stream = Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream;
		return new Response(stream, { status: 206, headers });
	}

	headers['Content-Length'] = String(size);
	if (headOnly) return new Response(null, { status: 200, headers });
	const stream = Readable.toWeb(createReadStream(file)) as ReadableStream;
	return new Response(stream, { status: 200, headers });
}
