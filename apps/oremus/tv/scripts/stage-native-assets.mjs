/**
 * Stages Oremus's public content, media, and gilded initials into `.native-assets/oremus/` as real files
 * (using APFS clonefile on macOS when available) so Gradle and Xcode package them directly into the TV app
 * with zero server dependency.
 *
 * Local Rosary and Sacred Chant audio is excluded from public builds by default. Set `OREMUS_INCLUDE_LOCAL_AUDIO=1`
 * when building a local home APK/IPA to bundle `$OREMUS_MEDIA/audio` (default `~/.cache/family-tv-media/oremus/audio`).
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { availableChantTracks, chantCatalog } from '@oremus/content/chant';
import { checkChant, isPublicSound } from '@oremus/content/check-chant';
import { checkBooks } from '@oremus/content/check-books';
import { FAMILY_PRAYERS, prayerTextKey, REGINA_CAELI } from '@oremus/content/prayers';
import { inventory, manifest, streamConfig, validateOrigin, verifyFiles } from './delivery.mjs';

const tvRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const webPublic = join(tvRoot, '../web/public');
const notices = {
	'recordings.md': join(tvRoot, '../content/data/recordings.md'),
	'sung-rosary.json': join(tvRoot, '../content/src/sung-rosary.json'),
	'Divinum-Officium.txt': join(webPublic, 'licenses/Divinum-Officium.txt'),
	'Jacquard24.txt': join(webPublic, 'licenses/Jacquard24.txt'),
	'Oremus.txt': join(webPublic, 'licenses/Oremus.txt')
};
// The built content and the gilded initials from the website's public folder; the pictures from their source folder.
const SOURCES = { content: join(webPublic, 'content'), media: join(tvRoot, '../content/media'), initials: join(webPublic, 'initials') };
const includeLocalAudio = process.env.OREMUS_INCLUDE_LOCAL_AUDIO === '1';
const [mode, ...extra] = process.argv.slice(2);
const base = mode === '--export' ? undefined : process.env.OREMUS_CONTENT_URL;
if (extra.length || ![undefined, '--public', '--check-public', '--export'].includes(mode)) throw new Error('Unknown staging option');
if ((mode || base) && includeLocalAudio) throw new Error('Unset OREMUS_INCLUDE_LOCAL_AUDIO for a public build.');
if (base) validateOrigin(base);
const nativeAssets = join(tvRoot, '.native-assets');
const nativeRoot = join(nativeAssets, 'oremus');
const releases = join(tvRoot, 'dist/content');
if (lstatSync(nativeAssets, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error('Refusing linked .native-assets');
const packaged = mode === '--export' || Boolean(base);
if (packaged) {
	for (const path of [dirname(releases), releases]) {
		if (lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error('Refusing linked export path');
		mkdirSync(path, { recursive: true });
	}
}
const assets = packaged ? mkdtempSync(join(releases, '.staging-')) : nativeAssets;
const stageRoot = join(assets, 'oremus');
if (packaged) process.on('exit', () => rmSync(assets, { recursive: true, force: true }));

function checkPublicStage() {
	const allowed = [
		/^chant\.json$/,
		/^content\/(pictures|stories|calendar\/\d{4}|(missal|office|full-mass)\/[\w-]+)\.json$/,
		/^initials\/[A-Z]\.png$/,
		/^media\/((day|jesse-tree|prayers|rosary)\/)?[\w-]+\.jpg$/
	];
	for (const entry of readdirSync(assets, { recursive: true, withFileTypes: true })) {
		const path = relative(stageRoot, join(entry.parentPath, entry.name)).split(sep).join('/');
		if (entry.isDirectory() && (!path || /^(content|media|initials)(\/|$)/.test(path))) continue;
		if (!entry.isFile() || (!Object.hasOwn(notices, path) && !isPublicSound(path) && !allowed.some((pattern) => pattern.test(path)))) {
			throw new Error(`Unexpected public asset: ${path}`);
		}
	}
	checkChant(stageRoot);
	for (const [name, source] of Object.entries(notices)) {
		if (!readFileSync(join(stageRoot, name)).equals(readFileSync(source))) throw new Error(`Incorrect notice: ${name}`);
	}
	const pictures = JSON.parse(readFileSync(join(stageRoot, 'content/pictures.json'), 'utf8'));
	for (const { file } of Object.values(pictures)) {
		if (!/^(day\/)?[\w-]+\.jpg$/.test(file) || !existsSync(join(stageRoot, 'media', file))) throw new Error(`Missing picture: ${file}`);
	}
	for (let year = 2026; year <= 2040; year++) {
		if (!existsSync(join(stageRoot, `content/calendar/${year}.json`))) throw new Error(`Missing calendar year ${year}`);
	}
	checkBooks(stageRoot);
	console.log('Verified public Oremus native assets.');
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

if (includeLocalAudio) {
	const mediaRoot = process.env.OREMUS_MEDIA || join(homedir(), '.cache', 'family-tv-media', 'oremus');
	const audioSrc = join(mediaRoot, 'audio');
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

writeFileSync(join(stageRoot, 'chant.json'), JSON.stringify(chantCatalog(stagedChant)));
for (const [name, source] of Object.entries(notices)) {
	if (!lstatSync(source).isFile()) throw new Error(`Expected a real file: ${name}`);
	cpSync(source, join(stageRoot, name));
}
if (!includeLocalAudio) checkPublicStage();

if (packaged) {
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
		const { default: sharp } = await import('sharp');
		for (const file of Object.keys(release.files).filter(path => path.endsWith('.jpg'))) {
			const path = join(stageRoot, file);
			const thumbnail = await sharp(path).resize(400, 400, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 74 }).toBuffer();
			if (thumbnail.length < release.files[file].bytes) writeFileSync(path, thumbnail);
		}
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
