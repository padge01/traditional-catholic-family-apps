import { error } from '@sveltejs/kit';
import { fileResponse, mediaFile } from '#lib/server/media.js';
import type { RequestHandler } from './$types';

function serve(request: Request, rel: string, headOnly: boolean): Response {
	const found = mediaFile(rel);
	if (!found) throw error(404, 'Not found');
	const cache = found.type.startsWith('image/') ? 'public, max-age=86400' : found.type === 'application/json' ? 'no-cache' : 'public, max-age=3600';
	return fileResponse(request, found.file, found.type, headOnly, cache);
}

export const GET: RequestHandler = ({ request, params }) => serve(request, params.path, false);
export const HEAD: RequestHandler = ({ request, params }) => serve(request, params.path, true);
