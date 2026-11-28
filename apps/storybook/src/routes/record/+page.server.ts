import { error } from '@sveltejs/kit';
import { books } from '#lib/server/books.js';
import { recordingEnabled } from '#lib/server/recordings.js';

/** Home-only (needs DATA on the server), so never prerendered into an offline or public build. */
export const prerender = false;

export const load = ({ url }) => {
	// Not on the TV, and not at all without the home server.
	if (!recordingEnabled() || url.searchParams.has('tv')) error(404, 'Recording is only available at home.');
	return {
		books: books().map((b) => ({
			slug: b.slug,
			title: b.title,
			author: b.author,
			pages: b.pages.map((p, i) => ({
				n: i,
				img: p.img,
				w: p.w,
				h: p.h,
				title: Boolean(p.title),
				heading: p.heading,
				text: p.text,
				moral: p.moral
			}))
		}))
	};
};
