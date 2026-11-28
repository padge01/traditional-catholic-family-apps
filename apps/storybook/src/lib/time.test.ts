import { describe, expect, it } from 'vitest';
import { clock, minutes, nextSleepMinutes, shelfPlace } from './time.js';
import { resumeLabel } from './listen/positions.js';

describe('minutes', () => {
	it('rounds to whole minutes, never below one', () => {
		expect(minutes(20)).toBe('1 min');
		expect(minutes(7 * 60 + 29)).toBe('7 min');
		expect(minutes(7 * 60 + 31)).toBe('8 min');
	});
	it('says nothing for no length', () => {
		expect(minutes(undefined)).toBe('');
		expect(minutes(0)).toBe('');
	});
});

describe('clock', () => {
	it('shows m:ss', () => {
		expect(clock(0)).toBe('0:00');
		expect(clock(65)).toBe('1:05');
		expect(clock(3599.9)).toBe('59:59');
	});
	it('is 0:00 for nonsense', () => {
		expect(clock(Number.NaN)).toBe('0:00');
		expect(clock(Infinity)).toBe('0:00');
		expect(clock(-3)).toBe('0:00');
	});
});

describe('shelfPlace', () => {
	it('is New before the first page and Finished after the last', () => {
		expect(shelfPlace(0, 12)).toEqual({ text: 'New', done: false, frac: 0 });
		expect(shelfPlace(12, 12)).toEqual({ text: 'Finished', done: true, frac: 1 });
	});
	it('counts story pages without the title page', () => {
		expect(shelfPlace(3, 12)).toEqual({ text: 'Page 3 of 11', done: false, frac: 3 / 11 });
	});
});

describe('nextSleepMinutes', () => {
	it('steps off → 15 → 30 → 45 → off', () => {
		expect(nextSleepMinutes(0)).toBe(15);
		expect(nextSleepMinutes(14 * 60 + 30)).toBe(30);
		expect(nextSleepMinutes(30 * 60)).toBe(45);
		expect(nextSleepMinutes(45 * 60)).toBe(0);
	});
});

describe('resumeLabel', () => {
	it('offers nothing at the very start', () => {
		expect(resumeLabel(undefined, 3)).toBeNull();
		expect(resumeLabel({ chapterIdx: 0, time: 5 }, 3)).toBeNull();
	});
	it('names the chapter when there are chapters', () => {
		expect(resumeLabel({ chapterIdx: 2, time: 245 }, 9)).toBe('Resume Ch. 3 · 4:05');
		expect(resumeLabel({ chapterIdx: 0, time: 75 }, 1)).toBe('Resume 1:15');
	});
});
