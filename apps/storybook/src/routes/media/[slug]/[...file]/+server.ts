import { createReadStream, statSync } from 'node:fs';
import { extname } from 'node:path';
import { Readable } from 'node:stream';
import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { bookFile, MEDIA_TYPES } from '#lib/server/books.js';

function fileResponse(request: Request, full: string, headOnly: boolean): Response {
	const stat = statSync(full);
	if (!stat.isFile()) error(404);
	const size = stat.size;
	const type = MEDIA_TYPES[extname(full).toLowerCase()] ?? 'application/octet-stream';
	const headers: Record<string, string> = {
		'Content-Type': type,
		'Accept-Ranges': 'bytes',
		'Cache-Control': 'public, max-age=3600',
		'X-Content-Type-Options': 'nosniff'
	};

	const range = request.headers.get('range');
	if (range) {
		const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
		if (!m) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
		let start = m[1] ? Number(m[1]) : 0;
		let end = m[2] ? Number(m[2]) : size - 1;
		if (!m[1] && m[2]) {
			// suffix range: last N bytes
			start = Math.max(0, size - Number(m[2]));
			end = size - 1;
		}
		if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= size) {
			return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
		}
		end = Math.min(end, size - 1);
		const len = end - start + 1;
		headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
		headers['Content-Length'] = String(len);
		if (headOnly) return new Response(null, { status: 206, headers });
		const nodeStream = createReadStream(full, { start, end });
		const body = Readable.toWeb(nodeStream) as ReadableStream;
		return new Response(body, { status: 206, headers });
	}

	headers['Content-Length'] = String(size);
	if (headOnly) return new Response(null, { status: 200, headers });
	const nodeStream = createReadStream(full);
	const body = Readable.toWeb(nodeStream) as ReadableStream;
	return new Response(body, { status: 200, headers });
}

export const GET: RequestHandler = ({ params, request }) => {
	const full = bookFile(params.slug, params.file);
	if (!full) error(404);
	return fileResponse(request, full, false);
};

export const HEAD: RequestHandler = ({ params, request }) => {
	const full = bookFile(params.slug, params.file);
	if (!full) error(404);
	return fileResponse(request, full, true);
};
