import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeBookFixture } from '../../content/test/book-fixture.mjs';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { PUBLIC_CHANT } from '@oremus/content/chant';
import { inventory, validateOrigin, verifyExport } from './delivery.mjs';
import { makePatch, prepareUpdate } from './prepare-update.mjs';
import { parseUpdate, revisedPrayer } from '../src/lib/content-update.ts';
import { prayersForSeason } from '@oremus/content/prayers';

let root, tv, stage, media;

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'oremus-tv-'));
	tv = join(root, 'tv');
	stage = join(tv, '.native-assets/oremus');
	media = join(root, 'local');
	cpSync(import.meta.dirname, join(tv, 'scripts'), { recursive: true });
	symlinkSync(join(import.meta.dirname, '../node_modules'), join(tv, 'node_modules'), 'dir');
	for (const directory of ['web/public/initials', 'content/media/sounds', 'local/audio']) {
		mkdirSync(join(root, directory), { recursive: true });
	}
	writeBookFixture(join(root, 'web/public/content'));
	writeFileSync(join(root, 'web/public/content/pictures.json'), '{}');
	for (const file of ['content/data/recordings.md', 'content/src/sung-rosary.json', 'content/src/gregorian-rosary.json', 'web/public/licenses/Oremus.txt', 'web/public/licenses/Divinum-Officium.txt', 'web/public/licenses/Jacquard24.txt']) {
		mkdirSync(join(root, file, '..'), { recursive: true });
		writeFileSync(join(root, file), '{}');
	}
	cpSync(join(import.meta.dirname, '../../content/media/sounds'), join(root, 'content/media/sounds'), { recursive: true });
	writeFileSync(join(media, 'audio/marian-chant.mp3'), 'chant');
	writeFileSync(join(media, 'audio/rosary.json'), '{}');
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

function run(script, args = [], local = false, base = '', more = {}) {
	return spawnSync(process.execPath, [`scripts/${script}.mjs`, ...args], {
		cwd: tv,
		env: { ...process.env, OREMUS_MEDIA: media, OREMUS_CONTENT_URL: base, OREMUS_INCLUDE_LOCAL_AUDIO: local ? '1' : '', OREMUS_HOME_MEDIA_URL: '', ...more },
		encoding: 'utf8'
	});
}

it('accepts only clean, versioned HTTPS paths on public hostnames', () => {
	for (const url of ['http://example.org', 'https://user@example.org', 'https://localhost', 'https://127.0.0.1',
		'https://media.local', 'https://host.ts.net', 'https://example.org/../audio', 'https://example.org/?key=secret']) {
		expect(() => validateOrigin(`${url}/0123456789abcdef`)).toThrow();
	}
	expect(() => validateOrigin('https://example.org/old')).toThrow();
});

it('pins the streamed build to a verified immutable release without losing offline prayers or bells', async () => {
	const { default: sharp } = await import('sharp');
	await sharp({ create: { width: 960, height: 720, channels: 3, background: 'white' } }).jpeg().toFile(join(root, 'content/media/art.jpg'));
	const stageAssets = (mode, base, local = false) => run('stage-native-assets', [mode], local, base);
	expect(stageAssets('--public', '').status).toBe(0);
	const published = stageAssets('--export', '');
	expect(published.status, published.stderr).toBe(0);
	const directory = published.stdout.trim().split('Verified export: ').at(-1);
	const { version, files } = JSON.parse(readFileSync(join(directory, 'manifest.json')));
	expect(() => verifyExport(directory, version)).not.toThrow();
	expect(files['media/sounds/rosary-joyful.m4a'].sha256).toHaveLength(64);
	expect(files['Jacquard24.txt'].sha256).toHaveLength(64);
	expect(existsSync(join(stage, 'media/sounds/rosary-joyful.m4a'))).toBe(true);
	const base = `https://media.example.invalid/oremus/${version}`;
	expect(stageAssets('--public', base, true).stderr).toContain('Unset OREMUS_INCLUDE_LOCAL_AUDIO');
	expect(stageAssets('--public', 'https://example.org/0000000000000000').stderr).toContain('version mismatch');
	const streamed = stageAssets('--public', base);
	expect(streamed.status, streamed.stderr).toBe(0);
	const delivery = JSON.parse(readFileSync(join(stage, 'delivery.json')));
	expect(delivery.updates).toBe(1);
	const prayerBook = readFileSync(join(directory, 'family-prayers.json'), 'utf8');
	expect(Object.keys(JSON.parse(prayerBook))).toHaveLength(21);
	const target = { native: directory, nativeFiles: { 'family-prayers.json': files['family-prayers.json'] }, release: { version, files } };
	const patch = makePatch({ nativeFiles: {}, release: { version } }, target, 'native', 3);
	const edition = parseUpdate(patch.body, delivery, 3);
	for (const season of ['paschatis', 'adventus']) {
		const prayer = prayersForSeason(season).find(item => item.id === 'angelus');
		expect(revisedPrayer(prayer, edition).en).toBe(prayer.en);
	}
	expect(delivery.base).toBe(base);
	expect(Object.keys(delivery.tracks)).toHaveLength(21);
	expect(existsSync(join(stage, 'media/sounds/rosary-joyful.m4a'))).toBe(false);
	expect(existsSync(join(stage, 'media/sounds/angelus-bells.m4a'))).toBe(true);
	expect((await sharp(join(stage, 'media/art.jpg')).metadata()).width).toBe(400);
	expect(stageAssets('--check-public', base).status).toBe(0);
	writeFileSync(join(stage, 'delivery.json'), '{}');
	expect(stageAssets('--check-public', base).stderr).toContain('digest: oremus/delivery.json');
	writeFileSync(join(directory, 'leak.txt'), 'extra');
	expect(() => verifyExport(directory, version)).toThrow('does not match');
	expect(stageAssets('--export', '').stderr).toContain('leak.txt');
}, 30000);

it('stages a home build that streams every recording but the bells from the home server, with its own lists', async () => {
	const { default: sharp } = await import('sharp');
	await sharp({ create: { width: 2000, height: 1000, channels: 3, background: 'white' } }).jpeg({ quality: 100 }).toFile(join(root, 'content/media/art.jpg'));
	const server = 'http://192.0.2.10:8075';
	const homeStage = (more) => run('stage-native-assets', ['--home'], false, '', { OREMUS_HOME_MEDIA_URL: server, ...more });
	mkdirSync(join(media, 'audio/cues'));
	writeFileSync(join(media, 'audio/rosary-reader.mp3'), 'reader');
	writeFileSync(join(media, 'audio/rosary-gregorian.mp3'), 'repeat');
	writeFileSync(join(media, 'audio/cues/reader.json'), '{}');
	writeFileSync(join(media, 'audio/cues/gregorian.json'), '{}');
	const files = { joyful: 'audio/rosary-reader.mp3', sorrowful: 'audio/rosary-reader.mp3', glorious: 'audio/rosary-reader.mp3' };
	writeFileSync(join(media, 'audio/rosary.json'), JSON.stringify({ default: 'reader', voices: [
		{ id: 'reader', label: 'Reader', lang: 'en', files },
		{ id: 'gregorian', label: 'Gregorian Chant', lang: 'la', files: { ...files, joyful: 'audio/rosary-gregorian.mp3' } },
		{ id: 'missing', label: 'Missing', lang: 'en', files: { ...files, glorious: 'audio/missing.mp3' } }
	] }));
	const staged = homeStage();
	expect(staged.status, staged.stderr).toBe(0);
	expect(staged.stderr).toContain('gregorian repeats a public recording');
	const delivery = JSON.parse(readFileSync(join(stage, 'delivery.json')));
	expect(delivery).toMatchObject({ home: 1, base: server });
	expect(delivery.updates).toBeUndefined();
	expect(Object.keys(delivery.tracks).sort()).toEqual([...PUBLIC_CHANT.tracks.map(track => track.file),
		'media/sounds/rosary-joyful.m4a', 'media/sounds/rosary-sorrowful.m4a', 'media/sounds/rosary-glorious.m4a', 'media/sounds/rosary-gregorian.m4a',
		'audio/marian-chant.mp3', 'audio/rosary-reader.mp3'].sort());
	expect(delivery.tracks['audio/marian-chant.mp3']).toEqual({ bytes: 5, sha256: createHash('sha256').update('chant').digest('hex') });
	const recordings = readdirSync(stage, { recursive: true }).filter(path => /\.(mp3|m4a)$/.test(path));
	expect(recordings).toEqual(['media/sounds/angelus-bells.m4a']);
	expect(JSON.parse(readFileSync(join(stage, 'chant.json'), 'utf8')).tracks[0].id).toBe('marian-chant');
	expect(JSON.parse(readFileSync(join(stage, 'audio/rosary.json'), 'utf8')).voices.map(voice => voice.id)).toEqual(['reader']);
	expect(readdirSync(join(stage, 'audio/cues'))).toEqual(['reader.json']);
	expect((await sharp(join(stage, 'media/art.jpg')).metadata()).width).toBe(1280);
	expect(readFileSync(join(media, 'audio/rosary-reader.mp3'), 'utf8')).toBe('reader');
	for (const [more, message] of [[{ OREMUS_HOME_MEDIA_URL: `${server}/` }, 'OREMUS_HOME_MEDIA_URL'], [{ OREMUS_CONTENT_URL: 'https://example.org/0123456789abcdef' }, 'unset OREMUS_CONTENT_URL'],
		[{ OREMUS_INCLUDE_LOCAL_AUDIO: '1' }, 'Unset OREMUS_INCLUDE_LOCAL_AUDIO']]) {
		expect(homeStage(more).stderr).toContain(message);
	}
	expect(run('stage-native-assets', ['--public']).status).toBe(0);
	expect(existsSync(join(stage, 'audio'))).toBe(false);
	expect(existsSync(join(stage, 'delivery.json'))).toBe(false);
}, 30000);

it('decodes the shipped calendar, paintings, stories, propers, Mass and Office dictionaries as one native update', () => {
	const native = join(import.meta.dirname, '../../web/public');
	const version = '0123456789abcdef';
	const base = `https://example.org/${version}`;
	const files = inventory(join(root, 'content'));
	const release = { version, files };
	const [missal] = readdirSync(join(native, 'content/missal')).filter(path => path.endsWith('.json'));
	const [dictionary] = readdirSync(join(native, 'content/office')).filter(path => path.startsWith('common-'));
	const index = JSON.parse(readFileSync(join(native, 'content/full-mass/index.json')));
	const paths = ['calendar/2026.json', 'stories.json', 'pictures.json', `missal/${missal}`, 'full-mass/index.json',
		`full-mass/${index.pages[0]}.json`, 'office/2026-12.json', `office/${dictionary}`].map(path => `content/${path}`);
	const nativeFiles = Object.fromEntries(paths.map(path => [path, { sha256: 'changed' }]));
	const patch = makePatch({ nativeFiles: {}, release }, { nativeFiles, native, release }, 'native', 2);
	expect([...parseUpdate(patch.body, { base }, 2).books.keys()]).toEqual(paths);
});

it('publishes a complete change from the installed baseline and rolls it back at a higher revision', () => {
	const dist = join(tv, 'dist');
	const exportVersion = (suffix) => {
		const stories = readFileSync(join(import.meta.dirname, '../../web/public/content/stories.json'), 'utf8') + suffix;
		writeFileSync(join(root, 'web/public/content/stories.json'), stories);
		const exported = run('stage-native-assets', ['--export']);
		expect(exported.status, exported.stderr).toBe(0);
		const version = exported.stdout.trim().split('/').at(-1);
		const snapshot = join(dist, 'roku', version);
		mkdirSync(join(snapshot, 'content'), { recursive: true });
		writeFileSync(join(snapshot, 'content/stories.json'), stories);
		writeFileSync(join(snapshot, 'content/hashes.json'), '{}');
		writeFileSync(join(snapshot, 'inventory.json'), JSON.stringify(inventory(snapshot)));
		return version;
	};
	const published = join(root, 'published');
	const options = { published, commit: () => '0'.repeat(40) };
	const prepare = (from, to, revision) => prepareUpdate(dist, from, to, revision, options);
	const baseline = exportVersion('');
	const target = exportVersion('\n');
	expect(() => prepare(baseline, target, 5)).toThrow(`Edition ${baseline} is not recorded`);
	prepare(baseline, baseline, 1);
	// The baseline's export may be gone: its record is enough.
	renameSync(join(dist, 'content', baseline), join(root, 'baseline'));
	const directory = prepare(baseline, target, 5);
	const patch = platform => {
		const pointer = JSON.parse(readFileSync(join(directory, `${platform}.json`)));
		expect(readFileSync(join(published, 'updates/v1', baseline, `${platform}.json`), 'utf8')).toBe(JSON.stringify(pointer));
		return JSON.parse(readFileSync(join(directory, `${pointer.sha256}.json`)));
	};
	expect(prepare(baseline, target, 5)).toBe(directory);
	expect(readdirSync(join(published, 'editions')).sort()).toEqual([`${baseline}.json`, `${target}.json`].sort());
	for (const platform of ['native', 'roku']) expect(Object.keys(patch(platform).files)).toEqual(['content/stories.json']);
	rmSync(join(dist, 'updates'), { recursive: true });
	expect(() => prepare(baseline, target, 4)).toThrow('Increase');
	renameSync(join(root, 'baseline'), join(dist, 'content', baseline));
	expect(() => prepare(baseline, baseline, 5)).toThrow('Increase');
	prepare(baseline, baseline, 6);
	for (const platform of ['native', 'roku']) expect(patch(platform)).toMatchObject({ revision: 6, version: baseline, files: {} });
	expect(() => prepare(baseline, target, 5)).toThrow('Increase');
}, 30000);

it('refuses invalid release numbers and changes requiring a new package', () => {
	const version = '0123456789abcdef';
	for (const revision of [0, 1.1, 2147483648]) expect(() => prepareUpdate(root, version, version, revision)).toThrow('release number');
	for (const [platform, path] of [['roku', 'layout.json'], ['native', 'app.js'], ['native', 'sung-rosary.json'], ['native', 'media/new.jpg']]) {
		expect(() => makePatch({ [`${platform}Files`]: {} }, { [`${platform}Files`]: { [path]: { sha256: 'new' } } }, platform, 1)).toThrow('New app package');
	}
	const recording = 'media/sounds/rosary-joyful.m4a';
	expect(() => makePatch({ nativeFiles: { [recording]: { sha256: 'old' } } }, { nativeFiles: { [recording]: { sha256: 'new' } } }, 'native', 1)).toThrow('never change in place');
});

it('requires opt-in, refuses a conflicting release flag and removes stale home audio on restaging', () => {
	expect(run('stage-native-assets', [], true).status).toBe(0);
	expect(existsSync(join(stage, 'audio/rosary.json'))).toBe(true);
	expect(run('stage-native-assets', ['--public'], true).stderr).toContain('Unset OREMUS_INCLUDE_LOCAL_AUDIO');
	expect(run('stage-native-assets', ['--check-public']).stderr).toContain('Unexpected public asset');
	expect(run('stage-native-assets').status).toBe(0);
	expect(existsSync(join(stage, 'audio'))).toBe(false);
	expect(JSON.parse(readFileSync(join(stage, 'chant.json'), 'utf8'))).toEqual(PUBLIC_CHANT);
	expect(run('stage-native-assets', ['--check-public']).status).toBe(0);
	writeFileSync(join(stage, 'media/sounds/rosary-joyful.m4a'), 'swapped recording');
	expect(run('stage-native-assets', ['--check-public']).stderr).toContain('Unexpected public recording');
	writeFileSync(join(stage, 'chant.json'), '{"tracks":[{}]}');
	expect(run('stage-native-assets', ['--check-public']).stderr).toContain('Unexpected public chant manifest');
}, 20000);

it('rejects a missing Office month or damaged Mass dictionary', () => {
	expect(run('stage-native-assets', ['--public']).status).toBe(0);
	rmSync(join(stage, 'content/office/2040-12.json'));
	expect(run('stage-native-assets', ['--check-public']).stderr).toContain('2040-12.json');
	const { pages } = JSON.parse(readFileSync(join(stage, 'content/full-mass/index.json'), 'utf8'));
	writeFileSync(join(stage, `content/full-mass/${pages[0]}.json`), 'broken');
	expect(run('stage-native-assets', ['--check-public']).stderr).toContain('Damaged dictionary');
	writeFileSync(join(stage, 'content/full-mass/index.json'), JSON.stringify({ pages: ['index'] }));
	expect(run('stage-native-assets', ['--check-public']).stderr).toContain('Invalid dictionary');
}, 20000);

it('rejects extra Android assets, recordings in public sources and symlinks disguised as artwork', () => {
	expect(run('stage-native-assets', ['--public']).status).toBe(0);
	writeFileSync(join(stage, 'content/pictures.json'), '{"1":{"file":"day/missing.jpg"}}');
	expect(run('stage-native-assets', ['--check-public']).stderr).toContain('Missing picture');
	const sibling = join(tv, '.native-assets/local.m4a');
	writeFileSync(sibling, 'audio');
	expect(run('stage-native-assets', ['--check-public']).stderr).toContain('Unexpected public asset');
	rmSync(sibling);
	writeFileSync(join(root, 'content/media/voice.mp3'), 'voice');
	expect(run('stage-native-assets', ['--public']).stderr).toContain('Unexpected public asset');
	rmSync(join(root, 'content/media/voice.mp3'));
	symlinkSync(join(media, 'audio/marian-chant.mp3'), join(root, 'content/media/painting.jpg'));
	expect(run('stage-native-assets', ['--public']).stderr).toContain('Unexpected public asset');
}, 20000);

it('unlinks preview audio without touching its source and refuses to delete a real directory', () => {
	expect(run('link-content', [], true).status).toBe(0);
	expect(existsSync(join(tv, 'public/audio/rosary.json'))).toBe(true);
	expect(readFileSync(join(tv, 'public/rosary-audio.json'), 'utf8')).toBe('{}');
	expect(run('link-content').status).toBe(0);
	expect(existsSync(join(tv, 'public/audio'))).toBe(false);
	expect(existsSync(join(media, 'audio/rosary.json'))).toBe(true);
	expect(JSON.parse(readFileSync(join(tv, 'public/chant.json'), 'utf8'))).toEqual(PUBLIC_CHANT);
	expect(readFileSync(join(tv, 'public/rosary-audio.json'), 'utf8')).toBe('null');
	mkdirSync(join(tv, 'public/audio'));
	expect(run('link-content').stderr).toContain('Move public/audio');
	expect(existsSync(join(tv, 'public/audio'))).toBe(true);
});
