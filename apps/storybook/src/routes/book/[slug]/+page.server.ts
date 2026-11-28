import { error } from '@sveltejs/kit';
import { book } from '#lib/server/books.js';

export const prerender = import.meta.env.VITE_OFFLINE === '1';

export const load = ({ params }) => {
	const b = book(params.slug);
	if (!b) error(404, 'That book is not on the shelf.');
	return { book: b };
};
