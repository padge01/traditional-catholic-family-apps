#!/usr/bin/env node
/**
 * Refresh Oremus's bundled Ordo from the public SSPX 1962 Ordo API (https://ordo.fsspx.org/api/v1).
 *
 *   node scripts/sync-ordo-api.mjs                 # calendars 2026–2028, wheels 2026–2027
 *   YEARS=2026-2029 WHEELS=2026-2028 node scripts/sync-ordo-api.mjs
 *
 * Writes, for each year, src/lib/core/data/ordo/calendar_<year>.json: the US proper calendar
 * (source=civitates-foederatae, so US feasts and Holy Days of Obligation), trimmed to the fields Oremus
 * reads, one day per line. ordo.ts picks up every calendar_<year>.json here by itself; any year without
 * one falls back to the computed 1962 calendar (calendar1962.ts).
 *
 * Also writes static/ordo/wheel-<year>.svg (the circular Liturgical Year Wheel) and
 * src/lib/core/data/ordo/manifest.json, which tells the Calendar which wheels are bundled.
 */
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const API = 'https://ordo.fsspx.org/api/v1';
const SOURCE = 'civitates-foederatae';
const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = join(app, 'src/lib/core/data/ordo');
const wheelDir = join(app, 'static/ordo');

function years(spec, fallback) {
	const m = /^(\d{4})(?:-(\d{4}))?$/.exec(spec ?? fallback);
	if (!m) throw new Error(`Bad year range: ${spec}`);
	const from = Number(m[1]);
	const to = Number(m[2] ?? m[1]);
	return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

// Plain headers: the API answers Node's fetch like curl.
const HEADERS = { 'user-agent': 'Oremus/1.0 (family prayer app)' };

async function get(path, accept) {
	const res = await fetch(`${API}${path}`, { headers: { ...HEADERS, accept }, signal: AbortSignal.timeout(60_000) });
	if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${path}`);
	return res;
}

/** Only what ordo.ts reads, so the bundle (which the offline app carries) stays small. */
function trimDay(d) {
	const cel = (c) => ({ name: c.name, rank: c.rank, color: c.color, kind: c.kind, ...(c.source && c.source !== 'ecclesia' ? { source: c.source } : {}) });
	const out = {
		date: d.date,
		weekday: d.weekday,
		season: d.season,
		marian: d.marian,
		celebration: cel(d.celebration),
		commemorations: (d.commemorations ?? []).map((c) => ({ name: c.name }))
	};
	const o = d.observances ?? {};
	const obs = Object.fromEntries(['fast', 'abstinence', 'ofPrecept', 'firstFriday', 'firstSaturday'].filter((k) => o[k]).map((k) => [k, true]));
	if (Object.keys(obs).length) out.observances = obs;
	return out;
}

async function syncCalendar(year) {
	const res = await get(`/calendar/${year}?lang=en&source=${SOURCE}`, 'application/json');
	const body = await res.json();
	const days = (body.days ?? []).map(trimDay);
	if (days.length < 365) throw new Error(`${year}: only ${days.length} days`);
	const head = JSON.stringify({ year, lang: body.lang, source: body.source, congregation: body.congregation, mode: body.mode });
	const text = `${head.slice(0, -1)},"days":[\n${days.map((d) => JSON.stringify(d)).join(',\n')}\n]}\n`;
	await writeFile(join(dataDir, `calendar_${year}.json`), text);
	const precept = days.filter((d) => d.observances?.ofPrecept).map((d) => d.date.slice(5));
	console.log(`calendar_${year}.json  ${days.length} days, ${(text.length / 1024).toFixed(0)} KB, of precept: ${precept.join(' ')}`);
}

async function syncWheel(year) {
	const res = await get(`/graph?year=${year}&lang=en`, 'image/svg+xml');
	const svg = await res.text();
	if (!/<svg[\s>]/.test(svg)) throw new Error(`wheel ${year}: not an SVG`);
	if (/<script|\son[a-z]+\s*=/i.test(svg)) throw new Error(`wheel ${year}: SVG carries script; not bundling it`);
	await writeFile(join(wheelDir, `wheel-${year}.svg`), svg);
	console.log(`wheel-${year}.svg  ${(svg.length / 1024).toFixed(0)} KB`);
}

const calendarYears = years(process.env.YEARS, '2026-2028');
const wheelYears = years(process.env.WHEELS, '2026-2027');
await mkdir(dataDir, { recursive: true });
await mkdir(wheelDir, { recursive: true });

for (const y of calendarYears) await syncCalendar(y);
for (const y of wheelYears) await syncWheel(y);

// Older partial snapshots (calendar_2027_1.json, one month) are replaced by whole years.
for (const f of await readdir(dataDir)) {
	if (/^calendar_\d{4}_\d+\.json$/.test(f)) {
		await rm(join(dataDir, f));
		console.log(`removed ${f}`);
	}
}

const bundledWheels = (await readdir(wheelDir))
	.map((f) => /^wheel-(\d{4})\.svg$/.exec(f)?.[1])
	.filter(Boolean)
	.map(Number)
	.sort();
await writeFile(join(dataDir, 'manifest.json'), `${JSON.stringify({ source: SOURCE, synced: new Date().toISOString().slice(0, 10), wheels: bundledWheels }, null, '\t')}\n`);
console.log(`manifest.json  wheels: ${bundledWheels.join(', ')}`);
