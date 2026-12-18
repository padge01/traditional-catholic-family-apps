import { loadFullMass } from '@oremus/content/full-mass';
import { loadOffice, type HourId } from '@oremus/content/office';
import { collectOf, gospelOf } from '@oremus/content/readings';
import type { QueryClient } from '@tanstack/react-query';
import { loadDay, loadMass, loadMonth, loadPicture, loadStory, shiftIso } from './content';
import { readBundledJson } from './lib/bundled-assets';

/**
 * What every screen loads, for TV, phone and web alike, through one React Query cache. Only the calendar entry is
 * required: a picture, story, Mass or tomorrow that fails to load leaves its own place empty, never the whole page.
 */

const optional = <T>(load: Promise<T | undefined>) => load.catch(() => undefined);

export async function loadToday(date: string) {
	const day = await loadDay(date);
	if (!day) throw new Error(`No calendar entry for ${date}`);
	const [art, story, mass, next] = await Promise.all([
		optional(loadPicture(day.picture)),
		optional(loadStory(day)),
		optional(loadMass(day.mass)),
		optional(loadDay(shiftIso(date, 1)))
	]);
	return { day, art, story, mass, next, gospel: mass && gospelOf(mass), collect: mass && collectOf(mass) };
}

export type TodayPage = Awaited<ReturnType<typeof loadToday>>;

const kept = { staleTime: Infinity, retry: 1 } as const;

export const todayQuery = (date: string) => ({ queryKey: ['today', date], queryFn: () => loadToday(date), ...kept });

export const dayQuery = (date: string) => ({
	queryKey: ['day', date],
	queryFn: async () => {
		const day = await loadDay(date);
		if (!day) throw new Error(`No calendar entry for ${date}`);
		return day;
	},
	...kept
});

export const monthQuery = (year: number, month: number) => ({
	queryKey: ['month', year, month],
	queryFn: () => loadMonth(year, month),
	...kept
});

/** The day and its painting, beside the Mass and Office readers. */
export const readingDayQuery = (date: string) => ({
	queryKey: ['reading-day', date],
	queryFn: async () => {
		const day = await loadDay(date);
		if (!day) throw new Error(`No calendar entry for ${date}`);
		return { day, art: await optional(loadPicture(day.picture)) };
	},
	...kept
});

export type MassView = 'full' | 'propers';

/** The day's Mass: the propers alone, or the full Mass with its ordinary. `null` when the day has none. */
export const massQuery = (date: string, view: MassView, mass: string | undefined) => ({
	queryKey: ['mass', date, view],
	queryFn: async () => (await (view === 'full' ? loadFullMass(date, readBundledJson) : loadMass(mass))) ?? null,
	enabled: !!mass,
	...kept
});

/** One hour of the Office. The hours of a month share their dictionaries, so each file is read once. */
export const officeQuery = (client: QueryClient, date: string, hour: HourId) => ({
	queryKey: ['office', date, hour],
	queryFn: async () => (await loadOffice(date, hour, (path) => client.fetchQuery({
		queryKey: ['office-file', path], queryFn: () => readBundledJson(path), ...kept
	}))) ?? null,
	...kept
});

/** Forget the Office files too, so trying again rereads a dictionary that failed. */
export function retryOffice(client: QueryClient, refetch: () => unknown) {
	client.removeQueries({ queryKey: ['office-file'] });
	void refetch();
}
