import { error, json } from '@sveltejs/kit';
import { fileResponse } from '#lib/server/media.js';
import {
	deleteRecording,
	findRecording,
	KEY,
	listRecordings,
	MAX_RECORDING_BYTES,
	RECORDING_TYPES,
	recordingEnabled,
	saveRecording
} from '#lib/server/recordings.js';
import type { RequestHandler } from './$types';

/** Not part of any static build: family recording needs the home server. */
export const prerender = false;

function keyOf(url: URL): string {
	const key = url.searchParams.get('key') ?? '';
	if (!KEY.test(key)) error(400, 'Unknown recording');
	return key;
}

/**
 * Only this app's own pages may change recordings. Hosts are compared (not full origins), because behind
 * the home proxy the server may see http while the browser is on https.
 */
function sameOrigin(request: Request, url: URL) {
	const site = request.headers.get('sec-fetch-site');
	if (site) {
		if (site !== 'same-origin') error(403, 'Not allowed');
		return;
	}
	const origin = request.headers.get('origin');
	if (!origin) return; // not a browser (curl on the home network)
	let host: string;
	try {
		host = new URL(origin).host;
	} catch {
		error(403, 'Not allowed');
	}
	const own = [url.host, request.headers.get('host'), request.headers.get('x-forwarded-host')].filter(Boolean);
	if (!own.includes(host)) error(403, 'Not allowed');
}

/** GET: the list of recordings, or ?key=… streams one (with range support for seeking). */
export const GET: RequestHandler = ({ url, request }) => {
	if (!recordingEnabled()) error(404);
	if (!url.searchParams.has('key')) return json({ recordings: listRecordings() }, { headers: { 'Cache-Control': 'no-store' } });
	const found = findRecording(keyOf(url));
	if (!found) error(404, 'No recording yet');
	return fileResponse(request, found.file, found.type, false, 'no-cache');
};

/** POST ?key=…, with the recording as the body (audio/webm, audio/ogg, audio/mp4 or audio/mpeg). */
export const POST: RequestHandler = async ({ url, request }) => {
	if (!recordingEnabled()) error(404);
	sameOrigin(request, url);
	const key = keyOf(url);
	const type = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
	if (!RECORDING_TYPES[type]) error(415, 'Not an audio recording');
	const declared = Number(request.headers.get('content-length') ?? 0);
	if (declared > MAX_RECORDING_BYTES) error(413, 'That recording is too long');

	const audio = new Uint8Array(await request.arrayBuffer());
	if (audio.byteLength < 1024) error(400, 'That recording is empty');
	if (audio.byteLength > MAX_RECORDING_BYTES) error(413, 'That recording is too long');
	try {
		await saveRecording(key, type, audio);
	} catch {
		error(503, 'Recordings cannot be saved on this server');
	}
	return json({ ok: true, recordings: listRecordings() });
};

/** DELETE ?key=… */
export const DELETE: RequestHandler = ({ url, request }) => {
	if (!recordingEnabled()) error(404);
	sameOrigin(request, url);
	if (!deleteRecording(keyOf(url))) error(404, 'No recording yet');
	return json({ ok: true, recordings: listRecordings() });
};
