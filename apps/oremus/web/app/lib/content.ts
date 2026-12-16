/** Reads the built content (public/content, made by the content package) and checks it against its schema. */
import * as v from 'valibot';
import { Mass, Pictures, Stories, Year, type Day, type Picture } from '@oremus/content/schema';
import { storyOf } from '@oremus/content/stories';
import { FIRST, LAST, iso } from './dates';

const years = new Map<number, Promise<Map<string, Day>>>();
let pictures: Promise<Record<string, Picture>> | undefined;
let stories: Promise<Stories> | undefined;
const masses = new Map<string, Promise<Mass>>();

const json = (path: string) => fetchJson(`content/${path}`);

async function fetchJson(path: string): Promise<unknown> {
	const res = await fetch(`${import.meta.env.BASE_URL}${path}`);
	if (res.status === 404) throw new Response('Not found', { status: 404 });
	if (!res.ok) throw new Error(`Could not load ${path} (${res.status})`);
	return res.json();
}

const books = new Map<string, Promise<unknown>>();

export function readBook(path: string) {
	let pending = books.get(path);
	if (!pending) {
		pending = fetchJson(path);
		pending.catch(() => books.delete(path));
		if (books.size >= 12) books.delete(books.keys().next().value!);
		books.set(path, pending);
	}
	return pending;
}

/** Each year is fetched once; a failed fetch is forgotten, so the next visit tries again instead of failing for good. */
function year(y: number) {
	let found = years.get(y);
	if (!found) {
		found = json(`calendar/${y}.json`).then((d) => new Map(v.parse(Year, d).days.map((day) => [day.date, day])));
		found.catch(() => years.delete(y));
		years.set(y, found);
	}
	return found;
}

export async function day(iso: string): Promise<Day | undefined> {
	if (iso < firstDay || iso > lastDay) return undefined;
	return (await year(Number(iso.slice(0, 4)))).get(iso);
}

const firstDay = iso(FIRST);
const lastDay = iso(LAST);

/** Every day of a month (`yyyy-MM`) in the Ordo, in order. */
export async function monthDays(month: string): Promise<Day[]> {
	return [...(await year(Number(month.slice(0, 4)))).values()].filter((d) => d.date.startsWith(`${month}-`)).sort((a, b) => a.date.localeCompare(b.date));
}

export function picture(id: string | undefined): Promise<Picture | undefined> {
	if (!id) return Promise.resolve(undefined);
	if (!pictures) {
		pictures = json('pictures.json').then((d) => v.parse(Pictures, d));
		pictures.catch(() => (pictures = undefined));
	}
	return pictures.then((records) => records[id]);
}

/** The children's story for a day: its feast's own, otherwise its season's. The stories are fetched once. */
export function story(day: Day): Promise<string | undefined> {
	if (!stories) {
		stories = json('stories.json').then((d) => v.parse(Stories, d));
		stories.catch(() => (stories = undefined));
	}
	return stories.then((s) => storyOf(s, day));
}

/** A day's Mass (several days share one); fetched once, and forgotten if the fetch fails. */
export function mass(id: string | undefined): Promise<Mass | undefined> {
	if (!id) return Promise.resolve(undefined);
	let found = masses.get(id);
	if (!found) {
		found = json(`missal/${id}.json`).then((d) => v.parse(Mass, d));
		found.catch(() => {
			masses.delete(id);
			if (import.meta.env.PROD && 'caches' in window) {
				void caches.open('oremus-missal').then((cache) => cache.delete(`${import.meta.env.BASE_URL}content/missal/${id}.json`)).catch(() => {});
			}
		});
		masses.set(id, found);
	}
	return found;
}
