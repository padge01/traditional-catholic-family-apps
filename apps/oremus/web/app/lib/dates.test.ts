import { describe, expect, it } from 'vitest';
import { dateFrom, shift, today } from './dates';

describe('dateFrom', () => {
	it('reads a real ?date= from the address', () => {
		expect(dateFrom(new URL('https://x/?date=2026-12-08'))).toBe('2026-12-08');
	});

	it('falls back to today for a missing, malformed or impossible date', () => {
		for (const q of ['', '?date=tomorrow', '?date=2026-02-30', '?date=2026-1-5']) expect(dateFrom(new URL(`https://x/${q}`))).toBe(today());
	});
});

describe('shift', () => {
	it('crosses months, years and leap days', () => {
		expect(shift('2026-12-31', 1)).toBe('2027-01-01');
		expect(shift('2028-03-01', -1)).toBe('2028-02-29');
	});
});
