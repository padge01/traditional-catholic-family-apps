import { JESSE_TREE, jesseDayForDate } from '@oremus/content/jesse-tree';
import { prayersForSeason, type FamilyPrayer } from '@oremus/content/prayers';
import { deliveredPrayer } from './lib/bundled-assets';

/**
 * The Jesse Tree day to show: the one asked for, else the day that falls on the date in Advent, else the first.
 * Before the first day there is none; after the twenty-fifth, none either.
 */
export function jesseDay(date: string, requested?: string | number | null) {
	const own = jesseDayForDate(date) ?? 1;
	const asked = typeof requested === 'number' ? requested : requested && /^\d{1,2}$/.test(requested) ? Number(requested) : 0;
	const entry = JESSE_TREE[asked - 1] ?? JESSE_TREE[own - 1];
	return { entry, own, previous: JESSE_TREE[entry.day - 2], next: JESSE_TREE[entry.day] };
}

/** The prayers for a season, with the Regina Caeli for the Angelus in Eastertide, ready to show. */
export const seasonPrayers = (season: string) => prayersForSeason(season).map(deliveredPrayer);

/** A prayer's neighbours in the list, going round from the last back to the first. */
export function prayerNeighbours(list: FamilyPrayer[], id: string) {
	const index = list.findIndex((prayer) => prayer.id === id);
	if (index < 0) return;
	return { index, previous: list[(index + list.length - 1) % list.length], next: list[(index + 1) % list.length] };
}
