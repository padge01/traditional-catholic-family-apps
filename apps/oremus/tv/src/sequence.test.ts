import { JESSE_TREE } from '@oremus/content/jesse-tree';
import { describe, expect, it } from 'vitest';
import { jesseDay, prayerNeighbours, seasonPrayers } from './sequence';

describe('Jesse Tree day', () => {
	it('opens on the day that falls on the date in Advent, else the first day', () => {
		expect(jesseDay('2026-12-17').entry.day).toBe(17);
		expect(jesseDay('2026-12-17').own).toBe(17);
		expect(jesseDay('2026-11-30').entry.day).toBe(1);
		expect(jesseDay('2026-12-26').entry.day).toBe(1);
	});

	it('opens the day asked for, ignoring anything that is not a day of the tree', () => {
		expect(jesseDay('2026-12-17', '3').entry.day).toBe(3);
		expect(jesseDay('2026-12-17', 25).entry.day).toBe(25);
		for (const bad of ['0', '26', '3.5', '-1', 'x', '', null, 0, 99]) expect(jesseDay('2026-12-17', bad).entry.day).toBe(17);
	});

	it('has no day before the first or after the last', () => {
		expect(jesseDay('2026-12-01').previous).toBeUndefined();
		expect(jesseDay('2026-12-01').next?.day).toBe(2);
		expect(jesseDay('2026-12-25').next).toBeUndefined();
		expect(jesseDay('2026-12-25').previous?.day).toBe(24);
		for (const { day } of JESSE_TREE) {
			const { previous, next } = jesseDay('2026-12-01', day);
			expect([previous?.day, next?.day]).toEqual([day > 1 ? day - 1 : undefined, day < 25 ? day + 1 : undefined]);
		}
	});
});

describe('prayer order', () => {
	const prayers = seasonPrayers('adventus');

	it('goes round from the last prayer to the first and back', () => {
		const first = prayers[0], last = prayers[prayers.length - 1];
		expect(prayerNeighbours(prayers, first.id)).toMatchObject({ index: 0, previous: last, next: prayers[1] });
		expect(prayerNeighbours(prayers, last.id)?.next).toBe(first);
		expect(prayerNeighbours(prayers, 'not-a-prayer')).toBeUndefined();
		expect(prayerNeighbours([first], first.id)).toMatchObject({ previous: first, next: first });
	});

	it('says the Regina Caeli for the Angelus only in Eastertide', () => {
		const angelus = (season: string) => seasonPrayers(season).find(({ id }) => id === 'angelus')?.title;
		expect(angelus('adventus')).toBe('The Angelus');
		expect(angelus('paschatis')).toBe('Regina Caeli');
		const easter = seasonPrayers('paschatis');
		expect(easter).toHaveLength(prayers.length);
	});
});
