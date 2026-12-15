import { cpSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { checkBooks } from '@oremus/content/check-books';
import { checkChant, isPublicSound } from '@oremus/content/check-chant';
import { PUBLIC_CHANT } from '@oremus/content/chant';

const web = resolve(import.meta.dirname, '..');
const stage = join(web, '.release-public');
const client = join(web, 'build/client');
const icons = ['apple-touch-icon.png', 'favicon.ico', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

function assertPublic(root, built) {
	if (!lstatSync(root).isDirectory()) throw new Error('Expected a real public directory');
	for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
		const path = relative(root, join(entry.parentPath, entry.name)).replaceAll('\\', '/');
		if (entry.isDirectory() && path !== 'audio') continue;
		if (!entry.isFile()) throw new Error(`Unexpected public entry: ${path}`);
		if (icons.includes(path) || path === 'chant.json' || isPublicSound(path)) continue;
		if (/^media\/((day|jesse-tree|prayers|rosary)\/)?[\w-]+\.jpg$/.test(path)) continue;
		if (/^(initials\/[A-Z]\.png|content\/(pictures|stories|calendar\/\d{4}|(missal|office|full-mass)\/[\w-]+)\.json|licenses\/(Alagard|Divinum-Officium|Jacquard24|Oremus)\.txt)$/.test(path)) continue;
		if (built && /^(assets\/[\w.-]+\.(js|css|png|ttf)|sw\.js|workbox-[\w-]+\.js|manifest\.webmanifest|__spa-fallback\.html|((prayers|rosary|about)\/)?index\.html)$/.test(path)) continue;
		throw new Error(`Unexpected public file: ${path}`);
	}
	checkChant(root);
	for (const name of ['Alagard', 'Divinum-Officium', 'Jacquard24', 'Oremus']) readFileSync(join(root, `licenses/${name}.txt`));
	for (let year = 2026; year <= 2040; year++) readFileSync(join(root, `content/calendar/${year}.json`));
	checkBooks(root);
}

if (process.argv[2] === 'stage') {
	rmSync(stage, { recursive: true, force: true });
	mkdirSync(stage);
	for (const name of [...icons, 'initials', 'content', 'licenses', 'media']) {
		const source = name === 'media' ? join(web, '../content/media') : join(web, 'public', name);
		cpSync(source, join(stage, name), { recursive: true, filter: (file) => !file.endsWith('/.DS_Store') });
	}
	writeFileSync(join(stage, 'chant.json'), JSON.stringify(PUBLIC_CHANT));
	assertPublic(stage, false);
} else if (process.argv[2] === 'verify') {
	assertPublic(client, true);
	for (const name of ['index.html', 'about/index.html', 'rosary/index.html', 'prayers/index.html', '__spa-fallback.html', 'sw.js', 'manifest.webmanifest', ...icons]) readFileSync(join(client, name));
} else throw new Error('Expected stage or verify');
