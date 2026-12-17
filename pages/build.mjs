/**
 * Assembles the suite's GitHub Pages site into build/pages, served at https://traditionathome.com/:
 *
 *   index.html, site.css      the suite's front page (pages/site)
 *   assets/                   the apps' fonts, paper grain and pictures that the suite's pages wear (SHARED)
 *   install/oremus/           how to install Oremus on a phone, Android TV or Roku
 *   privacy.html              the privacy policy
 *   404.html                  a plain "not found" page, which Pages sends with status 404 for any address it lacks
 *                             (every Oremus page is its own file; offline, Oremus's service worker shows its own notice)
 *   oremus/                   the Oremus website, built for this folder, with its TV and Roku editions beside it
 *
 * `--release`, as the Pages workflow builds, also requires the edition to be recorded. Nothing here uploads anything.
 */
import { execFileSync } from 'node:child_process';
import { hash } from 'node:crypto';
import { cpSync, existsSync, globSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { buildVisits } from '../apps/oremus/web/scripts/build-visits.mjs';

export const SITE = 'https://traditionathome.com';
export const BASE = '/';
const repository = resolve(import.meta.dirname, '..');
const output = join(repository, 'build/pages');
const report = join(repository, 'build/pages-report.json');
const oremus = join(repository, 'apps/oremus');
/** The suite's pages wear Oremus's fonts, paper and gilt: copied from the apps here, so they are never kept twice. */
const SHARED = {
	'assets/Jacquard24.ttf': 'apps/oremus/web/app/assets/Jacquard24.ttf',
	'assets/Jacquard24.txt': 'apps/oremus/web/public/licenses/Jacquard24.txt',
	'assets/AlagardLectern.ttf': 'apps/oremus/web/app/assets/AlagardLectern.ttf',
	'assets/Alagard.txt': 'apps/oremus/web/public/licenses/Alagard.txt',
	'assets/grain.png': 'apps/oremus/web/app/assets/grain.png',
	'assets/annunciation.jpg': 'apps/oremus/content/media/day/105.jpg',
	'assets/storybook.png': 'apps/storybook/web/public/icon-192.png'
};
/** GitHub Pages refuses a site over 1 GB; the site stays well under, to leave room for the next edition. */
const LIMIT = 1_000_000_000;
const TARGET = 850_000_000;

/** Runs a step, showing its output; `capture` returns it instead. */
const run = (command, args, env = {}, capture = false) => {
	console.log(`> ${command} ${args.join(' ')}`);
	return execFileSync(command, args, { cwd: repository, env: { ...process.env, ...env }, encoding: 'utf8', stdio: ['ignore', capture ? 'pipe' : 'inherit', 'inherit'] });
};

/** Bytes in a folder or file, without following links. */
export function sizeOf(path) {
	const stat = lstatSync(path);
	if (!stat.isDirectory()) return stat.size;
	return readdirSync(path).reduce((total, name) => total + sizeOf(join(path, name)), 0);
}

function buildOremus(endpoint) {
	run('pnpm', ['--filter', '@oremus/web', 'build'], { OREMUS_BASE_PATH: `${BASE}oremus/`, OREMUS_MEDIA: '/nonexistent', VITE_PLAUSIBLE_EVENT_URL: endpoint });
	const exported = run('pnpm', ['--filter', '@oremus/tv', 'export-content'], { OREMUS_INCLUDE_LOCAL_AUDIO: '', OREMUS_CONTENT_URL: '' }, true);
	const version = exported.match(/Verified export: .*\/([a-f0-9]{16})\s*$/m)?.[1];
	if (!version) throw new Error('The TV content export printed no version');
	const url = `${SITE}/oremus/${version}`;
	// The connected Roku build for this site: its snapshot is the Roku side of the edition, and the check reads its books.
	run('npm', ['--prefix', 'apps/oremus/roku/tools', 'run', 'build'], { OREMUS_CONTENT_URL: url });
	return version;
}

/** `release`: the build GitHub deploys, which must record its edition so that later releases keep serving it. */
export async function buildPages({ release = false } = {}) {
	// This URL is public in the browser bundle. Local builds use a reserved test domain.
	const endpoint = new URL(process.env.PLAUSIBLE_EVENT_URL || 'https://analytics.invalid/event');
	if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) {
		throw new Error('Expected a public HTTPS event URL without credentials, query or fragment');
	}
	const version = buildOremus(endpoint.href);
	const { assembleEditions } = await import('../apps/oremus/tv/scripts/hosting.mjs');
	const { snapshot } = await import('../apps/oremus/tv/scripts/prepare-update.mjs');
	const { PUBLISHED, readEditions } = await import('../apps/oremus/tv/scripts/published.mjs');
	rmSync(output, { recursive: true, force: true });
	mkdirSync(output, { recursive: true });
	cpSync(join(import.meta.dirname, 'site'), output, { recursive: true });
	const visits = await buildVisits(join(output, 'assets'), endpoint.href);
	// Returning visitors may have an older site.css cached when a new homepage arrives.
	const styleVersion = hash('sha256', readFileSync(join(output, 'site.css'))).slice(0, 12);
	for (const name of globSync('**/*.html', { cwd: output })) {
		const page = join(output, name);
		writeFileSync(page, readFileSync(page, 'utf8')
			.replace('href="/site.css"', `href="/site.css?v=${styleVersion}"`)
			.replace('src="/assets/visits.js"', `src="/assets/${visits}"`));
	}
	mkdirSync(join(output, 'assets'), { recursive: true });
	for (const [to, from] of Object.entries(SHARED)) cpSync(join(repository, from), join(output, to));
	writeFileSync(join(output, '.nojekyll'), '');
	cpSync(join(oremus, 'web/build/client'), join(output, 'oremus'), { recursive: true });
	const editions = assembleEditions(join(output, 'oremus'), snapshot(join(oremus, 'tv/dist'), version));
	if (release && !readEditions(PUBLISHED).has(version)) {
		throw new Error(`Edition ${version} is not recorded. On the release commit run \`pnpm --filter @oremus/tv prepare-update ${version} ${version} 1\` ` +
			'(or the updates from each older edition) and commit apps/oremus/tv/published.');
	}

	const parts = Object.fromEntries(readdirSync(output).sort().map(name => [name, sizeOf(join(output, name))]));
	parts['oremus/media/sounds'] = sizeOf(join(output, 'oremus/media/sounds'));
	parts['oremus/(TV and Roku editions)'] = editions.editions.reduce((total, edition) => total + sizeOf(join(output, 'oremus', edition)), 0) +
		(existsSync(join(output, 'oremus/updates')) ? sizeOf(join(output, 'oremus/updates')) : 0);
	const total = sizeOf(output);
	const result = { version, url: `${SITE}/oremus/${version}`, editions, total, parts };
	writeFileSync(report, JSON.stringify(result, null, '\t'));
	const mib = bytes => `${(bytes / 1024 ** 2).toFixed(1).padStart(8)} MiB`;
	for (const [name, bytes] of Object.entries(parts)) console.log(`${mib(bytes)}  ${name}`);
	console.log(`${mib(total)}  total (${total.toLocaleString('en')} bytes) in ${output}`);
	console.log(`Oremus edition ${version}: ${editions.editions.length} edition(s), ${editions.updates} update file(s), ${editions.kept.books} older book(s) kept.`);
	if (total > LIMIT) throw new Error('The site is over GitHub Pages\'s 1 GB limit.');
	if (total > TARGET) console.warn('Warning: the site is over 850 MB; retire an old edition before the next release.');
	return result;
}

if (import.meta.main) {
	const { values } = parseArgs({ options: { release: { type: 'boolean' } } });
	await buildPages({ release: values.release });
}
