import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { imageSize } from 'image-size';
import { describe, expect, it } from 'vitest';
import { JESSE_TREE, jesseDayForDate } from './jesse-tree.ts';

const media = join(dirname(fileURLToPath(import.meta.url)), '../media/jesse-tree');

describe('the Jesse Tree', () => {
	it('has the 25 days in order, December 1 to Christmas', () => {
		expect(JESSE_TREE.map((d) => d.day)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
	});

	it('gives every day its own painting', () => {
		expect(new Set(JESSE_TREE.map((d) => d.art)).size).toBe(25);
	});

	it('has every painting in media/jesse-tree at the size its day gives', () => {
		const wrong = JESSE_TREE.flatMap((d) => {
			const file = join(media, d.art);
			if (!existsSync(file)) return [`${d.art} is missing`];
			const { width, height } = imageSize(readFileSync(file));
			return width === d.w && height === d.h && d.w > 0 && d.h > 0 ? [] : [`${d.art} is ${width}×${height}, not ${d.w}×${d.h}`];
		});
		expect(wrong).toEqual([]);
	});
});

describe('jesseDayForDate', () => {
	it('counts December 1 to 25', () => {
		expect(jesseDayForDate('2026-12-01')).toBe(1);
		expect(jesseDayForDate('2026-12-04')).toBe(4);
		expect(jesseDayForDate('2031-12-25')).toBe(25);
	});

	it('is null on every other day', () => {
		expect(jesseDayForDate('2026-11-30')).toBeNull();
		expect(jesseDayForDate('2026-12-26')).toBeNull();
		expect(jesseDayForDate('2027-01-04')).toBeNull();
		expect(jesseDayForDate('not a date')).toBeNull();
	});
});
