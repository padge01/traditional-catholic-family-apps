/**
 * Every day's Mass from the Divinum Officium engine (missa.pl, rubrics of 1960), kept to the 1962 books as the family's
 * chapel says Mass. The engine is a checkout in .cache/divinum-officium (cloned on first use); each year's Masses are
 * cached in .cache/missal/ against the engine's commit, so a rebuild runs it again only when the engine changes.
 */
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { parseMass, type Part } from './divinum.ts';
import type { Line, Mass } from './schema.ts';

const VERSION = 'Rubrics 1960 - 1960';
const REPO = 'https://github.com/DivinumOfficium/divinum-officium.git';

function engine(cache: string) {
	const repo = join(cache, 'divinum-officium');
	if (!existsSync(repo)) execFileSync('git', ['clone', '--depth', '1', REPO, repo], { stdio: 'inherit' });
	return { dir: join(repo, 'web/cgi-bin/missa'), commit: execFileSync('git', ['-C', repo, 'rev-parse', 'HEAD']).toString().trim() };
}

const run = promisify(execFile);

/** One Mass from the engine, and the names of all the day's Masses when it has more than one (Holy Thursday, Christmas, All Souls). */
async function missa(dir: string, date: string, number = 1) {
	const [y, m, d] = date.split('-');
	const args = ['missa.pl', `date=${m}-${d}-${y}`, `version=${VERSION}`, 'lang2=English', 'command=praySanctaMissa', 'Propers=1', `missanumber=${number}`];
	const { stdout } = await run('perl', args, { cwd: dir, maxBuffer: 32 * 1024 * 1024 });
	const mass = parseMass(stdout);
	if (!mass.parts.length) throw new Error(`Divinum Officium gave no Mass for ${date}`);
	const choices = [...stdout.matchAll(/name='missanumber' value='\d+'>([^<]*)/g)].map((c) => c[1].trim()).map((c) => (/^\d+$/.test(c) ? `Missa ${c}` : c));
	return { ...mass, choices };
}

async function day(dir: string, date: string): Promise<Mass> {
	const first = await missa(dir, date);
	if (first.choices.length < 2) return { title: first.title, masses: [{ name: 'Missa', parts: first.parts }] };
	const rest = await Promise.all(first.choices.slice(1).map((_, i) => missa(dir, date, i + 2)));
	return { title: first.title, masses: [first, ...rest].map((r, i) => ({ name: first.choices[i], parts: r.parts })) };
}

async function inParallel<T, R>(items: T[], work: (item: T) => Promise<R>) {
	const out: R[] = new Array(items.length);
	let next = 0;
	await Promise.all(
		Array.from({ length: Math.max(1, availableParallelism() - 1) }, async () => {
			while (next < items.length) {
				const i = next++;
				out[i] = await work(items[i]);
			}
		})
	);
	return out;
}

// The 1962 books. Divinum Officium's 1960 rubrics also give the prefaces added in 2020, which the SSPX missal replaces
// with the Common preface (on a Sunday, the Holy Trinity's), and print the Canon's ordinary Communicantes as a proper.
const LATER_PREFACES = new Set(['de Adventu', 'de S. Ioannis Baptistæ', 'in Dedicatione Ecclesiae', 'de Sanctissimo Sacramento']);
const ORDINARY_COMMUNICANTES = /^Communicántes, et memóriam venerántes, in primis/;
const label = (lines: Line[]) => (Array.isArray(lines[0]) && lines[0][0] === 'r' ? lines[0][1] : '');
const firstText = (lines: Line[]) => (typeof lines[0] === 'string' ? lines[0] : Array.isArray(lines[0]) ? lines[0][1] : '');

function to1962(days: Mass[]) {
	const all = days.flatMap((d) => d.masses.flatMap((m) => m.parts)).filter((p) => p.title === 'Preface');
	const find = (name: string) => {
		const found = all.find((p) => label(p.la) === name);
		if (!found) throw new Error(`no ${name} preface to stand in for the 2020 ones`);
		return found;
	};
	const common = find('Communis');
	const trinity = find('de sanctissima Trinitate');
	for (const d of days) {
		const sunday = /^Dominica\b/.test(d.title);
		for (const m of d.masses) {
			m.parts = m.parts
				.filter((p) => !(p.title === '' && ORDINARY_COMMUNICANTES.test(firstText(p.la))))
				.map((p): Part => (p.title === 'Preface' && LATER_PREFACES.has(label(p.la)) ? { ...(sunday ? trinity : common) } : p));
		}
	}
}

/** Builds each year's Masses into `out` (one file per distinct Mass) and returns each date's Mass with its file's id. */
export async function missal(dates: string[], cache: string, out: string): Promise<Map<string, { id: string; mass: Mass }>> {
	const { dir, commit } = engine(cache);
	const years = Map.groupBy(dates, (d) => d.slice(0, 4));
	const byDate = new Map<string, Mass>();
	for (const [year, days] of years) {
		const file = join(cache, 'missal', `${year}.json`);
		const cached = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : undefined;
		let masses: Mass[] = cached?.commit === commit ? cached.masses : undefined;
		if (!masses) {
			masses = await inParallel(days, (d) => day(dir, d));
			mkdirSync(join(cache, 'missal'), { recursive: true });
			writeFileSync(file, JSON.stringify({ commit, masses }));
		}
		days.forEach((d, i) => byDate.set(d, masses[i]));
	}
	to1962([...byDate.values()]);

	rmSync(out, { recursive: true, force: true });
	mkdirSync(out, { recursive: true });
	const ids = new Map<string, { id: string; mass: Mass }>();
	for (const [date, mass] of byDate) {
		const json = JSON.stringify(mass);
		const id = createHash('sha256').update(json).digest('base64url').slice(0, 12);
		writeFileSync(join(out, `${id}.json`), json);
		ids.set(date, { id, mass });
	}
	return ids;
}
