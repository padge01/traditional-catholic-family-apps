import { describe, expect, it } from 'vitest';
import {
	addCompletedChapter,
	audiobookProgress,
	carryOn,
	placeOf,
	placePercent,
	placeText,
	readPlaces,
	readSpeed,
	resetPlace,
	savePlace,
	saveSpeed,
	type Place,
	type Store
} from './progress';

function memory(): Store & { data: Map<string, string> } {
	const data = new Map<string, string>();
	return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

const place = (over: Partial<Place>): Place => ({ kind: 'audiobook', id: 'sample-story', index: 0, time: 0, at: 1, done: false, ...over });

describe('saved places', () => {
	it('keeps one place per book, the last saved, and preserves completed chapters', () => {
		const store = memory();
		savePlace(store, place({ index: 1, time: 30, at: 1, completed: [0] }));
		savePlace(store, place({ index: 2, time: 12, at: 2 }));
		savePlace(store, place({ kind: 'book', id: 'sample-story', time: 5, at: 3 }));
		const all = readPlaces(store);
		expect(Object.keys(all)).toHaveLength(2);
		expect(placeOf(all, 'audiobook', 'sample-story')).toMatchObject({ index: 2, time: 12, completed: [0] });
		expect(placeOf(all, 'book', 'sample-story')).toMatchObject({ time: 5 });
	});

	it('accumulates completed chapters and resets cleanly', () => {
		const store = memory();
		savePlace(store, place({ index: 1, time: 0, completed: addCompletedChapter(store, 'sample-story', 0) }));
		savePlace(store, place({ index: 2, time: 0, completed: addCompletedChapter(store, 'sample-story', 1) }));
		expect(placeOf(readPlaces(store), 'audiobook', 'sample-story')?.completed).toEqual([0, 1]);
		resetPlace(store, 'audiobook', 'sample-story');
		expect(placeOf(readPlaces(store), 'audiobook', 'sample-story')).toBeUndefined();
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

	it('remembers valid playback speeds and defaults to 1x', () => {
		const store = memory();
		expect(readSpeed(store)).toBe(1);
		saveSpeed(store, 1.25);
		expect(readSpeed(store)).toBe(1.25);
		store.setItem('storybook:speed', '99');
		expect(readSpeed(store)).toBe(1);
	});
});

describe('a place in words and progress', () => {
	it('names the chapter and time in an audiobook', () => {
		expect(placeText(place({ index: 2, time: 252 }))).toBe('Chapter 3 · 4:12');
		expect(placeText(place({ done: true }))).toBe('Finished');
	});

	it('names the page in a picture book, after its title page', () => {
		expect(placeText(place({ kind: 'book', page: 5, pages: 13 }))).toBe('Page 5 of 12');
		expect(placeText(place({ kind: 'book', page: 0, pages: 13 }))).toBe('At the title page');
		expect(placeText(place({ kind: 'book' }))).toBe('Begun');
		expect(placeText(place({ kind: 'book', done: true }))).toBe('Finished');
	});

	it('computes accurate second-level audiobook progress and book percentages', () => {
		const chapters = [{ duration: 600 }, { duration: 600 }, { duration: 600 }];
		expect(placePercent(undefined)).toBe(0);
		expect(placePercent(place({ kind: 'book', page: 5, pages: 11 }))).toBe(50);
		expect(placePercent(place({ kind: 'book', done: true }))).toBe(100);
		const mid = audiobookProgress(place({ index: 1, time: 300, completed: [0] }), chapters);
		expect(mid.heardSeconds).toBe(900);
		expect(mid.remainingSeconds).toBe(900);
		expect(mid.percent).toBe(50);
		expect(mid.completed.has(0)).toBe(true);
		const skipped = audiobookProgress(place({ index: 2, time: 60 }), chapters);
		expect(skipped.completed.size).toBe(0);
		expect(skipped.heardSeconds).toBe(60);
		const done = audiobookProgress(place({ done: true }), chapters);
		expect(done.percent).toBe(100);
		expect(done.remainingSeconds).toBe(0);
	});
});
