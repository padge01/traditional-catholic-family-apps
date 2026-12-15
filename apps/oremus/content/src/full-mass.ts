import * as v from 'valibot';
import { Mass } from './schema.ts';

const reference = v.pipe(v.number(), v.integer(), v.minValue(0));
export const FullMassIndex = v.object({
	dates: v.record(v.string(), reference),
	orders: v.array(v.object({ title: v.string(), masses: v.array(v.object({ name: v.string(), parts: v.array(reference) })) })),
	pages: v.array(v.pipe(v.string(), v.regex(/^[a-f0-9]{16}$/)))
});
export const PAGE_SIZE = 64;
export const FullMassPage = Mass.entries.masses.item.entries.parts;

type Read = (path: string) => Promise<unknown>;
type Library = {
	index: v.InferOutput<typeof FullMassIndex>;
	pages: Map<string, Promise<v.InferOutput<typeof FullMassPage>>>;
};
const libraries = new WeakMap<Read, Promise<Library>>();

export async function loadFullMass(date: string, read: Read): Promise<Mass | undefined> {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined;
	let library = libraries.get(read);
	if (!library) {
		library = read('content/full-mass/index.json').then((raw) => ({ index: v.parse(FullMassIndex, raw), pages: new Map() }));
		libraries.set(read, library);
		library.catch(() => libraries.delete(read));
	}
	const { index, pages } = await library;
	const id = index.dates[date];
	if (id === undefined) return undefined;
	const order = index.orders[id];
	if (!order) throw new Error(`Missing full Mass for ${date}`);
	async function part(key: number) {
		const page = index.pages[Math.floor(key / PAGE_SIZE)];
		if (!page) throw new Error(`Missing full Mass page for ${date}`);
		let pending = pages.get(page);
		if (!pending) {
			pending = read(`content/full-mass/${page}.json`).then((raw) => v.parse(FullMassPage, raw));
			pages.set(page, pending);
			pending.catch(() => pages.delete(page));
		}
		const found = (await pending)[key % PAGE_SIZE];
		if (!found) throw new Error(`Missing full Mass part ${key} for ${date}`);
		return found;
	}
	const masses = await Promise.all(order.masses.map(async (form) => ({ name: form.name, parts: await Promise.all(form.parts.map(part)) })));
	return { title: order.title, masses };
}
