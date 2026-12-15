import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import * as v from 'valibot';
import { parseCell, parseMass, type Part } from './divinum.ts';
import { FullMassIndex, FullMassPage, PAGE_SIZE } from './full-mass.ts';
import { engine, inParallel, martyrsDates, martyrsTitle, printCommunion, printMass, to1962 } from './missal.ts';
import { Year, type Line, type Mass } from './schema.ts';

const root = join(import.meta.dirname, '../../web/public/content');
const calendar = join(root, 'calendar');
const out = join(root, 'full-mass');
const dates = readdirSync(calendar).filter((file) => /^\d{4}\.json$/.test(file)).sort().flatMap((file) => {
	const year = v.parse(Year, JSON.parse(readFileSync(join(calendar, file), 'utf8')));
	return year.days.filter((day) => day.mass).map((day) => day.date);
}).sort((left, right) => Number(martyrsDates.has(left)) - Number(martyrsDates.has(right)));

const cache = join(import.meta.dirname, '../.cache');
const { dir, commit } = engine(cache);
const printed = join(cache, 'full-mass', commit);
mkdirSync(printed, { recursive: true });
type Printed = Awaited<ReturnType<typeof printMass>>;

async function formsOf(date: string): Promise<Printed[]> {
	const usa = martyrsDates.has(date);
	const file = join(printed, `${date}${usa ? '-usa' : ''}.json.gz`);
	if (existsSync(file)) return JSON.parse(gunzipSync(readFileSync(file)).toString());
	const first = await printMass(dir, date, 1, 'full', usa);
	const forms = [first];
	for (let number = 2; number <= first.choices.length; number++) forms.push(await printMass(dir, date, number, 'full', usa));
	writeFileSync(file, gzipSync(JSON.stringify(forms), { level: 1 }));
	return forms;
}

const cells = new Map<string, Line[]>();
function fullCell(html: string) {
	let lines = cells.get(html);
	if (!lines) {
		lines = parseCell(html, true);
		cells.set(html, lines);
	}
	return lines;
}

const [communion] = parseMass(await printCommunion(dir), fullCell).parts;
if (!communion?.la.length || !communion.en.length) throw new Error('No bilingual Communio from Divinum Officium');
communion.title = 'Communion of the Faithful';

const headings = (lines: Line[]) => lines.flatMap((line, position) => Array.isArray(line) && line[0] === 'h' ? [{ position, title: line[1] }] : []);

function sections(part: Part): Part[] {
	if (part.la[0] === 'Communio' && part.en[0] === 'Communio' && part.la.length === 1 && part.en.length === 1) return [communion];
	const latin = headings(part.la);
	const english = headings(part.en);
	if (!english.length || latin.length !== english.length) return [part];
	const result: Part[] = [];
	let title = part.title;
	let startLa = 0;
	let startEn = 0;
	for (const [index, heading] of english.entries()) {
		result.push({ title, la: part.la.slice(startLa, latin[index].position), en: part.en.slice(startEn, heading.position) });
		title = heading.title;
		startLa = latin[index].position + 1;
		startEn = heading.position + 1;
	}
	result.push({ title, la: part.la.slice(startLa), en: part.en.slice(startEn) });
	return result;
}

async function fullDay(date: string): Promise<Mass> {
	const forms = await formsOf(date);
	const printedForms = forms.map(({ stdout }) => parseMass(stdout, fullCell));
	if (martyrsDates.has(date) && (printedForms.length !== 1 || printedForms[0].title !== martyrsTitle)) {
		throw new Error(`Review full US martyrs' Mass for ${date}`);
	}
	const masses = printedForms.map((form, index) => {
		const parts = form.parts.flatMap(sections);
		if (!form.title || !parts.length || parts.some((part) => !part.la.length || !part.en.length)) {
			throw new Error(`Incomplete bilingual Mass for ${date}, form ${index + 1}`);
		}
		return { name: forms[0].choices[index] ?? 'Missa', parts };
	});
	return { title: printedForms[0].title, masses };
}

function dictionary<Item>() {
	const keys = new Map<string, number>();
	const items: Item[] = [];
	function key(item: Item) {
		const json = JSON.stringify(item);
		const existing = keys.get(json);
		if (existing !== undefined) return existing;
		const id = items.length;
		keys.set(json, id);
		items.push(item);
		return id;
	}
	return { items, key };
}

const days = await inParallel(dates, fullDay, 3);
to1962(days, 'full');
const parts = dictionary<Part>();
const orders = dictionary<v.InferOutput<typeof FullMassIndex>['orders'][number]>();
const byDate = Object.fromEntries(days.map(({ title, masses }, index) => {
	const forms = masses.map((form) => ({ name: form.name, parts: form.parts.map(parts.key) }));
	return [dates[index], orders.key({ title, masses: forms })];
}));
const pages = new Map<string, string>();
for (let offset = 0; offset < parts.items.length; offset += PAGE_SIZE) {
	const json = JSON.stringify(v.parse(FullMassPage, parts.items.slice(offset, offset + PAGE_SIZE)));
	const id = createHash('sha256').update(json).digest('hex').slice(0, 16);
	pages.set(id, json);
}
const index = v.parse(FullMassIndex, { dates: byDate, orders: orders.items, pages: [...pages.keys()] });
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const [id, json] of pages) writeFileSync(join(out, `${id}.json`), json);
writeFileSync(join(out, 'index.json'), JSON.stringify(index));
console.log(`Full Mass: ${days.length} dates, ${orders.items.length} distinct orders, ${parts.items.length} parts in ${pages.size} pages.`);
