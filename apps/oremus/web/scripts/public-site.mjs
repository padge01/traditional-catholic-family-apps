import { initialFiles } from '@oremus/content/initials';
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { checkBooks } from '@oremus/content/check-books';
import { checkChant, isPublicSound } from '@oremus/content/check-chant';
import { PUBLIC_CHANT } from '@oremus/content/chant';
import { basePath } from '../base-path.ts';

const web = resolve(import.meta.dirname, '..');
const expo = process.argv[2] === 'stage-expo';
const expoSite = join(web, '../tv/dist/web');
const stage = join(web, expo ? '../tv/dist/web-assets' : '.release-public');
const client = join(web, 'build/client');
const SECTIONS = ['rosary', 'mass', 'office', 'prayers', 'calendar', 'about', 'jesse-tree'];
const icons = ['apple-touch-icon.png', 'favicon.ico', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

function assertPublic(root, built) {
	if (!lstatSync(root).isDirectory()) throw new Error('Expected a real public directory');
	for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
		const path = relative(root, join(entry.parentPath, entry.name)).replaceAll('\\', '/');
		if (entry.isDirectory() && path !== 'audio') continue;
		if (!entry.isFile()) throw new Error(`Unexpected public entry: ${path}`);
		if (icons.includes(path) || path === 'chant.json' || isPublicSound(path)) continue;
		if (/^media\/((day|jesse-tree|prayers|rosary)\/)?[\w-]+\.jpg$/.test(path)) continue;
		if (initialFiles.has(path) || /^(content\/(pictures|stories|calendar\/\d{4}|(missal|office|full-mass)\/[\w-]+)\.json|licenses\/(Alagard|Divinum-Officium|Jacquard24|Oremus)\.txt)$/.test(path)) continue;
		if (built && /^(assets\/[\w.-]+\.(js|css|png|ttf)|sw\.js|workbox-[\w-]+\.js|manifest\.webmanifest|__spa-fallback\.html|((rosary|mass|office|prayers|calendar|about|jesse-tree)\/)?index\.html)$/.test(path)) continue;
		if (built === 'expo' && (/^(_expo\/static\/(js\/web\/\+?[\w-]+\.js|css\/[\w-]+\.css)|assets\/(?:[\w@+-][\w.@+-]*\/)*[\w@+-][\w.@+-]*\.(png|ttf)|\+not-found\.html|rosary-audio\.json|licenses\/Literata\.txt)$/.test(path))) continue;
		throw new Error(`Unexpected public file: ${path}`);
	}
	checkChant(root);
	for (const name of ['Alagard', 'Divinum-Officium', 'Jacquard24', 'Oremus']) readFileSync(join(root, `licenses/${name}.txt`));
	for (let year = 2026; year <= 2040; year++) readFileSync(join(root, `content/calendar/${year}.json`));
	checkBooks(root);
}

/**
 * React Router writes a sub-path site's pages under their whole address (build/client/<base>/...) and, finding no page
 * at the folder's root, names the fallback index.html. The folder is served at the base, so the pages move to its root
 * and the fallback takes back its own name, as in a site built for `/`.
 */
function placePages() {
	const base = basePath();
	if (base === '/') return;
	const pages = join(client, base);
	if (!existsSync(join(pages, 'index.html')) || existsSync(join(client, '__spa-fallback.html'))) throw new Error(`Expected the pages in ${pages}`);
	renameSync(join(client, 'index.html'), join(client, '__spa-fallback.html'));
	cpSync(pages, client, { recursive: true });
	rmSync(join(client, base.split('/')[1]), { recursive: true });
}

/**
 * Expo leaves the packages' fonts and icons under pnpm's own hidden folder. Plain hosts, the Pages upload and the
 * worker all pass over hidden folders, so they move to assets/packages and every address follows.
 */
function flattenPackages() {
	const hidden = /___node_modules\/\.pnpm\/[^/"']+\/node_modules\//g;
	rmSync(join(expoSite, '_expo/.routes.json'), { force: true });
	for (const entry of readdirSync(expoSite, { recursive: true, withFileTypes: true })) {
		if (!entry.isFile()) continue;
		const from = join(entry.parentPath, entry.name);
		if (/\.(?:js|css|html)$/.test(entry.name)) {
			const text = readFileSync(from, 'utf8');
			const plain = text.replace(hidden, 'packages/');
			if (plain !== text) writeFileSync(from, plain);
		}
		const path = relative(expoSite, from).replaceAll('\\', '/');
		const to = path.replace(hidden, 'packages/');
		if (to === path) continue;
		mkdirSync(dirname(join(expoSite, to)), { recursive: true });
		renameSync(from, join(expoSite, to));
	}
	rmSync(join(expoSite, 'assets/___node_modules'), { recursive: true, force: true });
}

/**
 * The Expo web export becomes the website: the app's manifest for a phone's home screen, and a worker that keeps the
 * app, the calendar and the prayer book, and the days and pictures already opened, for prayer without the network.
 * The recordings are never cached or touched by the worker: the browser streams them itself, with the range requests
 * a long recording needs.
 */
async function finishExpo() {
	const { generateSW } = await import('workbox-build');
	const base = basePath();
	const at = base.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
	const PAPER = JSON.parse(readFileSync(join(web, '../tv/src/paper.json'), 'utf8'));
	rmSync(join(expoSite, '_sitemap.html'), { force: true });
	// Each section is a folder with its own page, so its address opens with or without the final slash on any plain host.
	for (const section of SECTIONS) {
		mkdirSync(join(expoSite, section), { recursive: true });
		renameSync(join(expoSite, `${section}.html`), join(expoSite, section, 'index.html'));
	}
	flattenPackages();
	// Optional: without an event address, nothing is counted.
	if (process.env.PLAUSIBLE_EVENT_URL) {
		const { buildVisits } = await import('./build-visits.mjs');
		const visits = await buildVisits(join(expoSite, 'assets'), process.env.PLAUSIBLE_EVENT_URL);
		for (const name of ['index.html', ...SECTIONS.map(section => `${section}/index.html`)]) {
			const page = join(expoSite, name);
			writeFileSync(page, readFileSync(page, 'utf8').replace('</body>', `<script type="module" src="${base}assets/${visits}"></script></body>`));
		}
	}
	writeFileSync(join(expoSite, 'manifest.webmanifest'), JSON.stringify({
		name: 'Oremus',
		short_name: 'Oremus',
		description: 'Traditional Catholic family prayer for each day of the 1962 calendar.',
		start_url: base,
		scope: base,
		display: 'standalone',
		orientation: 'any',
		theme_color: PAPER.day,
		background_color: PAPER.day,
		icons: [
			{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
			{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
			{ src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
		]
	}, null, '\t'));
	const { count, size, warnings } = await generateSW({
		swDest: join(expoSite, 'sw.js'),
		globDirectory: expoSite,
		globPatterns: ['**/*.{js,css,html,ttf,woff2,png,svg,ico,webmanifest}', 'content/calendar/*.json', 'content/*.json', 'licenses/*.txt'],
		// The router's own development pictures, and the worker itself.
		globIgnores: ['media/**', 'audio/**', 'assets/packages/expo-router/**', 'sw.js', 'workbox-*.js'],
		modifyURLPrefix: { '': base },
		// A section's address without its final slash opens offline too.
		manifestTransforms: [entries => ({
			manifest: entries.flatMap(entry => entry.url.endsWith('/index.html') && entry.url !== `${base}index.html`
				? [entry, { ...entry, url: entry.url.slice(0, -'/index.html'.length) }] : [entry]),
			warnings: []
		})],
		maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
		sourcemap: false,
		clientsClaim: true,
		skipWaiting: false,
		// Every page reads its day from the address (?date=…), so one saved page serves them all.
		ignoreURLParametersMatching: [/.*/],
		directoryIndex: 'index.html',
		navigateFallback: `${base}+not-found.html`,
		navigateFallbackDenylist: [new RegExp(`^${at}(?:media|content|audio|assets|_expo|initials|licenses)/`), /\.[\w-]+$/],
		// Workbox copies these patterns into the worker, so they are expressions rather than functions that would close
		// over the base. It tests them against the whole address, and unanchored they match only this site's own.
		runtimeCaching: [
			{
				urlPattern: new RegExp(`${at}content/(?:office|full-mass)/`),
				handler: 'NetworkFirst',
				options: { cacheName: 'oremus-books', networkTimeoutSeconds: 4, cacheableResponse: { statuses: [200] } }
			},
			{
				urlPattern: new RegExp(`${at}content/missal/`),
				handler: 'NetworkFirst',
				options: { cacheName: 'oremus-missal', networkTimeoutSeconds: 4, cacheableResponse: { statuses: [200] } }
			},
			{
				urlPattern: new RegExp(`${at}(?:chant|rosary-audio)\\.json$`),
				handler: 'NetworkFirst',
				options: { cacheName: 'oremus-content', networkTimeoutSeconds: 4, expiration: { maxEntries: 400 } }
			},
			{
				// The day's pictures and the paintings (never the recordings).
				urlPattern: new RegExp(`${at}media/.+\\.(?:jpe?g|png|webp|avif)$`, 'i'),
				handler: 'StaleWhileRevalidate',
				options: { cacheName: 'oremus-pictures', expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 60 } }
			}
		]
	});
	for (const warning of warnings) console.warn(warning);
	console.log(`The worker keeps ${count} files (${(size / 1024 ** 2).toFixed(1)} MiB) for use without the network.`);
	assertPublic(expoSite, 'expo');
	for (const name of ['index.html', ...SECTIONS.map(section => `${section}/index.html`), '+not-found.html', 'sw.js', 'manifest.webmanifest', ...icons]) readFileSync(join(expoSite, name));
}

if (process.argv[2] === 'stage' || expo) {
	basePath();
	rmSync(stage, { recursive: true, force: true });
	mkdirSync(stage, { recursive: true });
	for (const name of [...icons, 'initials', 'content', 'licenses', 'media']) {
		const source = name === 'media' ? join(web, '../content/media') : join(web, 'public', name);
		cpSync(source, join(stage, name), { recursive: true, filter: (file) => !file.endsWith('/.DS_Store') });
	}
	writeFileSync(join(stage, 'chant.json'), JSON.stringify(PUBLIC_CHANT));
	assertPublic(stage, false);
	if (expo) {
		// Expo copies public symlinks verbatim. Use the checked files and an empty local voice catalogue.
		writeFileSync(join(stage, 'rosary-audio.json'), 'null');
		cpSync(join(web, '../tv/node_modules/@expo-google-fonts/literata/LICENSE_FONT'), join(stage, 'licenses/Literata.txt'));
	}
} else if (process.argv[2] === 'finish' || process.argv[2] === 'verify') {
	if (process.argv[2] === 'finish') placePages();
	assertPublic(client, true);
	for (const name of ['index.html', ...SECTIONS.map(section => `${section}/index.html`), '__spa-fallback.html', 'sw.js', 'manifest.webmanifest', ...icons]) readFileSync(join(client, name));
} else if (process.argv[2] === 'finish-expo') {
	await finishExpo();
} else throw new Error('Expected stage, stage-expo, finish, finish-expo or verify');
