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

const texts = new Map<string, number>();
const lines: Line[] = [];
const uses: number[] = [];
function intern(line: Line) {
	const key = JSON.stringify(line);
	let index = texts.get(key);
	if (index === undefined) {
		index = lines.length;
		texts.set(key, index);
		lines.push(v.parse(Line, line));
		uses.push(0);
	}
	uses[index]++;
	return index;
}

type Row = { title: string; la: number[]; en: number[] };
type Entry = { title: string; rank: string; rows: number[] };
type Month = { days: Record<string, Partial<Record<HourId, Entry>>>; rows: Row[] };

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

function parseDay(date: string, html: string, month: Month, indices: Map<string, number>) {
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
			const part = { title, la: la.map(intern), en: en.map(intern) };
			const key = JSON.stringify(part);
			if (!indices.has(key)) indices.set(key, month.rows.push(part) - 1);
			rows.push(indices.get(key)!);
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
		const month: Month = { rows: [], days: {} };
		const indices = new Map<string, number>();
		const pages = await inParallel(days!, day => page(day.date), 5);
		pages.forEach((html, index) => parseDay(days![index].date, html, month, indices));
		months.set(key, month);
	}
	console.log(year.year, year.days.length, 'days of the Office');
}

const shared = new Map<number, number>();
const common: Line[] = [];
for (const [index, count] of uses.entries()) {
	if (count >= 75) shared.set(index, common.push(lines[index]) - 1);
}
const encoded = JSON.stringify(common);
const name = `common-${createHash('sha256').update(encoded).digest('hex').slice(0, 16)}`;
mkdirSync(output, { recursive: true });
writeFileSync(join(output, `${name}.json`), encoded);
for (const [key, month] of months) {
	const indices = new Map<number, number>();
	const local: Line[] = [];
	function remap(index: number) {
		const global = shared.get(index);
		if (global !== undefined) return global;
		if (!indices.has(index)) indices.set(index, common.length + local.push(lines[index]) - 1);
		return indices.get(index)!;
	}
	for (const row of month.rows) {
		row.la = row.la.map(remap);
		row.en = row.en.map(remap);
	}
	writeFileSync(join(output, `${key}.json`), JSON.stringify({ common: name, ...month, lines: local }));
}
for (const file of readdirSync(output)) {
	if (/^common-[a-f0-9]{16}\.json$/.test(file) && file !== `${name}.json`) unlinkSync(join(output, file));
}
