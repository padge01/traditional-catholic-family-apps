import { books } from '#lib/server/books.js';
import { collectionOf } from '#lib/shelf/collections.js';

export const prerender = import.meta.env.VITE_OFFLINE === '1';

export const load = () => ({
	books: books().map((b) => ({
		slug: b.slug,
		title: b.title,
		author: b.author,
		blurb: b.blurb,
		cover: b.cover,
		coverThumb: b.coverThumb,
		coverW: b.coverW,
		coverH: b.coverH,
		duration: b.duration,
		pages: b.pages.length,
		hasVideo: Boolean(b.video),
		hasMusic: Boolean(b.music),
		readingCount: b.readings?.length ?? 1,
		collection: collectionOf(b)
	}))
});
