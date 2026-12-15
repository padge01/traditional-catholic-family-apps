import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { gzipSync, gunzipSync } from 'node:zlib';
import * as v from 'valibot';
import { clean, parseCell } from './divinum.ts';
import { engine, inParallel } from './missal.ts';
import { HOURS, type HourId } from './office.ts';
import { Line, Year } from './schema.ts';

const cache = join(import.meta.dirname, '../.cache');
const content = join(import.meta.dirname, '../../web/public/content');
const output = join(content, 'office');
const { dir, commit } = engine(cache);
const pages = join(cache, `office-${commit}`);
mkdirSync(pages, { recursive: true });
const run = promisify(execFile);

async function page(date: string) {
	const path = join(pages, `${date}.html.gz`);
	if (existsSync(path)) return gunzipSync(readFileSync(path)).toString();
	const [year, month, day] = date.split('-');
	const { stdout } = await run('perl', ['officium.pl', `date=${month}-${day}-${year}`, 'command=prayOmnes', 'version=Rubrics 1960 - 1960', 'lang2=English', 'content=1'], {
		cwd: join(dir, '../horas'), maxBuffer: 64 * 1024 * 1024
	});
	if (stdout.match(/<H2 ID=/g)?.length !== HOURS.length) throw new Error(`Incomplete Office on ${date}`);
	writeFileSync(`${path}.tmp`, gzipSync(stdout, { level: 2 }));
	renameSync(`${path}.tmp`, path);
	return stdout;
}

function headline(html: string) {
	const head = [...html.matchAll(/<P ALIGN=CENTER>([\s\S]*?)<\/P>/gi)].at(-1)?.[1];
	if (!head) return;
	const title = clean(head.replace(/<SPAN\b[\s\S]*$/i, '').replace(/<[^>]+>/g, ' ')).trim();
	const rank = clean(/color:maroon;?["']?>([^<]*)</i.exec(head)?.[1] ?? '').trim();
	if (title) return { title, rank };
}

type Row = { title: string; la: number[]; en: number[] };
type Entry = { title: string; rank: string; rows: number[] };
type Month = { days: Record<string, Partial<Record<HourId, Entry>>> };

const texts = new Map<string, number>();
const lines: Line[] = [];
function intern(line: Line) {
	const key = JSON.stringify(line);
	let index = texts.get(key);
	if (index === undefined) {
		index = lines.length;
		texts.set(key, index);
		lines.push(v.parse(Line, line));
	}
	return index;
}

const partKeys = new Map<string, number>();
const parts: Row[] = [];
function internPart(row: Row) {
	const key = JSON.stringify(row);
	let index = partKeys.get(key);
	if (index === undefined) {
		index = parts.push(row) - 1;
		partKeys.set(key, index);
	}
	return index;
}

function cell(html: string) {
	return parseCell(html).flatMap((line): Line[] => {
		if (Array.isArray(line)) {
			if (line[0] === 'h' && line[2]) return [['h', line[1]], ['r', line[2]]];
			if (line[0] === 'm' && /^\[\d+\]$/.test(line[2])) return [['r', line[1]]];
		}
		return [line];
	});
}

function sectionName(lines: Line[]) {
	const label = lines.find(line => Array.isArray(line) && line[0] === 'h') ?? lines.find(line => Array.isArray(line) && line[0] === 'r' && /^(Psalm|Canticle)\b/.test(line[1]));
	if (Array.isArray(label)) return label[1];
	const first = lines[0];
	const text = typeof first === 'string' ? first : !first ? '' : first[0] === 'm' ? first[2] : first[1];
	const words = text.replace(/[{}]/g, '').trim().split(/\s+/);
	return words.length > 6 ? `${words.slice(0, 6).join(' ')}…` : words.join(' ');
}

function parseDay(date: string, html: string, month: Month) {
	const sections = html.split(/<H2 ID='([A-Za-z]+)top'>[^<]*<\/H2>/);
	let heading = headline(sections[0]);
	const hours: Month['days'][string] = {};
	for (let step = 1; step < sections.length; step += 2) {
		const hour = HOURS.find(item => (item.id === 'vespers' ? 'Vespera' : item.latin) === sections[step]);
		if (!heading || !hour || hours[hour.id]) throw new Error(`Unknown Office on ${date}: ${sections[step]}`);
		const [table, after = ''] = sections[step + 1].split(/<\/TABLE>/i);
		const rows: number[] = [];
		for (const row of table.split(/<TR\b[^>]*>/i).slice(1)) {
			const [la, en] = [...row.matchAll(/<TD\b[^>]*>([\s\S]*?)(?=<TD\b|<\/TR>|$)/gi)].map(match => cell(match[1]));
			if (!la?.length && !en?.length) continue;
			if (!la?.length || !en?.length) throw new Error(`Unpaired row on ${date} at ${hour.name}: ${JSON.stringify([la?.[0], en?.[0]])}`);
			const title = sectionName(en) || `Section ${rows.length + 1}`;
			rows.push(internPart({ title, la: la.map(intern), en: en.map(intern) }));
		}
		if (!rows.length) throw new Error(`Empty ${hour.name} on ${date}`);
		hours[hour.id] = { ...heading, rows };
		heading = headline(after) ?? heading;
	}
	if (Object.keys(hours).length !== HOURS.length) throw new Error(`Incomplete Office on ${date}`);
	month.days[date] = hours;
}

const months = new Map<string, Month>();
const calendar = join(content, 'calendar');
for (const file of readdirSync(calendar).filter(name => /^\d{4}\.json$/.test(name)).sort()) {
	const year = v.parse(Year, JSON.parse(readFileSync(join(calendar, file), 'utf8')));
	for (const [key, days] of Object.entries(Object.groupBy(year.days, day => day.date.slice(0, 7)))) {
		const month: Month = { days: {} };
		const pages = await inParallel(days!, day => page(day.date), 5);
		pages.forEach((html, index) => parseDay(days![index].date, html, month));
		months.set(key, month);
	}
	console.log(year.year, year.days.length, 'days of the Office');
}

// Each month's file keeps only the texts and sections no other month reads. One that comes back in four or more calendar
// months goes in the book every month reads; any other repeat goes in the book of each calendar month it comes in (every
// December, say), so one hour still downloads about what its own month needs. The month lists its books in reading
// order, and the lines and sections of the books, then of the month, are numbered as one list.
const SHARED = 4;
type Book = { lines: number[]; rows: number[] };
const everyMonth: Book = { lines: [], rows: [] };
const calendarMonths = new Map<string, Book>();
{
	const used = (count: number) => Array.from({ length: count }, () => new Set<string>());
	const lineMonths = used(lines.length);
	const rowMonths = used(parts.length);
	for (const [key, month] of months) {
		for (const hours of Object.values(month.days)) for (const entry of Object.values(hours)) for (const index of entry!.rows) {
			rowMonths[index].add(key);
			for (const line of [...parts[index].la, ...parts[index].en]) lineMonths[line].add(key);
		}
	}
	for (const key of months.keys()) if (!calendarMonths.has(key.slice(5))) calendarMonths.set(key.slice(5), { lines: [], rows: [] });
	function place(keys: Set<string>, add: (book: Book) => void) {
		if (keys.size < 2) return;
		const calendar = new Set([...keys].map(key => key.slice(5)));
		if (calendar.size >= SHARED) add(everyMonth);
		else for (const month of calendar) add(calendarMonths.get(month)!);
	}
	lineMonths.forEach((keys, index) => place(keys, book => book.lines.push(index)));
	rowMonths.forEach((keys, index) => place(keys, book => book.rows.push(index)));
}

type Numbering = { lines: Map<number, number>; rows: Map<number, number> };
function numbering(books: Book[]): Numbering {
	const result: Numbering = { lines: new Map(), rows: new Map() };
	for (const book of books) {
		for (const index of book.lines) result.lines.set(index, result.lines.size);
		for (const index of book.rows) result.rows.set(index, result.rows.size);
	}
	return result;
}
function number(map: Map<number, number>, index: number) {
	const found = map.get(index);
	if (found === undefined) throw new Error(`Office text ${index} is not in its books`);
	return found;
}
const numbered = (row: Row, lineNumbers: Map<number, number>) =>
	({ title: row.title, la: row.la.map(index => number(lineNumbers, index)), en: row.en.map(index => number(lineNumbers, index)) });

mkdirSync(output, { recursive: true });
const written = new Set<string>();
function writeBook(books: Book[]) {
	const book = books.at(-1)!;
	const { lines: lineNumbers } = numbering(books);
	const encoded = JSON.stringify({ lines: book.lines.map(index => lines[index]), rows: book.rows.map(index => numbered(parts[index], lineNumbers)) });
	const name = `common-${createHash('sha256').update(encoded).digest('hex').slice(0, 16)}`;
	if (!written.has(name)) writeFileSync(join(output, `${name}.json`), encoded);
	written.add(name);
	return name;
}
const shared = writeBook([everyMonth]);
for (const [key, month] of months) {
	const books = [everyMonth, calendarMonths.get(key.slice(5))!];
	const common = [shared, writeBook(books)];
	const local: Book = { lines: [], rows: [] };
	const known = numbering(books);
	const rowNumbers = new Map(known.rows);
	const days: Month['days'] = {};
	for (const [date, hours] of Object.entries(month.days)) {
		days[date] = Object.fromEntries(Object.entries(hours).map(([hour, entry]) => [hour, {
			...entry!,
			rows: entry!.rows.map(index => {
				if (!rowNumbers.has(index)) {
					rowNumbers.set(index, rowNumbers.size);
					local.rows.push(index);
				}
				return rowNumbers.get(index)!;
			})
		}]));
	}
	const lineNumbers = new Map(known.lines);
	for (const index of local.rows) {
		for (const line of [...parts[index].la, ...parts[index].en]) {
			if (lineNumbers.has(line)) continue;
			lineNumbers.set(line, lineNumbers.size);
			local.lines.push(line);
		}
	}
	writeFileSync(join(output, `${key}.json`), JSON.stringify({
		common, days, rows: local.rows.map(index => numbered(parts[index], lineNumbers)), lines: local.lines.map(index => lines[index])
	}));
}
for (const file of readdirSync(output)) {
	if (/^common-[a-f0-9]{16}\.json$/.test(file) && !written.has(file.slice(0, -5))) unlinkSync(join(output, file));
}
