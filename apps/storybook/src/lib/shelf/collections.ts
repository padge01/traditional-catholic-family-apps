/**
 * The shelf's collections. A book.json may name its own (`"collection": "saints"`); otherwise it is placed by
 * its author or slug. The order here is the order the shelf shows them in.
 */
export const COLLECTIONS = [
	{ id: 'saints', label: 'Saints & Bible' },
	{ id: 'beatrix-potter', label: 'Beatrix Potter' },
	{ id: 'leslie-brooke', label: 'L. Leslie Brooke' },
	{ id: 'classics', label: 'Fables, Rhymes & Classics' }
] as const;

export type CollectionId = (typeof COLLECTIONS)[number]['id'];

const SAINTS = new Set(['in-gods-garden', 'our-island-saints', 'saints-and-friendly-beasts', 'stories-holy-book', 'bible-in-pictures']);

export function collectionOf(book: { slug: string; author: string; collection?: string }): CollectionId {
	const named = book.collection?.trim();
	if (named) {
		const known = COLLECTIONS.find((c) => c.id === named);
		if (known) return known.id;
		if (/saint|bible/i.test(named)) return 'saints';
		if (/potter/i.test(named)) return 'beatrix-potter';
		if (/brooke/i.test(named)) return 'leslie-brooke';
	}
	if (SAINTS.has(book.slug)) return 'saints';
	if (/beatrix potter/i.test(book.author)) return 'beatrix-potter';
	if (/leslie brooke/i.test(book.author)) return 'leslie-brooke';
	return 'classics';
}

/** The collections that hold at least one book, in shelf order, each with its books in their shelf order. */
export function groupByCollection<T extends { collection: CollectionId }>(books: T[]) {
	return COLLECTIONS.map((c) => ({ ...c, books: books.filter((b) => b.collection === c.id) })).filter((c) => c.books.length > 0);
}
