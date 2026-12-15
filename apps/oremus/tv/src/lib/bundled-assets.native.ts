/**
 * Native Android TV and Apple TV reader for bundled Oremus assets (`oremus/content`, `oremus/media`,
 * `oremus/initials`, and optional local `oremus/audio` when included in a home build).
 */
import { requireOptionalNativeModule } from 'expo';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { fullPicture, readDelivery, type Delivery, type Track } from './delivery';
import { revisedPrayer, type Edition } from './content-update';
import { cachedEdition, stageUpdate } from './update-cache.native';
import type { FamilyPrayer } from '@oremus/content/prayers';

interface OremusAssetsNativeModule {
	bundleResourceRoot?: string;
	readText(path: string): Promise<string | null>;
}

const native = requireOptionalNativeModule<OremusAssetsNativeModule>('OremusAssets');

const normalizePath = (relPath: string) => relPath.replace(/^\/+/, '');

export const rosaryCatalogPath = 'audio/rosary.json';

let delivery: Delivery | null = null;
let edition: Edition | undefined;
let startup: Promise<void> | undefined;
const cache = () => new Directory(Paths.cache, 'oremus-recordings');
const recording = (track: Track) => new File(cache(), `${track.sha256}.mp3`);

export function initializeDelivery() {
	return startup ??= startDelivery();
}

async function startDelivery() {
	const installed = readDelivery(await readBundledJson('delivery.json'));
	delivery = installed;
	if (!installed?.updates) {
		startup = undefined;
		return;
	}
	edition = await cachedEdition(installed).catch(() => undefined);
	delivery = edition?.delivery ?? installed;
	void stageUpdate(installed, edition?.revision).catch(() => undefined);
}

export const deliveredPrayer = (prayer: FamilyPrayer) => revisedPrayer(prayer, edition);

export function pictureUpgrade(uri: string) {
	return delivery && fullPicture(delivery.base, uri);
}

function cached(track: Track) {
	const file = recording(track);
	return file.exists && file.size === track.bytes;
}

export function missingAudioBytes() {
	if (!delivery) return null;
	return Object.values(delivery.tracks).reduce((total, track) => total + (cached(track) ? 0 : track.bytes), 0);
}

export async function saveAudio(signal: AbortSignal, progress: (done: number, total: number) => void) {
	if (!delivery) return;
	const folder = cache();
	folder.create({ idempotent: true, intermediates: true });
	const tracks = Object.entries(delivery.tracks);
	const keep = new Set(tracks.map(([, track]) => recording(track).name));
	for (const file of folder.list()) {
		if (file instanceof File && !keep.has(file.name)) file.delete();
	}
	if (Paths.availableDiskSpace < (missingAudioBytes() ?? 0)) throw new Error('Insufficient storage');
	for (const [index, [path, track]] of tracks.entries()) {
		if (signal.aborted) return;
		progress(index, tracks.length);
		if (signal.aborted) return;
		if (cached(track)) continue;
		const target = recording(track);
		const temporary = new File(folder, `${track.sha256}.part`);
		try {
			await File.downloadFileAsync(`${delivery.base}/${path}`, temporary, { signal });
			if (signal.aborted) return;
			if (temporary.size !== track.bytes || await temporary.digest('SHA-256') !== track.sha256) throw new Error('Incomplete recording');
			if (signal.aborted) return;
			if (target.exists) target.delete();
			temporary.move(target);
		} finally {
			if (temporary.uri !== target.uri && temporary.exists) temporary.delete();
		}
	}
}

/** Returns a native URI (`asset:///oremus/...` on Android, `file://...` bundle path on Apple TV). */
export function bundledAssetUri(relPath: string): string {
	const clean = normalizePath(relPath);
	if (delivery && Object.hasOwn(delivery.tracks, clean)) {
		const track = delivery.tracks[clean];
		return cached(track) ? recording(track).uri : `${delivery.base}/${clean}`;
	}
	if (Platform.OS === 'android') {
		return `asset:///oremus/${clean}`;
	}
	const root = native?.bundleResourceRoot ?? '';
	return `${root}oremus/${clean}`;
}

/** Reads a bundled JSON file directly from Android AssetManager or Apple's main app bundle. */
export async function readBundledJson(relPath: string): Promise<unknown | null> {
	const path = normalizePath(relPath);
	if (edition?.books.has(path)) return edition.books.get(path);
	if (!native) {
		throw new Error('OremusAssets native module is not linked; rebuild the native app.');
	}
	const text = await native.readText(`oremus/${path}`);
	if (text == null) return null;
	return JSON.parse(text);
}
