import { describe, expect, it } from 'vitest';
import { pageAt, wordAt } from './timing.ts';
import { blocks, wordCount } from './words.ts';

const timings = [
	{ start: 0, times: [0.2, 0.6] },
	{ start: 4, times: [4.1, 4.5, 5.2] },
	{ start: 9.5, times: [9.6] }
];

describe('pageAt', () => {
	it('is the last page that has started', () => {
		expect(pageAt(timings, 0)).toBe(0);
		expect(pageAt(timings, 3.9)).toBe(0);
		expect(pageAt(timings, 4)).toBe(1);
		expect(pageAt(timings, 9.495)).toBe(2); // a hair early still counts
		expect(pageAt(timings, 120)).toBe(2);
	});
});

describe('wordAt', () => {
	it('is the last word reached, or -1 before the first', () => {
		expect(wordAt(timings[1].times, 4)).toBe(-1);
		expect(wordAt(timings[1].times, 4.1)).toBe(0);
		expect(wordAt(timings[1].times, 5)).toBe(1);
		expect(wordAt(timings[1].times, 60)).toBe(2);
		expect(wordAt([], 1)).toBe(-1);
	});
});

describe('blocks and wordCount', () => {
	const page = { heading: 'The Mice', text: ['Once upon\na time', 'they sang.'], moral: 'Be kind.' };

	it('numbers words in reading order across heading, lines and moral', () => {
		const b = blocks(page);
		expect(b.map((x) => x.kind)).toEqual(['heading', 'para', 'para', 'moral']);
		expect(b[1].lines.map((l) => l.map((w) => w.w))).toEqual([['Once', 'upon'], ['a', 'time']]);
		expect(b.flatMap((x) => x.lines.flat().map((w) => w.i))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
	});

	it('counts the words read aloud, ignoring extra spaces', () => {
		expect(wordCount(page)).toBe(10);
		expect(wordCount({ text: ['  two   words '] })).toBe(2);
		expect(wordCount({ text: [] })).toBe(0);
	});
});
