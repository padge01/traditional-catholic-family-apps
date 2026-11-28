import { describe, expect, it } from 'vitest';
import { collectionOf, groupByCollection } from './collections.js';

describe('collectionOf', () => {
	it('places books by author when book.json names no collection', () => {
		expect(collectionOf({ slug: 'peter-rabbit', author: 'Beatrix Potter' })).toBe('beatrix-potter');
		expect(collectionOf({ slug: 'johnny-crow', author: 'L. Leslie Brooke' })).toBe('leslie-brooke');
		expect(collectionOf({ slug: 'aesop', author: 'Aesop' })).toBe('classics');
		expect(collectionOf({ slug: 'mother-goose', author: 'Blanche Fisher Wright, pictures' })).toBe('classics');
		expect(collectionOf({ slug: 'just-so-stories', author: 'Rudyard Kipling' })).toBe('classics');
	});

	it('knows the saints and Bible books by slug', () => {
		expect(collectionOf({ slug: 'our-island-saints', author: 'Amy Steedman' })).toBe('saints');
		expect(collectionOf({ slug: 'bible-in-pictures', author: 'Julius Schnorr von Carolsfeld' })).toBe('saints');
	});

	it('follows a collection named in book.json', () => {
		expect(collectionOf({ slug: 'x', author: 'Aesop', collection: 'beatrix-potter' })).toBe('beatrix-potter');
		expect(collectionOf({ slug: 'x', author: 'Anon', collection: 'Lives of the Saints' })).toBe('saints');
		expect(collectionOf({ slug: 'x', author: 'Anon', collection: 'Bible stories' })).toBe('saints');
		expect(collectionOf({ slug: 'x', author: 'Beatrix Potter', collection: 'something else' })).toBe('beatrix-potter');
	});
});

describe('groupByCollection', () => {
	it('keeps shelf order, leaves out empty collections, and keeps each book’s order', () => {
		const books = [
			{ slug: 'peter-rabbit', collection: 'beatrix-potter' as const },
			{ slug: 'aesop', collection: 'classics' as const },
			{ slug: 'benjamin-bunny', collection: 'beatrix-potter' as const }
		];
		const groups = groupByCollection(books);
		expect(groups.map((g) => g.id)).toEqual(['beatrix-potter', 'classics']);
		expect(groups[0].books.map((b) => b.slug)).toEqual(['peter-rabbit', 'benjamin-bunny']);
	});
});
