import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { arrange, ShelfRules, shelfOf } from './shelves.ts';

const rules = v.parse(ShelfRules, JSON.parse(readFileSync(new URL('../shelves.json', import.meta.url), 'utf8')));

describe('shelves.json', () => {
	it('puts each series on its own shelf, by slug or author, and the rest on Stories', () => {
		const on = (slug: string, author: string) => shelfOf({ slug, author }, rules);
		expect(on('in-gods-garden-george', 'Amy Steedman')).toBe('in-gods-garden');
		expect(on('saints-and-friendly-beasts-bridget', 'Abbie Farwell Brown')).toBe('saints-and-friendly-beasts');
		expect(on('peter-rabbit', 'Beatrix Potter')).toBe('beatrix-potter');
		expect(on('three-bears', 'L. Leslie Brooke')).toBe('leslie-brooke');
		expect(on('mother-goose', 'Blanche Fisher Wright, pictures')).toBe('rhymes');
		expect(on('aesop', 'Aesop')).toBe('stories');
	});
});

describe('the shelf rules', () => {
	it('must end with exactly one shelf for the rest, and have unique ids', () => {
		const shelf = (id: string, match: object) => ({ id, label: id, match });
		expect(v.safeParse(ShelfRules, { shelves: [shelf('a', { author: 'X' })], first: [] }).success).toBe(false);
		expect(v.safeParse(ShelfRules, { shelves: [shelf('a', { rest: true }), shelf('b', { author: 'X' })], first: [] }).success).toBe(false);
		expect(v.safeParse(ShelfRules, { shelves: [shelf('a', { author: 'X' }), shelf('a', { rest: true })], first: [] }).success).toBe(false);
		expect(v.safeParse(ShelfRules, { shelves: [shelf('a', { author: 'X' }), shelf('b', { rest: true })], first: [] }).success).toBe(true);
	});
});

describe('arrange', () => {
	it('keeps shelf order, leaves out empty shelves, and puts the `first` books first, then the rest by slug', () => {
		const books = [
			{ slug: 'tom-kitten', author: 'Beatrix Potter', shelf: 'beatrix-potter' },
			{ slug: 'peter-rabbit', author: 'Beatrix Potter', shelf: 'beatrix-potter' },
			{ slug: 'benjamin-bunny', author: 'Beatrix Potter', shelf: 'beatrix-potter' },
			{ slug: 'velveteen-rabbit', author: 'Margery Williams', shelf: 'stories' },
			{ slug: 'aesop', author: 'Aesop', shelf: 'stories' }
		];
		expect(arrange(books, rules)).toEqual([
			{ id: 'beatrix-potter', label: 'Beatrix Potter', books: ['peter-rabbit', 'benjamin-bunny', 'tom-kitten'] },
			{ id: 'stories', label: 'Stories', books: ['aesop', 'velveteen-rabbit'] }
		]);
	});
});
