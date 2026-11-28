import { error } from '@sveltejs/kit';
import { validIsoDate } from '#lib/core/ordo.js';
import { fileResponse } from '#lib/server/media.js';
import { ordoArtFile } from '#lib/server/ordoExtras.js';
import type { RequestHandler } from './$types';

/** Not part of any static build: the home server keeps a copy of each day's illumination. */
export const prerender = false;

async function serve(request: Request, raw: string, headOnly: boolean): Promise<Response> {
	const date = validIsoDate(raw);
	if (!date || Number(date.slice(0, 4)) < 2000 || Number(date.slice(0, 4)) > 2100) error(400, 'Unknown date');
	const file = await ordoArtFile(date);
	if (!file) error(404, 'No illumination for this day');
	return fileResponse(request, file, 'image/webp', headOnly, 'public, max-age=604800');
}

export const GET: RequestHandler = ({ request, params }) => serve(request, params.date, false);
export const HEAD: RequestHandler = ({ request, params }) => serve(request, params.date, true);
