import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { inventory, manifest } from './delivery.mjs';
import { assembleEditions, expectedEditions, maxAge, verifyHost } from './hosting.mjs';
import { makePatch } from './prepare-update.mjs';
import { readEditions, recordEdition } from './published.mjs';

const site = 'https://example.org/oremus';
const audio = 'media/sounds/rosary-joyful.m4a';
const picture = 'media/day/1.jpg';
const book = 'content/office/2026-12.json';
let root, repository, published, folder, overrides;

const write = (path, data) => {
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, data);
};
const git = (...args) => execFileSync('git', ['-c', 'user.name=Oremus', '-c', 'user.email=oremus@example.invalid', ...args], { cwd: repository, encoding: 'utf8' }).trim();

/** An edition as the export and the Roku build leave it: the site's files, the extras and its Roku snapshot. */
function edition(name, { office, sound = '0123456789abcdefghijklmnop', art = 'painting', stories = '{}' }) {
	const native = join(root, name, 'native');
	const roku = join(root, name, 'roku');
	write(join(native, audio), sound);
	write(join(native, picture), art);
	write(join(native, book), office);
	write(join(native, 'content/stories.json'), stories);
	write(join(native, 'family-prayers.json'), '{}');
	const release = manifest(native);
	write(join(native, 'manifest.json'), JSON.stringify(release));
	write(join(roku, 'content/stories.json'), stories);
	return { release, native, roku, nativeFiles: release.files, rokuFiles: inventory(roku) };
}

/** The website as the Pages build leaves it: the current edition's files at the folder's root. */
function website(current) {
	for (const path of Object.keys(current.nativeFiles)) if (/^(media|content)\//.test(path)) cpSync(join(current.native, path), join(folder, path));
}

/** Records an edition from a commit that holds its books. */
function record(older) {
	write(join(repository, 'apps/oremus/web/public', book), readFileSync(join(older.native, book)));
	git('add', '.');
	git('commit', '--quiet', '--allow-empty', '-m', 'edition');
	const commit = git('rev-parse', 'HEAD');
	recordEdition(published, { version: older.release.version, nativeFiles: older.nativeFiles, rokuFiles: older.rokuFiles }, () => commit);
}

/** Publishes an update from an older edition to the current one, the way prepare-update does. */
function publish(older, current, revision) {
	const pointers = ['native', 'roku'].map(platform => {
		const from = { release: older.release, nativeFiles: older.nativeFiles, rokuFiles: older.rokuFiles };
		return [platform, makePatch(from, current, platform, revision).pointer];
	});
	record(older);
	record(current);
	for (const [platform, pointer] of pointers) {
		write(join(published, 'updates/v1', older.release.version, `${platform}.json`), JSON.stringify(pointer));
	}
}

/** GitHub Pages as the checks see it: every response may be kept 10 minutes; byte ranges and audio/mp4 for recordings. */
async function request(url, options) {
	expect(options.redirect).toBe('error');
	const path = url.slice(site.length + 1);
	const range = options.headers.Range;
	if (overrides.has(range ?? path)) return overrides.get(range ?? path)();
	if (!existsSync(join(folder, path))) return new Response('Not found', { status: 404 });
	const bytes = readFileSync(join(folder, path));
	const headers = { 'Cache-Control': 'max-age=600', 'Content-Type': path.endsWith('.m4a') ? 'audio/mp4' : 'application/octet-stream' };
	if (!range) return new Response(bytes, { headers });
	expect(range).toBe('bytes=1-16');
	return new Response(bytes.subarray(1, 17), { status: 206, headers: { ...headers, 'Content-Range': `bytes 1-16/${bytes.length}` } });
}

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'oremus-host-'));
	repository = join(root, 'repository');
	published = join(root, 'published');
	folder = join(root, 'site');
	mkdirSync(repository);
	git('init', '--quiet');
	overrides = new Map();
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

it('hosts the first edition from the website files alone, with its inventory beside them', async () => {
	const current = edition('first', { office: '{"month":1}' });
	website(current);
	const { version } = current.release;
	expect(assembleEditions(folder, current, { published, repository })).toMatchObject({ version, updates: 0, kept: { books: 0 } });
	expect(readFileSync(join(folder, version, 'manifest.json'), 'utf8')).toBe(readFileSync(join(current.native, 'manifest.json'), 'utf8'));
	const expected = { current: version, editions: new Map([[version, current.nativeFiles]]), pointers: [] };
	expect(await verifyHost(site, expected, { request })).toMatchObject({ editions: 1, updates: 0 });
});

it('keeps an older edition\'s changed books in its own folder and remakes the committed patches', async () => {
	const older = edition('older', { office: '{"month":1}' });
	const current = edition('current', { office: '{"month":2}', art: 'new painting', stories: '{"seasons":{}}' });
	publish(older, current, 2);
	website(current);
	const result = assembleEditions(folder, current, { published, repository });
	expect(result).toMatchObject({ updates: 2, kept: { books: 1, pictures: 1 } });
	expect(readFileSync(join(folder, older.release.version, book), 'utf8')).toBe('{"month":1}');
	expect(existsSync(join(folder, older.release.version, picture))).toBe(false);
	const check = expectedEditions(current.release.version, { published });
	expect([...check.editions.keys()].sort()).toEqual([older.release.version, current.release.version].sort());
	expect(await verifyHost(site, check, { request, live: true })).toMatchObject({ editions: 2, updates: 2 });

	rmSync(join(folder, older.release.version, book));
	await expect(verifyHost(site, check, { request })).rejects.toThrow(`Bad hosted file for ${older.release.version}: ${book}`);
});

it('refuses a changed recording, a stale website and pointers prepared for another edition', () => {
	const older = edition('older', { office: '{"month":1}' });
	const changed = edition('changed', { office: '{"month":2}', sound: 'abcdefghijklmnop0123456789' });
	expect(() => publish(older, changed, 2)).toThrow('Recordings never change in place');
	record(older);
	website(changed);
	expect(() => assembleEditions(folder, changed, { published, repository })).toThrow(`streams ${audio}`);

	rmSync(published, { recursive: true });
	const current = edition('current', { office: '{"month":2}' });
	website(current);
	writeFileSync(join(folder, picture), 'stale');
	expect(() => assembleEditions(folder, current, { published, repository })).toThrow(`is not edition ${current.release.version}: ${picture}`);

	const next = edition('next', { office: '{"month":3}' });
	publish(older, current, 2);
	website(next);
	expect(() => assembleEditions(folder, next, { published, repository })).toThrow('is not recorded');
	recordEdition(published, { version: next.release.version, nativeFiles: next.nativeFiles, rokuFiles: next.rokuFiles }, () => git('rev-parse', 'HEAD'));
	expect(() => assembleEditions(folder, next, { published, repository })).toThrow('prepared for another edition');
	expect(readEditions(published).size).toBe(3);
});

it('detects corrupt recordings, ignored ranges, wrong samples, damaged patches and long-cached pointers', async () => {
	const older = edition('older', { office: '{"month":1}' });
	const current = edition('current', { office: '{"month":2}' });
	publish(older, current, 2);
	website(current);
	assembleEditions(folder, current, { published, repository });
	const check = expectedEditions(current.release.version, { published });
	const { sha256 } = check.pointers.find(({ platform }) => platform === 'roku').pointer;
	const pointer = `updates/v1/${older.release.version}/native.json`;
	for (const [name, response, error, live] of [
		[audio, () => new Response('changed'), 'Bad hosted file'],
		['bytes=1-16', () => new Response('123456789abcdefg', { status: 206, headers: { 'Content-Range': 'bytes 1-16/26', 'Content-Type': 'audio/mpeg' } }), 'Broken seeking'],
		['bytes=1-16', () => new Response('whole file'), 'HTTP 200'],
		['bytes=1-16', () => new Response('bad', { status: 206, headers: { 'Content-Range': 'bytes 1-16/26', 'Content-Type': 'audio/mp4' } }), 'Broken seeking'],
		[`updates/v1/${older.release.version}/${sha256}.json`, () => new Response('{}'), 'Damaged roku update'],
		[pointer, () => new Response('{}'), 'not the committed one', true],
		[pointer, () => new Response(readFileSync(join(folder, pointer)), { headers: { 'Cache-Control': 'max-age=3600' } }), 'more than 10 minutes', true]
	]) {
		overrides.clear();
		overrides.set(name, response);
		await expect(verifyHost(site, check, { request, live })).rejects.toThrow(error);
	}
	overrides.clear();
	overrides.set(pointer, () => new Response('{}'));
	await expect(verifyHost(site, check, { request })).resolves.toMatchObject({ updates: 2 });
});

it('reads how long GitHub Pages lets a pointer be kept', () => {
	const response = control => new Response('', { headers: control ? { 'Cache-Control': control } : {} });
	expect(maxAge(response('max-age=600'))).toBe(600);
	expect(maxAge(response('no-store'))).toBe(0);
	expect(maxAge(response(''))).toBe(Infinity);
	expect(createHash('sha256').update('').digest('hex')).toHaveLength(64);
});
