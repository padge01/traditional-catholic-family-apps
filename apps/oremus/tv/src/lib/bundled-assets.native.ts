/**
 * Native Android TV and Apple TV reader for bundled Oremus assets (`oremus/content`, `oremus/media`,
 * `oremus/initials`, and optional local `oremus/audio` when included in a home build).
 */
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

interface OremusAssetsNativeModule {
	bundleResourceRoot?: string;
	readText(path: string): Promise<string | null>;
}

const native = requireOptionalNativeModule<OremusAssetsNativeModule>('OremusAssets');

const normalizePath = (relPath: string) => relPath.replace(/^\/+/, '');

/** Returns a native URI (`asset:///oremus/...` on Android, `file://...` bundle path on Apple TV). */
export function bundledAssetUri(relPath: string): string {
	const clean = normalizePath(relPath);
	if (Platform.OS === 'android') {
		return `asset:///oremus/${clean}`;
	}
	const root = native?.bundleResourceRoot ?? '';
	return `${root}oremus/${clean}`;
}

/** Reads a bundled JSON file directly from Android AssetManager or Apple's main app bundle. */
export async function readBundledJson(relPath: string): Promise<unknown | null> {
	if (!native) {
		throw new Error('OremusAssets native module is not linked; rebuild the native app.');
	}
	const text = await native.readText(`oremus/${normalizePath(relPath)}`);
	if (text == null) return null;
	return JSON.parse(text);
}
