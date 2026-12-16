/**
 * Checks the assembled site (build/pages) on loopback, served as GitHub Pages serves it (pages/serve.mjs), for the TV and
 * Roku packages built with the Pages address: every recording, picture and book they read resolves the way the apps
 * resolve it, with its recorded SHA-256 (recordings with byte ranges and audio/mp4), and both update patches and
 * pointers match the committed ones. `pnpm pages:check` runs this, then the browser checks of the website.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expectedEditions, verifyHost } from '../apps/oremus/tv/scripts/hosting.mjs';
import { isBook, isRecording } from '../apps/oremus/tv/scripts/published.mjs';
import { SITE } from './build.mjs';
import { pagesServer } from './serve.mjs';

const repository = resolve(import.meta.dirname, '..');
const read = path => JSON.parse(readFileSync(join(repository, path), 'utf8'));
const { version, url } = read('build/pages-report.json');
const expected = expectedEditions(version);
const files = expected.editions.get(version);

// The connected Roku package: built with this address, reading only books and recordings of this edition.
const config = read('apps/oremus/roku/out/channel/config.json');
if (config.base !== url || config.root !== `${SITE}/oremus`) throw new Error(`Build the Roku package with ${url}`);
const hashes = read('apps/oremus/roku/out/channel/content/hashes.json');
const books = Object.keys(files).filter(isBook).filter(path => /^content\/(missal|office|full-mass)\//.test(path));
if (books.length !== Object.keys(hashes).length || books.some(path => hashes[path] !== files[path].sha256)) throw new Error('The Roku package\'s books are not this edition\'s');
for (const file of [...config.tracks.map(track => track.file), ...config.voices.flatMap(voice => Object.values(voice.files)), 'media/sounds/angelus-bells.m4a']) {
	if (!isRecording(file) || !files[file]) throw new Error(`The Roku package streams a recording this edition lacks: ${file}`);
}

// The connected TV build: staged with this address, streaming this edition's recordings.
execFileSync(process.execPath, ['scripts/stage-native-assets.mjs', '--public'], {
	cwd: join(repository, 'apps/oremus/tv'), env: { ...process.env, OREMUS_CONTENT_URL: url, OREMUS_INCLUDE_LOCAL_AUDIO: '' }, stdio: 'inherit'
});
const delivery = read('apps/oremus/tv/.native-assets/oremus/delivery.json');
if (delivery.base !== url || Object.entries(delivery.tracks).some(([path, track]) => files[path]?.sha256 !== track.sha256)) {
	throw new Error('The TV build does not stream this edition\'s recordings');
}

const server = pagesServer(join(repository, 'build/pages'));
await new Promise(done => server.listen(0, '127.0.0.1', done));
const local = `http://127.0.0.1:${server.address().port}/traditional-catholic-family-apps`;
const request = (address, options) => fetch(address.replace(SITE, local), options);
try {
	const result = await verifyHost(`${SITE}/oremus`, expected, { live: true, request });
	console.log(`Verified edition ${version} on the local Pages site: ${result.files} files read by ${result.editions} edition(s), ${result.updates} update file(s), ` +
		`${Object.keys(delivery.tracks).length} TV recordings and ${books.length} Roku books.`);
} finally {
	server.close();
}
