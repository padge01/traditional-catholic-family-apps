/**
 * Builds the bundled 1962 Roman Breviary (static/breviary) from the Divinum Officium engine:
 * every day's eight hours, Latin beside English, under the rubrics of 1960.
 *
 *   git clone --depth 1 https://github.com/DivinumOfficium/divinum-officium.git
 *   DIVINUM_OFFICIUM=/path/to/divinum-officium npm run sync:breviary --workspace=apps/oremus
 *
 * The engine itself (Perl, MIT licence) decides each day's office; this script only runs it for
 * each date, reads its printed page into plain lines (scripts/lib/do-parse.mjs) and stores them:
 *
 *   static/breviary/index.json     what is here: the years, the hours, where the texts come from
 *   static/breviary/<year>.json    each day: its title, rank and the eight hours' file names (e: the
 *                                  office of first Vespers, when the evening is tomorrow's)
 *   static/breviary/common.json    texts said on many days (the psalms, the ordinary), once
 *   static/breviary/h/<id>.json    one hour, named by its contents (the same hour is one file)
 *
 * Options (environment): FROM / TO (years, default 2026 to 2028), RAW_DIR (keep or reuse the
 * engine's pages there), JOBS (engine runs at once), COMMON_DAYS (days a text is said on before it
 * counts as common, default 6).
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOURS, parseOffice } from './lib/do-parse.mjs';

const VERSION = 'Rubrics 1960 - 1960';
const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, '../static/breviary');
const from = Number(process.env.FROM ?? 2026);
const to = Number(process.env.TO ?? 2028);
const jobs = Number(process.env.JOBS ?? Math.max(1, cpus().length - 1));
const commonDays = Number(process.env.COMMON_DAYS ?? 6);
const rawDir = process.env.RAW_DIR ? resolve(process.env.RAW_DIR) : null;
const engine = process.env.DIVINUM_OFFICIUM ? resolve(process.env.DIVINUM_OFFICIUM, 'web/cgi-bin/horas') : null;

function datesOf(year) {
	const days = [];
	for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d.setUTCDate(d.getUTCDate() + 1)) days.push(d.toISOString().slice(0, 10));
	return days;
}

/** The engine's page for a day (all eight hours), from RAW_DIR when it is already there. */
async function page(date) {
	const [y, m, d] = date.split('-');
	const file = rawDir && join(rawDir, `${m}-${d}-${y}.html`);
	if (file && existsSync(file)) return readFileSync(file, 'utf8');
	if (!engine || !existsSync(join(engine, 'officium.pl'))) throw new Error('Set DIVINUM_OFFICIUM to a checkout of DivinumOfficium/divinum-officium');
	const html = await new Promise((done, fail) =>
		execFile(
			'perl',
			['officium.pl', `date=${m}-${d}-${y}`, 'command=prayOmnes', `version=${VERSION}`, 'lang2=English', 'content=1'],
			{ cwd: engine, maxBuffer: 64 * 1024 * 1024 },
			(err, stdout) => (err ? fail(err) : done(stdout))
		)
	);
	if (file) {
		mkdirSync(rawDir, { recursive: true });
		writeFileSync(file, html);
	}
	return html;
}

async function inParallel(items, n, work) {
	const results = new Array(items.length);
	let next = 0;
	await Promise.all(
		Array.from({ length: n }, async () => {
			while (next < items.length) {
				const i = next++;
				results[i] = await work(items[i]);
			}
		})
	);
	return results;
}

const idOf = (value, length = 10) => createHash('sha256').update(JSON.stringify(value)).digest('base64url').slice(0, length).replace(/^[-_]/, 'x');

const dates = [];
for (let y = from; y <= to; y++) dates.push(...datesOf(y));
console.log(`[breviary] ${dates.length} days, ${from} to ${to}`);

const days = await inParallel(dates, jobs, async (date) => {
	const office = parseOffice(await page(date));
	const missing = HOURS.filter(([, key]) => !office.hours[key]?.length).map(([, key]) => key);
	if (missing.length) throw new Error(`${date}: no ${missing.join(', ')} from the engine`);
	return { date, ...office };
});

// Which texts are said on many days: those are kept once, in common.json.
const seen = new Map();
for (const day of days) {
	for (const rows of Object.values(day.hours)) {
		for (const row of rows) {
			for (const cell of row) {
				for (const seg of cell) {
					seg.json = JSON.stringify(seg.lines);
					let s = seen.get(seg.json);
					if (!s) seen.set(seg.json, (s = { days: new Set(), lines: seg.lines }));
					s.days.add(day.date);
				}
			}
		}
	}
}
const common = {};
const commonId = new Map();
for (const [json, s] of seen) {
	if (s.days.size < commonDays || json.length < 160) continue;
	const id = idOf(s.lines, 6);
	if (common[id]) throw new Error(`two texts share the name ${id}`);
	common[id] = s.lines;
	commonId.set(json, id);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'h'), { recursive: true });
const write = (file, value) => writeFileSync(join(out, file), JSON.stringify(value));

/** A cell for the page: a list of line-lists, or the name of a common text in their place. */
function pack(cell) {
	const parts = [];
	for (const seg of cell) {
		const id = commonId.get(seg.json);
		if (id) parts.push(id);
		else if (Array.isArray(parts.at(-1))) parts.at(-1).push(...seg.lines);
		else parts.push([...seg.lines]);
	}
	return parts;
}

const hourFiles = new Map();
let hourBytes = 0;
const years = {};
for (const day of days) {
	const ids = HOURS.map(([, key]) => {
		const rows = day.hours[key].map(([la, en]) => [pack(la), pack(en)]);
		const id = idOf(rows);
		const json = JSON.stringify(rows);
		const had = hourFiles.get(id);
		if (had !== undefined && had !== json) throw new Error(`two hours share the name ${id}`);
		if (had === undefined) {
			hourFiles.set(id, json);
			hourBytes += json.length;
			const dir = id.slice(0, 2).toLowerCase();
			mkdirSync(join(out, 'h', dir), { recursive: true });
			writeFileSync(join(out, 'h', dir, `${id}.json`), json);
		}
		return id;
	});
	const [y, m, d] = day.date.split('-');
	const head = (o) => ({ t: o.title, r: o.rank, ...(o.notes.length ? { n: o.notes } : {}) });
	(years[y] ??= {})[`${m}-${d}`] = { ...head(day), ...(day.evening ? { e: head(day.evening) } : {}), h: ids };
}
for (const [y, table] of Object.entries(years)) write(`${y}.json`, table);
write('common.json', common);
write('index.json', {
	source: 'Divinum Officium (divinumofficium.com), github.com/DivinumOfficium/divinum-officium',
	rubrics: VERSION,
	languages: ['la', 'en'],
	years: Object.keys(years).map(Number),
	hours: HOURS.map(([, key]) => key)
});

const mb = (n) => `${(n / 1024 / 1024).toFixed(1)} MB`;
console.log(`[breviary] ${hourFiles.size} hours (${mb(hourBytes)}), ${Object.keys(common).length} common texts (${mb(JSON.stringify(common).length)})`);
