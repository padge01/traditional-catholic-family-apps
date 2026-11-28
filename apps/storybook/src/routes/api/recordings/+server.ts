import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { book } from '#lib/server/books.js';
import {
	listRecordings,
	MAX_RECORDING_BYTES,
	RECORDING_TYPES,
	recordingEnabled,
	saveRecording,
	voiceName
} from '#lib/server/recordings.js';

/** Not part of any static build: family recording needs the home server (DATA). */
export const prerender = false;

/** GET ?book=<slug>: the recordings already made for that book. */
export const GET: RequestHandler = ({ url }) => {
	if (!recordingEnabled()) error(404);
	const found = book(url.searchParams.get('book') ?? '');
	if (!found) error(404, 'Unknown book');
	return json({ recordings: listRecordings(found.slug) });
};

/**
 * POST ?book=<slug>&page=<n>&voice=<name>, with the recording as the body (audio/webm, audio/ogg or audio/mp4).
 */
export const POST: RequestHandler = async ({ url, request }) => {
	if (!recordingEnabled()) error(404);
	const found = book(url.searchParams.get('book') ?? '');
	if (!found) error(400, 'Unknown book');
	const page = Number(url.searchParams.get('page'));
	if (!Number.isInteger(page) || page < 0 || page >= found.pages.length) error(400, 'No such page');
	const voice = voiceName(url.searchParams.get('voice'));
	if (!voice) error(400, 'Please give the reader a short name (letters and numbers)');

	const type = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
	if (!RECORDING_TYPES[type]) error(415, 'Not an audio recording');
	const declared = Number(request.headers.get('content-length') ?? 0);
	if (declared > MAX_RECORDING_BYTES) error(413, 'That recording is too long');

	const audio = new Uint8Array(await request.arrayBuffer());
	if (audio.byteLength < 1024) error(400, 'That recording is empty');
	if (audio.byteLength > MAX_RECORDING_BYTES) error(413, 'That recording is too long');

	const p = found.pages[page];
	const file = await saveRecording({
		slug: found.slug,
		page,
		voice,
		type,
		audio,
		note: {
			book: found.slug,
			title: found.title,
			page,
			voice,
			type,
			heading: p.heading ?? null,
			text: p.text,
			moral: p.moral ?? null,
			recordedAt: new Date().toISOString()
		}
	});
	return json({ ok: true, file, recordings: listRecordings(found.slug) });
};
