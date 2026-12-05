import { describe, expect, it } from 'vitest';
import { carryOn, placeOf, placePercent, placeText, readPlaces, savePlace, type Place, type Store } from './progress';

function memory(): Store & { data: Map<string, string> } {
	const data = new Map<string, string>();
	return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

const place = (over: Partial<Place>): Place => ({ kind: 'audiobook', id: 'sample-story', index: 0, time: 0, at: 1, done: false, ...over });

describe('saved places', () => {
	it('keeps one place per book, the last saved', () => {
		const store = memory();
		savePlace(store, place({ index: 1, time: 30, at: 1 }));
		savePlace(store, place({ index: 2, time: 12, at: 2 }));
		savePlace(store, place({ kind: 'book', id: 'sample-story', time: 5, at: 3 }));
		const all = readPlaces(store);
		expect(Object.keys(all)).toHaveLength(2);
		expect(placeOf(all, 'audiobook', 'sample-story')).toMatchObject({ index: 2, time: 12 });
		expect(placeOf(all, 'book', 'sample-story')).toMatchObject({ time: 5 });
	});

	it('ignores anything unreadable', () => {
		const store = memory();
		store.setItem('storybook:places', 'not json');
		expect(readPlaces(store)).toEqual({});
		store.setItem('storybook:places', JSON.stringify({ 'audiobook:x': { kind: 'audiobook', id: 'x', index: 'one' }, 'book:y': place({ kind: 'book', id: 'z' }) }));
		expect(readPlaces(store)).toEqual({});
		expect(readPlaces(undefined)).toEqual({});
	});

	it('carries on with the latest begun book not yet finished', () => {
		const places = {
			'audiobook:a': place({ id: 'a', index: 3, time: 40, at: 5 }),
			'book:b': place({ kind: 'book', id: 'b', time: 20, at: 9, done: true }),
			'book:c': place({ kind: 'book', id: 'c', time: 0.2, at: 10 }),
			'audiobook:d': place({ id: 'd', index: 0, time: 90, at: 7 })
		};
		expect(carryOn(places)?.id).toBe('d');
		expect(carryOn({})).toBeUndefined();
	});
});

describe('a place in words', () => {
	it('names the chapter and time in an audiobook', () => {
		expect(placeText(place({ index: 2, time: 252 }))).toBe('Chapter 3 · 4:12');
		expect(placeText(place({ done: true }))).toBe('Heard to the end');
	});
	it('names the page in a picture book, after its title page', () => {
		expect(placeText(place({ kind: 'book', page: 5, pages: 13 }))).toBe('Page 5 of 12');
		expect(placeText(place({ kind: 'book', page: 0, pages: 13 }))).toBe('At the title page');
		expect(placeText(place({ kind: 'book' }))).toBe('Begun');
		expect(placeText(place({ kind: 'book', done: true }))).toBe('Read to the end');
	});

	it('turns a place into a 0..100 percentage for the progress bar', () => {
		expect(placePercent(undefined)).toBe(0);
		expect(placePercent(place({ kind: 'book', page: 0, pages: 11 }))).toBe(0);
		expect(placePercent(place({ kind: 'book', page: 5, pages: 11 }))).toBe(50);
		expect(placePercent(place({ kind: 'book', done: true }))).toBe(100);
		expect(placePercent(place({ kind: 'audiobook', index: 3 }), 6)).toBe(50);
	});
});
