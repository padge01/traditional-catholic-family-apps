import { createHash } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cachedEdition, stageUpdate } from './update-cache.native';
import { fullPicture, readDelivery, STREAMED_PATHS } from './delivery';
import { bundledAssetUri, initializeDelivery, missingAudioBytes, pictureUpgrade, saveAudio } from './bundled-assets.native';

const memory = vi.hoisted(() => ({
	readText: vi.fn(), download: vi.fn(), files: new Map<string, string>(), space: 10000
}));

vi.mock('expo', () => ({ requireOptionalNativeModule: () => ({ readText: memory.readText }) }));
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('expo-file-system', () => {
	class File {
		static downloadFileAsync = memory.download;
		constructor(_folder: unknown, public name: string) {}
		get uri() { return `file:///cache/${this.name}`; }
		get size() { return memory.files.get(this.name)?.length; }
		get exists() { return memory.files.has(this.name); }
		async text() { return memory.files.get(this.name)!; }
		async digest() {
			const data = await this.text();
			return data.startsWith('{') ? createHash('sha256').update(data).digest('hex') : data;
		}
		delete() { memory.files.delete(this.name); }
		move(target: File) {
			memory.files.set(target.name, memory.files.get(this.name)!);
			this.delete();
			this.name = target.name;
		}
	}
	class Directory {
		exists = true;
		create() {}
		list() { return [...memory.files.keys()].map(name => new File(this, name)); }
	}
	return { File, Directory, Paths: { get availableDiskSpace() { return memory.space; } } };
});

const base = 'https://media.example.invalid/oremus/0123456789abcdef';
const site = 'https://media.example.invalid/oremus';
const paths = STREAMED_PATHS;
const tracks = Object.fromEntries(paths.map((path, index) => [path, { bytes: 64, sha256: index.toString(16).padStart(2, '0').repeat(32) }]));
const first = paths[0];
const save = (controller = new AbortController()) => saveAudio(controller.signal, vi.fn());
const installed = { base, tracks, updates: 1 as const };
const baseline = base.slice(-16);
const version = 'abcdef0123456789';
const stories = { feasts: {}, seasons: { test: 'fixture' } };

function offer(revision: number, override = {}, change = (data: string) => data) {
	memory.space = 100000;
	const body = JSON.stringify({ platform: 'native', revision, baseline, version, tracks,
		files: { 'content/stories.json': JSON.stringify(stories) }, ...override });
	const sha256 = createHash('sha256').update(body).digest('hex');
	vi.stubGlobal('fetch', vi.fn(async () => Response.json({ revision, bytes: body.length, sha256 })));
	memory.download.mockImplementation(async (url, file) => {
		expect(url).toBe(`${base.slice(0, -16)}updates/v1/${baseline}/${sha256}.json`);
		memory.files.set(file.name, change(body));
	});
	return `${revision}-${sha256}.json`;
}

afterEach(() => { vi.unstubAllGlobals(); });

beforeEach(async () => {
	memory.files.clear();
	memory.space = 10000;
	memory.readText.mockResolvedValue(JSON.stringify({ base, tracks }));
	memory.download.mockReset().mockImplementation(async (url: string, file: { name: string }) => {
		memory.files.set(file.name, tracks[url.slice(site.length + 1)].sha256);
	});
	await initializeDelivery();
});

it('rejects invalid origins, missing or unlisted tracks and malformed digests', () => {
	expect(readDelivery({ base, tracks })).toEqual({ base, tracks });
	expect(readDelivery({ base: base.replace('https:', 'http:'), tracks })).toBeNull();
	expect(readDelivery({ base, tracks: {} })).toBeNull();
	expect(readDelivery({ base, tracks: { ...tracks, 'audio/local.mp3': tracks[first] } })).toBeNull();
	expect(readDelivery({ base: 'http://192.0.2.10:8075', tracks })).toBeNull();
	expect(readDelivery({ base, tracks: { ...tracks, [first]: { bytes: 64, sha256: 'bad' } } })).toBeNull();
});

it('starts offline, stages once, and switches texts and media together only after a cold start', async () => {
	const name = offer(7);
	memory.readText.mockImplementation(async path => path === 'oremus/delivery.json' ? JSON.stringify(installed) : null);
	vi.resetModules();
	const firstLaunch = await import('./bundled-assets.native');
	await Promise.all([firstLaunch.initializeDelivery(), firstLaunch.initializeDelivery()]);
	await vi.waitFor(() => expect(memory.files.has(name)).toBe(true));
	expect(fetch).toHaveBeenCalledTimes(1);
	expect(fetch).toHaveBeenCalledWith(`${base.slice(0, -16)}updates/v1/${baseline}/native.json`, expect.anything());
	expect(await firstLaunch.readBundledJson('content/stories.json')).toBeNull();
	expect(firstLaunch.bundledAssetUri(first)).toBe(`${site}/${first}`);
	vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
	vi.resetModules();
	const nextLaunch = await import('./bundled-assets.native');
	await nextLaunch.initializeDelivery();
	expect(await nextLaunch.readBundledJson('content/stories.json')).toEqual(stories);
	// The recordings are the site's own copy, whichever edition is in use.
	expect(nextLaunch.bundledAssetUri(first)).toBe(`${site}/${first}`);
});

it('ignores stale releases, retains the last good edition, and accepts an explicit newer rollback', async () => {
	const original = offer(2);
	await stageUpdate(installed);
	offer(1);
	await stageUpdate(installed, 2);
	expect(memory.download).toHaveBeenCalledTimes(1);
	const newer = offer(8);
	await stageUpdate(installed, 2);
	expect((await cachedEdition(installed))?.revision).toBe(8);
	memory.files.set(newer, '{}');
	expect((await cachedEdition(installed))?.revision).toBe(2);
	const rollback = offer(9, { version: baseline, files: {} });
	await stageUpdate(installed, 2);
	expect([...memory.files.keys()]).toEqual([original, rollback]);
	const restored = await cachedEdition(installed);
	expect(restored?.delivery.base).toBe(base);
	expect(restored?.books.size).toBe(0);
	memory.files.clear();
	expect(await cachedEdition(installed)).toBeUndefined();
});

it('never promotes a truncated, modified, incompatible or malformed update', async () => {
	const good = offer(1);
	await stageUpdate(installed);
	for (const change of [(body: string) => body.slice(0, -1), (body: string) => body.replace('fixture', 'changed')]) {
		offer(2, {}, change);
		await expect(stageUpdate(installed, 1)).rejects.toThrow();
	}
	for (const override of [{ baseline: version }, { platform: 'roku' }, { version: '../external' }, { tracks: {} },
		{ files: { 'content/../app.js': '{}' } }, { files: { 'content/stories.json': '{}' } }, { files: { 'family-prayers.json': '{}' } }]) {
		offer(2, override);
		await expect(stageUpdate(installed, 1)).rejects.toThrow();
	}
	offer(3);
	memory.space = 0;
	await stageUpdate(installed, 1);
	expect([...memory.files.keys()]).toEqual([good]);
});

it('only upgrades packaged paintings and advertised recordings', async () => {
	const picture = 'media/day/2.jpg';
	expect(pictureUpgrade(bundledAssetUri(picture))).toBe(`${site}/${picture}`);
	expect(fullPicture(base, `file:///App.app/oremus/${picture}`)).toBe(`${site}/${picture}`);
	expect(pictureUpgrade('asset:///oremus/media/../secret.jpg')).toBeNull();
	expect(bundledAssetUri('/media/sounds/angelus-bells.m4a')).toBe('asset:///oremus/media/sounds/angelus-bells.m4a');
	expect(bundledAssetUri(first)).toBe(`${site}/${first}`);
	memory.readText.mockResolvedValue(null);
	await initializeDelivery();
	expect(missingAudioBytes()).toBeNull();
	expect(bundledAssetUri(first)).toBe(`asset:///oremus/${first}`);
	await save();
	expect(memory.download).not.toHaveBeenCalled();
});

it('resumes verified downloads and streams evicted tracks', async () => {
	const controller = new AbortController();
	await saveAudio(controller.signal, done => { if (done === 1) controller.abort(); });
	expect(memory.files.size).toBe(1);
	expect(missingAudioBytes()).toBe((paths.length - 1) * 64);
	await save();
	expect(memory.download).toHaveBeenCalledTimes(paths.length);
	expect(missingAudioBytes()).toBe(0);
	expect(bundledAssetUri(first)).toBe(`file:///cache/${tracks[first].sha256}.m4a`);
	memory.files.delete(`${tracks[first].sha256}.m4a`);
	expect(missingAudioBytes()).toBe(64);
	expect(bundledAssetUri(first)).toBe(`${site}/${first}`);
});

it('removes partial files, rejects same-sized corrupt audio and checks free space', async () => {
	for (const data of ['short', 'f'.repeat(64)]) {
		memory.download.mockImplementationOnce(async (_url, file) => memory.files.set(file.name, data));
		await expect(save()).rejects.toThrow('Incomplete recording');
		expect(memory.files.size).toBe(0);
	}
	memory.space = 0;
	await expect(save()).rejects.toThrow('Insufficient storage');
	expect(memory.download).toHaveBeenCalledTimes(2);
});

it('streams a home build from its own server, private recordings included, without updates or picture swaps', async () => {
	const server = 'http://192.0.2.10:8075';
	const own = { 'audio/marian-chant.mp3': { bytes: 64, sha256: 'ab'.repeat(32) }, 'audio/rosary-joyful.mp3': { bytes: 64, sha256: 'cd'.repeat(32) } };
	const homeDelivery = { home: 1, base: server, tracks: { ...tracks, ...own } };
	expect(readDelivery(homeDelivery)).toEqual(homeDelivery);
	expect(readDelivery({ ...homeDelivery, tracks: own })).toBeNull();
	for (const bad of [`${server}/`, 'ftp://192.0.2.10', `${server}?key=1`, 'http://user@192.0.2.10']) expect(readDelivery({ ...homeDelivery, base: bad })).toBeNull();
	expect(readDelivery({ ...homeDelivery, tracks: { ...homeDelivery.tracks, 'audio/../secret.mp3': own['audio/marian-chant.mp3'] } })).toBeNull();
	vi.stubGlobal('fetch', vi.fn());
	memory.readText.mockImplementation(async path => path === 'oremus/delivery.json' ? JSON.stringify(homeDelivery) : null);
	memory.download.mockImplementation(async (url: string, file: { name: string }) => {
		memory.files.set(file.name, homeDelivery.tracks[url.slice(server.length + 1) as keyof typeof homeDelivery.tracks].sha256);
	});
	vi.resetModules();
	const app = await import('./bundled-assets.native');
	await app.initializeDelivery();
	expect(fetch).not.toHaveBeenCalled();
	expect(app.pictureUpgrade(app.bundledAssetUri('media/day/2.jpg'))).toBeNull();
	expect(app.bundledAssetUri('audio/marian-chant.mp3')).toBe(`${server}/audio/marian-chant.mp3`);
	expect(app.bundledAssetUri(first)).toBe(`${server}/${first}`);
	expect(app.bundledAssetUri('media/sounds/angelus-bells.m4a')).toBe('asset:///oremus/media/sounds/angelus-bells.m4a');
	expect(app.missingAudioBytes()).toBe((paths.length + 2) * 64);
	await app.saveAudio(new AbortController().signal, vi.fn());
	expect(app.missingAudioBytes()).toBe(0);
	expect(app.bundledAssetUri('audio/marian-chant.mp3')).toBe(`file:///cache/${'ab'.repeat(32)}.mp3`);
});
