/**
 * Stages Oremus's public content, media, and gilded initials into `.native-assets/oremus/` as real files
 * (using APFS clonefile on macOS when available) so Gradle and Xcode package them directly into the TV app.
 *
 * - `--public`: the public build. Offline it carries every public recording; with `OREMUS_CONTENT_URL` it keeps the
 *   bells and small previews and streams the rest from that versioned export.
 * - `--home`: the family's own build. It carries the texts, full pictures and the bells, and streams every other
 *   recording, public and private, from the home server at `OREMUS_HOME_MEDIA_URL` (the website's Docker image with the
 *   private folder mounted). The private catalogue comes from `$OREMUS_MEDIA/audio` (default
 *   `~/.cache/family-tv-media/oremus/audio`); only its lists and cues are packaged, never its recordings.
 * - `--export`: the versioned content directory a public streaming build plays from.
 * - No option: a development stage. `OREMUS_INCLUDE_LOCAL_AUDIO=1` bundles the private recordings for a preview that
 *   is never distributed.
 *
 * Builds that carry full pictures fit them within 1280 pixels.
 */
import { initialFiles } from '@oremus/content/initials';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { availableChantTracks, chantCatalog } from '@oremus/content/chant';
import { checkChant, checkSounds, isPublicSound } from '@oremus/content/check-chant';
import { checkBooks } from '@oremus/content/check-books';
import { FAMILY_PRAYERS, prayerTextKey, REGINA_CAELI } from '@oremus/content/prayers';
import { isPublicRosaryVoice } from '@oremus/content/rosary-voices';
import { inventory, isStreamed, manifest, streamConfig, validateHomeOrigin, validateOrigin, verifyFiles } from './delivery.mjs';

const tvRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const webPublic = join(tvRoot, '../web/public');
const notices = {
	'recordings.md': join(tvRoot, '../content/data/recordings.md'),
	'sung-rosary.json': join(tvRoot, '../content/src/sung-rosary.json'),
	'gregorian-rosary.json': join(tvRoot, '../content/src/gregorian-rosary.json'),
	'Divinum-Officium.txt': join(webPublic, 'licenses/Divinum-Officium.txt'),
	'Jacquard24.txt': join(webPublic, 'licenses/Jacquard24.txt'),
	'Oremus.txt': join(webPublic, 'licenses/Oremus.txt')
};
// The built content and the gilded initials from the website's public folder; the pictures from their source folder.
const SOURCES = { content: join(webPublic, 'content'), media: join(tvRoot, '../content/media'), initials: join(webPublic, 'initials') };
const includeLocalAudio = process.env.OREMUS_INCLUDE_LOCAL_AUDIO === '1';
const [mode, ...extra] = process.argv.slice(2);
if (extra.length || ![undefined, '--public', '--check-public', '--export', '--home'].includes(mode)) throw new Error('Unknown staging option');
const home = mode === '--home';
const base = mode === '--export' || home ? undefined : process.env.OREMUS_CONTENT_URL;
if ((mode || base) && includeLocalAudio) throw new Error('Unset OREMUS_INCLUDE_LOCAL_AUDIO for a public or home build.');
if (home && process.env.OREMUS_CONTENT_URL) throw new Error('A home build streams from OREMUS_HOME_MEDIA_URL; unset OREMUS_CONTENT_URL.');
const homeBase = home ? validateHomeOrigin(process.env.OREMUS_HOME_MEDIA_URL) : undefined;
if (base) validateOrigin(base);
const mediaRoot = process.env.OREMUS_MEDIA || join(homedir(), '.cache', 'family-tv-media', 'oremus');
const audioSrc = join(mediaRoot, 'audio');
const nativeAssets = join(tvRoot, '.native-assets');
const nativeRoot = join(nativeAssets, 'oremus');
const releases = join(tvRoot, 'dist/content');
if (lstatSync(nativeAssets, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error('Refusing linked .native-assets');
const packaged = mode === '--export' || Boolean(base) || home;
if (packaged) {
	for (const path of [dirname(releases), releases]) {
		if (lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error('Refusing linked export path');
		mkdirSync(path, { recursive: true });
	}
}
const assets = packaged ? mkdtempSync(join(releases, '.staging-')) : nativeAssets;
const stageRoot = join(assets, 'oremus');
if (packaged) process.on('exit', () => rmSync(assets, { recursive: true, force: true }));

const allowed = [
	/^chant\.json$/,
	/^content\/(pictures|stories|calendar\/\d{4}|(missal|office|full-mass)\/[\w-]+)\.json$/,
	{ test: (path) => initialFiles.has(path) },
	/^media\/((day|jesse-tree|prayers|rosary)\/)?[\w-]+\.jpg$/
];
const pathOf = (root, entry) => relative(root, join(entry.parentPath, entry.name)).split(sep).join('/');

function checkStagedBooks(root) {
	for (const [name, source] of Object.entries(notices)) {
		if (!readFileSync(join(root, name)).equals(readFileSync(source))) throw new Error(`Incorrect notice: ${name}`);
	}
	const pictures = JSON.parse(readFileSync(join(root, 'content/pictures.json'), 'utf8'));
	for (const { file } of Object.values(pictures)) {
		if (!/^(day\/)?[\w-]+\.jpg$/.test(file) || !existsSync(join(root, 'media', file))) throw new Error(`Missing picture: ${file}`);
	}
	for (let year = 2026; year <= 2040; year++) {
		if (!existsSync(join(root, `content/calendar/${year}.json`))) throw new Error(`Missing calendar year ${year}`);
	}
	checkBooks(root);
}

function checkPublicStage() {
	for (const entry of readdirSync(assets, { recursive: true, withFileTypes: true })) {
		const path = relative(stageRoot, join(entry.parentPath, entry.name)).split(sep).join('/');
		if (entry.isDirectory() && (!path || /^(content|media|initials)(\/|$)/.test(path))) continue;
		if (!entry.isFile() || (!Object.hasOwn(notices, path) && !isPublicSound(path) && !allowed.some((pattern) => pattern.test(path)))) {
			throw new Error(`Unexpected public asset: ${path}`);
		}
	}
	checkChant(stageRoot);
	checkStagedBooks(stageRoot);
	console.log('Verified public Oremus native assets.');
}

/** A home build holds the public books and pictures, the bells, and the home's lists and cues: no other recording. */
function checkHomeStage(tracks) {
	for (const entry of readdirSync(stageRoot, { recursive: true, withFileTypes: true })) {
		const path = pathOf(stageRoot, entry);
		if (entry.isDirectory() && /^(content|media|initials|audio)(\/|$)/.test(path)) continue;
		const ok = entry.isFile() && (Object.hasOwn(notices, path) || path === 'delivery.json' || allowed.some((pattern) => pattern.test(path)) ||
			path === 'media/sounds/angelus-bells.m4a' || /^audio\/(rosary|cues\/[\w-]+)\.json$/.test(path));
		if (!ok) throw new Error(`Unexpected home asset: ${path}`);
	}
	for (const path of Object.keys(tracks)) if (existsSync(join(stageRoot, path))) throw new Error(`Packaged recording: ${path}`);
	checkStagedBooks(stageRoot);
	console.log(`Verified home Oremus native assets: ${Object.keys(tracks).length} recordings stream from ${homeBase}.`);
}

if (mode === '--check-public' && !packaged) {
	checkPublicStage();
	process.exit(0);
}

function copyTree(src, dst) {
	if (process.platform === 'darwin') {
		try {
			execFileSync('cp', ['-cR', src, dst], { stdio: 'ignore' });
			return;
		} catch {
			// Fall back to regular copy across filesystems.
		}
	}
	cpSync(src, dst, { recursive: true, dereference: includeLocalAudio });
}

/** Re-encodes the staged paintings within a square of `size` pixels, keeping only copies that come out smaller. */
async function fitPictures(size, quality, mozjpeg = false) {
	const { default: sharp } = await import('sharp');
	for (const entry of readdirSync(join(stageRoot, 'media'), { recursive: true, withFileTypes: true })) {
		if (!entry.name.endsWith('.jpg')) continue;
		const path = join(entry.parentPath, entry.name);
		if (!lstatSync(path).isFile()) continue;
		const fitted = await sharp(path).resize(size, size, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality, mozjpeg }).toBuffer();
		if (fitted.length >= statSync(path).size) continue;
		// Never write through a clone or link into the source folder.
		rmSync(path);
		writeFileSync(path, fitted);
	}
}

const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');

/** The home's own Rosary voices and chant, as long as every recording, cue and name is in its folder. */
function privateCatalog() {
	const tracks = {};
	const result = { chant: [], rosary: null, cues: [], tracks };
	if (!existsSync(audioSrc)) {
		console.warn(`No private folder at ${audioSrc}; the home build offers only the public recordings.`);
		return result;
	}
	const add = (file) => {
		const path = join(mediaRoot, file);
		if (!/^audio\/[\w.-]+\.(mp3|m4a)$/.test(file) || !lstatSync(path, { throwIfNoEntry: false })?.isFile()) return false;
		tracks[file] = { bytes: statSync(path).size, sha256: sha256(path) };
		return true;
	};
	result.chant = availableChantTracks(readdirSync(audioSrc)).filter((track) => add(track.file));
	const catalogFile = join(audioSrc, 'rosary.json');
	if (existsSync(catalogFile)) {
		const catalog = JSON.parse(readFileSync(catalogFile, 'utf8'));
		const voices = (catalog.voices ?? []).filter((voice) => {
			if (typeof voice?.id !== 'string' || !/^[\w-]+$/.test(voice.id)) return false;
			if (isPublicRosaryVoice(voice.id)) {
				console.warn(`Private voice ${voice.id} repeats a public recording; the public one is offered.`);
				return false;
			}
			if (!existsSync(join(audioSrc, 'cues', `${voice.id}.json`))) return false;
			return ['joyful', 'sorrowful', 'glorious'].every((set) => typeof voice.files?.[set] === 'string' && add(voice.files[set]));
		});
		if (voices.length) {
			result.rosary = { ...(voices.some((voice) => voice.id === catalog.default) ? { default: catalog.default } : {}), voices };
			result.cues = voices.map((voice) => voice.id);
		}
	}
	return result;
}

rmSync(stageRoot, { recursive: true, force: true });
mkdirSync(stageRoot, { recursive: true });

for (const [folder, src] of Object.entries(SOURCES)) {
	if (!existsSync(src)) {
		throw new Error(`Missing ${src}. Run \`pnpm oremus:content\` before staging native TV assets.`);
	}
	copyTree(src, join(stageRoot, folder));
}

let stagedChant = [];
let stagedRosary = 0;
const homeCatalog = home ? privateCatalog() : undefined;

if (includeLocalAudio) {
	const audioDst = join(stageRoot, 'audio');
	if (existsSync(audioSrc)) {
		mkdirSync(audioDst, { recursive: true });
		const catalogFile = join(audioSrc, 'rosary.json');
		if (existsSync(catalogFile)) {
			copyTree(catalogFile, join(audioDst, 'rosary.json'));
			const cuesSrc = join(audioSrc, 'cues');
			if (existsSync(cuesSrc)) copyTree(cuesSrc, join(audioDst, 'cues'));

			const catalog = JSON.parse(readFileSync(catalogFile, 'utf8'));
			const files = new Set();
			for (const voice of catalog.voices ?? []) {
				for (const rel of Object.values(voice.files ?? {})) {
					if (typeof rel === 'string') files.add(basename(rel));
				}
			}
			for (const name of files) {
				const src = join(audioSrc, name);
				if (existsSync(src)) {
					copyTree(src, join(audioDst, name));
					stagedRosary++;
				}
			}
		}

		stagedChant = availableChantTracks(readdirSync(audioSrc));
		for (const track of stagedChant) {
			const name = basename(track.file);
			const src = join(audioSrc, name);
			if (existsSync(src)) copyTree(src, join(audioDst, name));
		}
		console.log(`Staged Oremus native assets (+ ${stagedRosary} Rosary, ${stagedChant.length} Chant) → ${stageRoot}`);
	} else {
		console.warn(`OREMUS_INCLUDE_LOCAL_AUDIO=1 set, but ${audioSrc} does not exist; continuing without audio.`);
	}
}

writeFileSync(join(stageRoot, 'chant.json'), JSON.stringify(chantCatalog(homeCatalog?.chant ?? stagedChant)));
for (const [name, source] of Object.entries(notices)) {
	if (!lstatSync(source).isFile()) throw new Error(`Expected a real file: ${name}`);
	cpSync(source, join(stageRoot, name));
}
if (!includeLocalAudio && !home) checkPublicStage();
// Full pictures for the builds that carry them; a streaming build has previews instead, and an export the originals.
if (!base && mode !== '--export') await fitPictures(1280, 80, true);

if (home) {
	if (homeCatalog.rosary) {
		mkdirSync(join(stageRoot, 'audio/cues'), { recursive: true });
		writeFileSync(join(stageRoot, 'audio/rosary.json'), JSON.stringify(homeCatalog.rosary));
		for (const id of homeCatalog.cues) cpSync(join(audioSrc, 'cues', `${id}.json`), join(stageRoot, 'audio/cues', `${id}.json`));
	}
	checkSounds(stageRoot);
	const tracks = {};
	for (const [path, file] of Object.entries(inventory(stageRoot))) {
		if (!isStreamed(path)) continue;
		tracks[path] = file;
		rmSync(join(stageRoot, path));
	}
	Object.assign(tracks, homeCatalog.tracks);
	writeFileSync(join(stageRoot, 'delivery.json'), JSON.stringify({ home: 1, base: homeBase, tracks }));
	checkHomeStage(tracks);
	const expected = inventory(assets);
	rmSync(nativeRoot, { recursive: true, force: true });
	mkdirSync(nativeAssets, { recursive: true });
	renameSync(stageRoot, nativeRoot);
	verifyFiles(nativeAssets, expected);
	console.log(`Staged the home build: ${homeCatalog.chant.length} private chants, ${homeCatalog.cues.length} private Rosary voices.`);
} else if (packaged) {
	const prayers = [...FAMILY_PRAYERS, REGINA_CAELI].map(prayer => [prayerTextKey(prayer), { en: prayer.en, la: prayer.la, ga: prayer.ga }]);
	if (new Set(prayers.map(([key]) => key)).size !== prayers.length) throw new Error('Duplicate prayer text key');
	writeFileSync(join(stageRoot, 'family-prayers.json'), JSON.stringify(Object.fromEntries(prayers)));
	const release = manifest(stageRoot);
	if (mode === '--export') {
		const target = join(releases, release.version);
		writeFileSync(join(stageRoot, 'manifest.json'), JSON.stringify(release));
		if (existsSync(target)) verifyFiles(target, inventory(stageRoot));
		else renameSync(stageRoot, target);
		console.log(`Verified export: ${target}`);
	} else {
		const config = streamConfig(release, base);
		for (const file of Object.keys(config.tracks)) rmSync(join(stageRoot, file));
		await fitPictures(400, 74);
		writeFileSync(join(stageRoot, 'delivery.json'), JSON.stringify({ ...config, updates: 1 }));
		const expected = inventory(assets);
		if (mode !== '--check-public') {
			rmSync(nativeRoot, { recursive: true, force: true });
			mkdirSync(nativeAssets, { recursive: true });
			renameSync(stageRoot, nativeRoot);
		}
		verifyFiles(nativeAssets, expected);
		console.log(`Verified ${release.version}: ${Object.keys(config.tracks).length} streamed recordings.`);
	}
}
