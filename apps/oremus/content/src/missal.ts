/**
 * Every day's Mass from the Divinum Officium engine (missa.pl, rubrics of 1960), kept to the 1962 books as the family's
 * chapel says Mass. The engine is a checkout in .cache/divinum-officium (cloned on first use); each year's Masses are
 * cached in .cache/missal/ against the engine's commit, so a rebuild runs it again only when the engine changes.
 */
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { parseMass, type Part } from './divinum.ts';
import { LOCAL_DATES, RUBRICS_1960 as VERSION, RUBRICS_USA as USA_VERSION, answersFor, localMass, type MassRecord, type Print } from './local-masses.ts';
import type { Line, Mass } from './schema.ts';

export const martyrsDates = new Set([2028, 2029, 2030, 2033, 2034, 2035, 2039, 2040].map((year) => `${year}-09-26`));
export const martyrsTitle = 'Ss. Isaaci Jogues, Joannis de Brébeuf et Sociorum Martyrum';
const REPO = 'https://github.com/DivinumOfficium/divinum-officium.git';
const REVISION = '67bb4f9916ac7b1200d7205783280dfda0f315b9';

export function engine(cache: string) {
	const repo = join(cache, 'divinum-officium');
	if (!existsSync(repo)) {
		mkdirSync(cache, { recursive: true });
		const checkout = mkdtempSync(join(cache, 'divinum-officium-'));
		try {
			const git = (...args: string[]) => execFileSync('git', args, { cwd: checkout, stdio: 'inherit' });
			git('init', '--quiet');
			git('remote', 'add', 'origin', REPO);
			git('fetch', '--depth', '1', 'origin', REVISION);
			git('checkout', '--detach', REVISION);
			renameSync(checkout, repo);
		} finally {
			rmSync(checkout, { recursive: true, force: true });
		}
	}
	const commit = execFileSync('git', ['-C', repo, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
	if (commit !== REVISION || execFileSync('git', ['-C', repo, 'status', '--porcelain']).length) {
		throw new Error(`Divinum Officium needs a clean checkout at ${REVISION}. Move ${repo} aside and rerun the build.`);
	}
	return { dir: join(repo, 'web/cgi-bin/missa'), commit };
}

const run = promisify(execFile);

/** One Mass from the engine, and the names of all the day's Masses when it has more than one (Holy Thursday, Christmas, All Souls). */
export async function printMass(dir: string, date: string, number: number, mode: 'propers' | 'full', version = VERSION) {
	const [y, m, d] = date.split('-');
	const args = ['missa.pl', `date=${m}-${d}-${y}`, `version=${version}`, 'lang2=English', 'command=praySanctaMissa', mode === 'full' ? 'rubrics=1' : 'Propers=1', `missanumber=${number}`];
	const { stdout } = await run('perl', args, { cwd: dir, maxBuffer: 32 * 1024 * 1024 });
	const choices = [...stdout.matchAll(/name='missanumber' value='\d+'>([^<]*)/g)].map((c) => c[1].trim()).map((c) => (/^\d+$/.test(c) ? `Missa ${c}` : c));
	return { stdout, choices };
}

async function missa(dir: string, date: string, number = 1) {
	const { stdout, choices } = await printMass(dir, date, number, 'propers');
	const mass = parseMass(stdout);
	if (!mass.parts.length) throw new Error(`Divinum Officium gave no Mass for ${date}`);
	return { ...mass, choices };
}

/** A printing's file name: its date and its rubrics, the usual ones unnamed. */
export const printingName = (date: string, version: string) =>
	`${date}${version === VERSION ? '' : version === USA_VERSION ? '-usa' : `-${version.replace(/\W+/g, '-').toLowerCase()}`}`;

/**
 * Prints a date's one Mass (propers) under any of the engine's rubrics, for the Masses put together in local-masses.ts.
 * Each printing is kept in .cache/missal/printed against the engine's commit.
 */
export function printer({ dir, commit }: { dir: string; commit: string }, cache: string): Print {
	const kept = join(cache, 'missal', 'printed', commit);
	const made = new Map<string, ReturnType<Print>>();
	const print: Print = async ({ date, version }) => {
		const file = join(kept, `${printingName(date, version)}.json`);
		if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
		const { stdout, choices } = await printMass(dir, date, 1, 'propers', version);
		const { title, parts } = parseMass(stdout);
		if (!parts.length || choices.length > 1) throw new Error(`Divinum Officium gave not one Mass for ${date} (${version})`);
		mkdirSync(kept, { recursive: true });
		writeFileSync(file, JSON.stringify({ title, parts }));
		return { title, parts };
	};
	return (run) => {
		const name = printingName(run.date, run.version);
		if (!made.has(name)) made.set(name, print(run));
		return made.get(name)!;
	};
}

export async function printCommunion(dir: string) {
	const args = ['-s', 'mpopup.pl', '-rubrics=1', 'popup=Communio', 'lang1=Latin', 'lang2=English', `version=${VERSION}`];
	return (await run('perl', args, { cwd: dir })).stdout;
}

async function day(dir: string, date: string): Promise<Mass> {
	const first = await missa(dir, date);
	if (first.choices.length < 2) return { title: first.title, masses: [{ name: 'Missa', parts: first.parts }] };
	const rest = await Promise.all(first.choices.slice(1).map((_, i) => missa(dir, date, i + 2)));
	return { title: first.title, masses: [first, ...rest].map((r, i) => ({ name: first.choices[i], parts: r.parts })) };
}

export async function inParallel<T, R>(items: T[], work: (item: T) => Promise<R>, limit = availableParallelism() - 1) {
	const out: R[] = new Array(items.length);
	let next = 0;
	await Promise.all(
		Array.from({ length: Math.max(1, limit) }, async () => {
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
const firstText = (lines: Line[]) => (typeof lines[0] === 'string' ? lines[0] : Array.isArray(lines[0]) ? lines[0][1] : '');

export function to1962(days: Mass[], mode: 'propers' | 'full' = 'propers') {
	const prefaceName = (part: Part) => {
		const name = mode === 'full' ? part.la.findLast((line) => Array.isArray(line) && line[0] === 'r') : part.la[0];
		return Array.isArray(name) && name[0] === 'r' ? name[1] : '';
	};
	const all = days.flatMap((d) => d.masses.flatMap((m) => m.parts)).filter((p) => p.title === 'Preface');
	const find = (name: string) => {
		const found = all.find((p) => prefaceName(p) === name);
		if (!found) throw new Error(`no ${name} preface to stand in for the 2020 ones`);
		return found;
	};
	const common = find('Communis');
	const trinity = find('de sanctissima Trinitate');
	for (const d of days) {
		const sunday = /^Dominica\b/.test(d.title);
		for (const m of d.masses) {
			m.parts = m.parts
				.filter((p) => mode === 'full' || !(p.title === '' && ORDINARY_COMMUNICANTES.test(firstText(p.la))))
				.map((p): Part => (p.title === 'Preface' && LATER_PREFACES.has(prefaceName(p)) ? { ...(sunday ? trinity : common) } : p));
		}
	}
}

/**
 * Builds each year's Masses into `out` (one file per distinct Mass) and returns each date's Mass with its file's id, and
 * for a Mass put together in local-masses.ts the record of how.
 */
export async function missal(dates: string[], cache: string, out: string): Promise<Map<string, { id: string; mass: Mass; record?: MassRecord }>> {
	const checkout = engine(cache);
	const { dir, commit } = checkout;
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
	for (const date of martyrsDates) {
		if (!byDate.has(date)) continue;
		const { stdout, choices } = await printMass(dir, date, 1, 'propers', USA_VERSION);
		const { title, parts } = parseMass(stdout);
		if (title !== martyrsTitle || choices.length > 1) throw new Error(`Review US martyrs' Mass for ${date}`);
		byDate.set(date, { title, masses: [{ name: 'Missa', parts }] });
	}
	const records = new Map<string, MassRecord>();
	const print = printer(checkout, cache);
	await inParallel([...LOCAL_DATES.keys()].filter((date) => byDate.has(date)), async (date) => {
		const { title, parts, record } = await localMass(date, print, answersFor(date));
		byDate.set(date, { title, masses: [{ name: 'Missa', parts }] });
		records.set(date, record);
	});
	to1962([...byDate.values()]);

	rmSync(out, { recursive: true, force: true });
	mkdirSync(out, { recursive: true });
	const ids = new Map<string, { id: string; mass: Mass; record?: MassRecord }>();
	for (const [date, mass] of byDate) {
		const json = JSON.stringify(mass);
		const id = createHash('sha256').update(json).digest('base64url').slice(0, 12);
		writeFileSync(join(out, `${id}.json`), json);
		ids.set(date, { id, mass, ...(records.has(date) ? { record: records.get(date) } : {}) });
	}
	return ids;
}
