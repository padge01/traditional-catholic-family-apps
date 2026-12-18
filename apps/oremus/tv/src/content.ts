/**
 * Reads the built Oremus content (calendar, pictures, stories, missal) checked against @oremus/content/schema.
 */
import { addDays, format, isValid, parseISO } from 'date-fns';
import * as v from 'valibot';
import { Mass, Pictures, Stories, Year, type Day, type Picture } from '@oremus/content/schema';
import { storyOf } from '@oremus/content/stories';
import { FIRST_DATE, LAST_DATE } from '@oremus/content/range';
import { bundledAssetUri, readBundledJson } from './lib/bundled-assets';

export const FIRST_ISO = FIRST_DATE;
export const LAST_ISO = LAST_DATE;

export const todayIso = (now = new Date()) => format(now, 'yyyy-MM-dd');
export const shiftIso = (iso: string, days: number) => format(addDays(parseISO(iso), days), 'yyyy-MM-dd');
export const formatDate = (iso: string, pattern: string) => format(parseISO(iso), pattern);
export const formatLongDate = (iso: string) => formatDate(iso, 'EEEE, MMMM d, yyyy');

export function validIso(raw: string | null | undefined): string | null {
	if (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) && isValid(parseISO(raw)) && raw >= FIRST_ISO && raw <= LAST_ISO) {
		return raw;
	}
	return null;
}

const years = new Map<number, Promise<Map<string, Day>>>();
let picturesPromise: Promise<Record<string, Picture>> | undefined;
let storiesPromise: Promise<Stories> | undefined;
const masses = new Map<string, Promise<Mass>>();

async function loadJson(path: string): Promise<unknown> {
	const raw = await readBundledJson(`content/${path}`);
	if (raw == null) throw new Error(`Could not load ${path}`);
	return raw;
}

function loadYear(year: number): Promise<Map<string, Day>> {
	let found = years.get(year);
	if (!found) {
		found = loadJson(`calendar/${year}.json`).then((raw) => {
			const parsed = v.parse(Year, raw);
			return new Map(parsed.days.map((d) => [d.date, d]));
		});
		found.catch(() => years.delete(year));
		years.set(year, found);
	}
	return found;
}

export async function loadDay(iso: string): Promise<Day | undefined> {
	const y = Number(iso.slice(0, 4));
	if (y < 2026 || y > 2040) return undefined;
	return (await loadYear(y)).get(iso);
}

/** Every day of one month (month 1–12), in date order; empty outside the bundled years. */
export async function loadMonth(year: number, month: number): Promise<Day[]> {
	if (year < 2026 || year > 2040) return [];
	const prefix = `${year}-${String(month).padStart(2, '0')}-`;
	const days = [...(await loadYear(year)).values()].filter((d) => d.date.startsWith(prefix));
	return days.sort((a, b) => a.date.localeCompare(b.date));
}

export function loadPicture(id: string | undefined): Promise<Picture | undefined> {
	if (!id) return Promise.resolve(undefined);
	if (!picturesPromise) {
		picturesPromise = loadJson('pictures.json').then((raw) => v.parse(Pictures, raw));
		picturesPromise.catch(() => (picturesPromise = undefined));
	}
	return picturesPromise.then((all) => all[id]);
}

export function loadStory(day: Pick<Day, 'feast' | 'season'>): Promise<string | undefined> {
	if (!storiesPromise) {
		storiesPromise = loadJson('stories.json').then((raw) => v.parse(Stories, raw));
		storiesPromise.catch(() => (storiesPromise = undefined));
	}
	return storiesPromise.then((all) => storyOf(all, day));
}

export function loadMass(id: string | undefined): Promise<Mass | undefined> {
	if (!id) return Promise.resolve(undefined);
	let found = masses.get(id);
	if (!found) {
		found = loadJson(`missal/${id}.json`).then((raw) => v.parse(Mass, raw));
		found.catch(() => masses.delete(id));
		masses.set(id, found);
	}
	return found;
}

export const dayMediaUri = (file: string) => bundledAssetUri(`media/${file}`);
export const rosaryMediaUri = (art: string) => bundledAssetUri(`media/rosary/${art}`);
export const jesseMediaUri = (art: string) => bundledAssetUri(`media/jesse-tree/${art}`);
export const prayerMediaUri = (art: string) => bundledAssetUri(`media/${art}`);

export const eastertide = (season: string, feast: string) =>
	['paschatis', 'ascensionis', 'pentecostes'].includes(season) || feast === 'Holy Saturday';
