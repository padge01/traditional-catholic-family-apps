import { describe, expect, it } from 'vitest';
import { nextIndex, previousIndex } from './queue';

describe('play order', () => {
	it('goes on through the list and stops at its end', () => {
		expect(nextIndex(0, 3, 'off')).toBe(1);
		expect(nextIndex(2, 3, 'off')).toBeNull();
		expect(previousIndex(0, 3, 'off')).toBeNull();
		expect(previousIndex(2, 3, 'off')).toBe(1);
	});
	it('wraps round when the whole list repeats', () => {
		expect(nextIndex(2, 3, 'all')).toBe(0);
		expect(previousIndex(0, 3, 'all')).toBe(2);
	});
	it('plays the same one again when it repeats', () => expect(nextIndex(1, 3, 'one')).toBe(1));
});
