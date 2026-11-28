#!/usr/bin/env node
/**
 * Builds the bundled 1962 Roman Missal (static/missal) from the Divinum Officium engine:
 * every day's Mass propers and readings (Latin and English, Rubrics of 1960), parsed into plain
 * lines and deduplicated by content hash so the offline APK stays small.
 *
 *   git clone --depth 1 https://github.com/DivinumOfficium/divinum-officium.git
 *   DIVINUM_OFFICIUM=/path/to/divinum-officium npm run sync:missal --workspace=apps/oremus
 *
 * Writes:
 *   static/missal/index.json          what is here: years, languages, rubrics, source
 *   static/missal/<year>.json         each day ("MM-DD"): { la: "<id>", en: "<id>" }
 *   static/missal/m/<dir>/<id>.json   one deduplicated { title, masses } file (lowercase 2-char dir)
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCell } from './lib/do-parse.mjs';

const VERSION = 'Rubrics 1960 - 1960';
const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, '../static/missal');
const from = Number(process.env.FROM ?? 2026);
const to = Number(process.env.TO ?? 2028);
const jobs = Number(process.env.JOBS ?? Math.max(1, cpus().length - 1));
const engine = process.env.DIVINUM_OFFICIUM ? resolve(process.env.DIVINUM_OFFICIUM, 'web/cgi-bin/missa') : null;

if (!engine || !existsSync(join(engine, 'missa.pl'))) {
	throw new Error('Set DIVINUM_OFFICIUM to a checkout of DivinumOfficium/divinum-officium');
}

const MULTI_MASS = {
	'12-25': {
		la: ['Ad primam Missam in nocte', 'Ad secundam Missam in aurora', 'Ad tertiam Missam in die'],
		en: ['Midnight Mass', 'Mass at Dawn', 'Mass during the Day']
	},
	'11-02': {
		la: ['Prima Missa', 'Secunda Missa', 'Tertia Missa'],
		en: ['First Mass', 'Second Mass', 'Third Mass']
	}
};

/** Normalize Latin headings that Divinum Officium leaves untranslated in the English column. */
const EN_HEADINGS = {
	Introitus: 'Introit',
	Oratio: 'Collect',
	Lectio: 'Lesson',
	Epistola: 'Epistle',
	Graduale: 'Gradual',
	Tractus: 'Tract',
	Sequentia: 'Sequence',
	Evangelium: 'Gospel',
	Offertorium: 'Offertory',
	Secreta: 'Secret',
	Praefatio: 'Preface',
	Præfatio: 'Preface',
	Communio: 'Communion',
	Postcommunio: 'Postcommunion',
	'Super populum': 'Prayer over the People'
};

function datesOf(year) {
	const days = [];
	for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d.setUTCDate(d.getUTCDate() + 1)) {
		days.push(d.toISOString().slice(0, 10));
	}
	return days;
}

const idOf = (json) => createHash('sha256').update(json).digest('base64url').slice(0, 10).replace(/^[-_]/, 'x');

function runMissa(date, missanumber) {
	const [y, m, d] = date.split('-');
	const args = ['missa.pl', `date=${m}-${d}-${y}`, `version=${VERSION}`, 'lang2=English', 'command=praySanctaMissa', 'Propers=1', 'content=1'];
	if (missanumber) args.push(`missanumber=${missanumber}`);
	return new Promise((done, fail) => {
		execFile('perl', args, { cwd: engine, maxBuffer: 32 * 1024 * 1024 }, (err, stdout) => (err ? fail(err) : done(stdout)));
	});
}

function cleanTitle(html) {
	const m = /<P ALIGN="CENTER">([\s\S]*?)<\/P>/i.exec(html);
	if (!m) return '';
	return m[1]
		.replace(/<SPAN\b[\s\S]*$/i, '')
		.replace(/<[^>]+>/g, ' ')
		.replace(/&emsp;|&nbsp;/gi, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

function isOmittedRow(lines) {
	const body = lines.filter((l) => !(Array.isArray(l) && l[0] === 'h'));
	if (!body.length) return true;
	return body.every((l) => {
		const txt = typeof l === 'string' ? l : Array.isArray(l) && l[0] === 'r' ? l[1] : '';
		return /^omit\.?$/i.test(txt.trim());
	});
}

function toPart(lines, idx, lang) {
	let title = '';
	let rest = lines;
	if (Array.isArray(lines[0]) && lines[0][0] === 'h') {
		const rawTitle = lines[0][1].trim();
		title = lang === 'en' ? (EN_HEADINGS[rawTitle] ?? rawTitle) : rawTitle;
		rest = lines.slice(1);
	}
	return { key: `p${idx}`, title, lines: rest };
}

function parseMissaHtml(html) {
	const title = cleanTitle(html);
	const body = html.split(/<H2 ID='Missatop'>[^<]*<\/H2>/i)[1] ?? html;
	const table = body.split(/<\/TABLE>/i)[0] ?? '';
	const laParts = [];
	const enParts = [];
	let idx = 0;
	for (const tr of table.split(/<TR\b[^>]*>/i).slice(1)) {
		const cells = [...tr.matchAll(/<TD\b[^>]*>([\s\S]*?)(?=<TD\b|<\/TR>|$)/gi)].map((m) => parseCell(m[1].replace(/<\/TD>\s*$/i, '')));
		if (cells.length < 2) continue;
		const laLines = cells[0].segments.flatMap((s) => s.lines);
		const enLines = cells[1].segments.flatMap((s) => s.lines);
		if (!laLines.length && !enLines.length) continue;
		if (isOmittedRow(laLines) && isOmittedRow(enLines)) continue;
		idx++;
		if (laLines.length) laParts.push(toPart(laLines, idx, 'la'));
		if (enLines.length) enParts.push(toPart(enLines, idx, 'en'));
	}
	return { title, laParts, enParts };
}

async function inParallel(items, n, work) {
	const results = new Array(items.length);
	let next = 0;
	let done = 0;
	await Promise.all(
		Array.from({ length: n }, async () => {
			while (next < items.length) {
				const i = next++;
				results[i] = await work(items[i]);
				done++;
				if (done % 150 === 0 || done === items.length) {
					console.log(`[missal] ${done}/${items.length} days`);
				}
			}
		})
	);
	return results;
}

const dates = [];
for (let y = from; y <= to; y++) dates.push(...datesOf(y));
console.log(`[missal] generating ${dates.length} days (${from}..${to}) via Divinum Officium (${jobs} workers)`);

const days = await inParallel(dates, jobs, async (date) => {
	const mmdd = date.slice(5);
	const multi = MULTI_MASS[mmdd];
	if (multi) {
		const runs = await Promise.all([1, 2, 3].map((n) => runMissa(date, n).then(parseMissaHtml)));
		const title = runs[0].title;
		return {
			date,
			la: { title, masses: runs.map((r, i) => ({ name: multi.la[i], parts: r.laParts })) },
			en: { title, masses: runs.map((r, i) => ({ name: multi.en[i], parts: r.enParts })) }
		};
	}
	const parsed = parseMissaHtml(await runMissa(date));
	if (!parsed.laParts.length || !parsed.enParts.length) {
		throw new Error(`${date}: empty Mass (la=${parsed.laParts.length}, en=${parsed.enParts.length})`);
	}
	return {
		date,
		la: { title: parsed.title, masses: [{ name: 'Missa', parts: parsed.laParts }] },
		en: { title: parsed.title, masses: [{ name: 'Mass', parts: parsed.enParts }] }
	};
});

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'm'), { recursive: true });

const files = new Map();
let rawBytes = 0;
const years = {};

function store(payload) {
	const json = JSON.stringify(payload);
	const id = idOf(json);
	const had = files.get(id);
	if (had !== undefined && had !== json) throw new Error(`hash collision for ${id}`);
	if (had === undefined) {
		files.set(id, json);
		rawBytes += json.length;
		const dir = id.slice(0, 2).toLowerCase();
		mkdirSync(join(out, 'm', dir), { recursive: true });
		writeFileSync(join(out, 'm', dir, `${id}.json`), json);
	}
	return id;
}

for (const { date, la, en } of days) {
	const [y, m, d] = date.split('-');
	(years[y] ??= {})[`${m}-${d}`] = { la: store(la), en: store(en) };
}

for (const [y, table] of Object.entries(years)) {
	writeFileSync(join(out, `${y}.json`), JSON.stringify(table));
}
writeFileSync(
	join(out, 'index.json'),
	JSON.stringify({
		source: 'Divinum Officium (divinumofficium.com), github.com/DivinumOfficium/divinum-officium',
		rubrics: VERSION,
		languages: ['la', 'en'],
		years: Object.keys(years).map(Number)
	})
);

const mb = (n) => `${(n / 1024 / 1024).toFixed(2)} MB`;
console.log(`[missal] ${files.size} unique Mass files (${mb(rawBytes)} raw) across ${dates.length} days`);
