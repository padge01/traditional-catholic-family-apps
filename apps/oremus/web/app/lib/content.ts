/** Reads the built content (public/content, made by the content package) and checks it against its schema. */
import * as v from 'valibot';
import { Mass, Pictures, Year, type Day, type Picture } from '@oremus/content/schema';

const years = new Map<number, Promise<Map<string, Day>>>();
let pictures: Promise<Record<string, Picture>> | undefined;
const masses = new Map<string, Promise<Mass>>();

async function json(path: string): Promise<unknown> {
	const res = await fetch(`${import.meta.env.BASE_URL}content/${path}`);
	if (res.status === 404) throw new Response('Not found', { status: 404 });
	if (!res.ok) throw new Error(`Could not load ${path} (${res.status})`);
	return res.json();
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
	return (await year(Number(iso.slice(0, 4)))).get(iso);
}

export function picture(id: string | undefined): Promise<Picture | undefined> {
	if (!pictures) {
		pictures = json('pictures.json').then((d) => v.parse(Pictures, d));
		pictures.catch(() => (pictures = undefined));
	}
	return id ? pictures.then((p) => p[id]) : Promise.resolve(undefined);
}

/** A day's Mass (several days share one); fetched once, and forgotten if the fetch fails. */
export function mass(id: string | undefined): Promise<Mass | undefined> {
	if (!id) return Promise.resolve(undefined);
	let found = masses.get(id);
	if (!found) {
		found = json(`missal/${id}.json`).then((d) => v.parse(Mass, d));
		found.catch(() => masses.delete(id));
		masses.set(id, found);
	}
	return found;
}
