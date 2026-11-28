import { error, json } from '@sveltejs/kit';
import { validOrdoLang } from '#lib/core/extras.js';
import { validIsoDate } from '#lib/core/ordo.js';
import { massDay } from '#lib/server/missal.js';
import type { RequestHandler } from './$types';

/** Not part of any static build: without the home server the app asks the Ordo API itself. */
export const prerender = false;

/** The day's Mass propers and readings (1962 Missal) as plain lines, in ?lang= (default English). */
export const GET: RequestHandler = async ({ params, url }) => {
	const date = validIsoDate(params.date);
	if (!date || Number(date.slice(0, 4)) < 2000 || Number(date.slice(0, 4)) > 2100) error(400, 'Unknown date');
	const rawLang = url.searchParams.get('lang');
	const lang = rawLang ? validOrdoLang(rawLang) : 'en';
	if (!lang) error(400, 'Unknown language');
	const day = await massDay(date, lang);
	if (!day) return json({ unavailable: true }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
	return json(day, { headers: { 'Cache-Control': 'public, max-age=3600' } });
};
