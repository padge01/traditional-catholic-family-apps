import { describe, expect, it } from 'vitest';
import { choiceOf, runOut, secondsLeft, startSleep } from './sleep';

describe('sleep timer', () => {
	const now = 1_000_000;
	it('is off, or stops at the end, with no clock', () => {
		expect(startSleep('off', now)).toEqual({ kind: 'off' });
		expect(startSleep('end', now)).toEqual({ kind: 'end' });
		expect(secondsLeft({ kind: 'end' }, now)).toBeNull();
		expect(runOut({ kind: 'end' }, now + 9e9)).toBe(false);
	});
	it('counts down minutes and runs out', () => {
		const sleep = startSleep('15', now);
		expect(choiceOf(sleep)).toBe('15');
		expect(secondsLeft(sleep, now)).toBe(900);
		expect(secondsLeft(sleep, now + 60_500)).toBe(840);
		expect(runOut(sleep, now + 899_999)).toBe(false);
		expect(runOut(sleep, now + 900_000)).toBe(true);
		expect(secondsLeft(sleep, now + 999_999)).toBe(0);
	});
});
