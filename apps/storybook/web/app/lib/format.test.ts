import { describe, expect, it } from 'vitest';
import { clock, countInWords, inWords, length } from './format';

describe('clock', () => {
	it('shows minutes and seconds', () => {
		expect(clock(0)).toBe('0:00');
		expect(clock(252.9)).toBe('4:12');
	});
	it('shows hours past the hour', () => expect(clock(3729)).toBe('1:02:09'));
	it('treats a missing time as nothing', () => {
		expect(clock(Number.NaN)).toBe('0:00');
		expect(clock(-4)).toBe('0:00');
	});
});

describe('length', () => {
	it('rounds to whole minutes, never none', () => {
		expect(length(10)).toBe('1 min');
		expect(length(186.9)).toBe('3 min');
	});
	it('names hours', () => {
		expect(length(3600)).toBe('1 hr');
		expect(length(3900)).toBe('1 hr 5 min');
	});
});

describe('counts in words', () => {
	it('spells numbers under a hundred', () => {
		expect(inWords(0)).toBe('no');
		expect(inWords(12)).toBe('twelve');
		expect(inWords(34)).toBe('thirty-four');
		expect(inWords(40)).toBe('forty');
		expect(inWords(120)).toBe('120');
	});
	it('agrees the noun with the count', () => {
		expect(countInWords(1, 'book')).toBe('One book');
		expect(countInWords(12, 'book')).toBe('Twelve books');
		expect(countInWords(6, 'piece of music', 'pieces of music')).toBe('Six pieces of music');
	});
});
