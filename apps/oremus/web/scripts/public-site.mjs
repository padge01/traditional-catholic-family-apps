import { initialFiles } from '@oremus/content/initials';
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { checkBooks } from '@oremus/content/check-books';
import { checkChant, isPublicSound } from '@oremus/content/check-chant';
import { PUBLIC_CHANT } from '@oremus/content/chant';
import { basePath } from '../base-path.ts';

const web = resolve(import.meta.dirname, '..');
const expo = process.argv[2] === 'stage-expo';
const stage = join(web, expo ? '../tv/dist/preview-assets' : '.release-public');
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
} else throw new Error('Expected stage, stage-expo, finish or verify');
