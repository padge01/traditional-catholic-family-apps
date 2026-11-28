import { error } from '@sveltejs/kit';
import { book, bookFile } from '#lib/server/books.js';

export const prerender = import.meta.env.VITE_OFFLINE === '1';

export const load = ({ params }) => {
	const b = book(params.slug);
	if (!b || !b.video) error(404, 'No film for that book.');
	// Captions: the ones book.json names, else a .vtt beside the film with the same name.
	const beside = b.video.file.replace(/\.[^.]+$/, '.vtt');
	const captions = b.video.captions ?? (bookFile(b.slug, beside) ? beside : undefined);
	return { book: b, video: { ...b.video, captions } };
};
