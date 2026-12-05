/**
 * The library, read in the browser: the catalog of shelves, picture books, audiobooks and music, and each picture
 * book's pages and readings, as `pnpm storybook:content` wrote them to public/content/. Each is checked against the
 * content format, and fetched once.
 */
import * as v from 'valibot';
import { Book, Catalog } from '@storybook-app/content/schema';

export type { Audiobook, Book, BookSummary, Catalog, Page, Reading } from '@storybook-app/content/schema';
export type Shelf = Catalog['shelves'][number];
export type MusicTrack = Catalog['listen']['music'][number];
export type Painting = Catalog['listen']['gallery'][number];

const base = `${import.meta.env.BASE_URL}content/`;

async function fetchJson(path: string): Promise<unknown | null> {
	const res = await fetch(base + path);
	if (res.status === 404) return null;
	if (!res.ok) throw new Error(`Could not load ${path} (${res.status})`);
	return res.json();
}

let catalog: Promise<Catalog | null> | undefined;

/** The whole library, or null when no library has been built here (a fresh checkout without media). */
export function loadCatalog(): Promise<Catalog | null> {
	catalog ??= fetchJson('catalog.json')
		.then((data) => (data === null ? null : v.parse(Catalog, data)))
		.catch((e) => {
			catalog = undefined;
			throw e;
		});
	return catalog;
}

const books = new Map<string, Promise<Book | null>>();

/** One picture book with its pages, or null if there is no such book. */
export function loadBook(slug: string): Promise<Book | null> {
	if (!/^[a-z0-9-]+$/.test(slug)) return Promise.resolve(null);
	let book = books.get(slug);
	if (!book) {
		book = fetchJson(`books/${slug}.json`).then((data) => (data === null ? null : v.parse(Book, data)));
		book.catch(() => books.delete(slug));
		books.set(slug, book);
	}
	return book;
}

/** The catalog, or a 404 for the route's error page when there is none. */
export async function requireCatalog(): Promise<Catalog> {
	const found = await loadCatalog();
	if (!found) throw new Response('No library', { status: 404, statusText: 'No library' });
	return found;
}

/** An audiobook's whole length, in seconds. */
export function totalDuration(book: { chapters: { duration: number }[] }): number {
	return book.chapters.reduce((s, c) => s + c.duration, 0);
}
