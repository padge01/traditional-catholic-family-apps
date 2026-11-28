import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { book } from '#lib/server/books.js';
import { FAMILY, hasServerStore, readState, updateState } from '#lib/server/store.js';

export const GET: RequestHandler = () => {
	return json({ enabled: hasServerStore(), state: readState() });
};

type Body = { action?: string; slug?: string; page?: number; time?: number };

export const POST: RequestHandler = async ({ request }) => {
	if (!hasServerStore()) return json({ ok: false, enabled: false });
	const body = (await request.json().catch(() => ({}))) as Body;
	const found = typeof body.slug === 'string' ? book(body.slug) : undefined;

	if (body.action === 'place' && typeof body.page === 'number' && Number.isFinite(body.page)) {
		if (!found) return json({ ok: false, error: 'Unknown book' }, { status: 400 });
		const page = Math.min(found.pages.length, Math.max(0, Math.floor(body.page)));
		const { state } = await updateState((s) => {
			s.places[FAMILY][found.slug] = page;
			return true;
		});
		return json({ ok: true, state });
	}

	if (body.action === 'film' && typeof body.time === 'number' && Number.isFinite(body.time)) {
		if (!found || !found.video) return json({ ok: false, error: 'Unknown film' }, { status: 400 });
		const time = Math.min(Math.ceil(found.video.duration), Math.max(0, Math.round(body.time)));
		const { state } = await updateState((s) => {
			s.filmPlaces[FAMILY][found.slug] = time;
			return true;
		});
		return json({ ok: true, state });
	}

	return json({ ok: false, error: 'Invalid request' }, { status: 400 });
};
