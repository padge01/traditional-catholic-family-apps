import { error, json } from '@sveltejs/kit';
import { validOrdoLang } from '#lib/core/extras.js';
import { validIsoDate } from '#lib/core/ordo.js';
import { ordoExtras } from '#lib/server/ordoExtras.js';
import type { RequestHandler } from './$types';

/** Not part of any static build: the extras need the home server (the static app keeps its own art). */
export const prerender = false;

/** The day's Collect (in EN/LA + optional ?lang= from the 9 SSPX API languages) and illumination caption. */
export const GET: RequestHandler = async ({ params, url }) => {
	const date = validIsoDate(params.date);
	if (!date || Number(date.slice(0, 4)) < 2000 || Number(date.slice(0, 4)) > 2100) error(400, 'Unknown date');
	const rawLang = url.searchParams.get('lang');
	const lang = rawLang ? validOrdoLang(rawLang) : null;
	if (rawLang && !lang) error(400, 'Unknown language');
	const extras = await ordoExtras(date, lang);
	const found = Object.keys(extras).length > 0;
	return json(extras, { headers: { 'Cache-Control': found ? 'public, max-age=3600' : 'no-store' } });
};
