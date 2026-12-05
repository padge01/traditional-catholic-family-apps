import { describe, expect, it } from 'vitest';
import { pageStart, spotAt } from './reading';

const timings = [
	{ start: 0, times: [0.2, 0.6] },
	{ start: 3, times: [3.4, 3.9, 4.5] },
	{ start: 8, times: [] }
];

describe('reading spot', () => {
	it('finds the page and word being read', () => {
		expect(spotAt(timings, 0)).toEqual({ page: 0, word: -1 });
		expect(spotAt(timings, 0.7)).toEqual({ page: 0, word: 1 });
		expect(spotAt(timings, 4)).toEqual({ page: 1, word: 1 });
		expect(spotAt(timings, 9)).toEqual({ page: 2, word: -1 });
	});
	it('starts a page where its reading starts, within the book', () => {
		expect(pageStart(timings, 1)).toBe(3);
		expect(pageStart(timings, 7)).toBe(8);
		expect(pageStart(timings, -1)).toBe(0);
	});
});
