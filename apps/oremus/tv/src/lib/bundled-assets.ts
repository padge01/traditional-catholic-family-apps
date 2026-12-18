/**
 * Reads Oremus's bundled content/media/initials assets on web and in Node tests.
 * Native Android TV and Apple TV builds resolve `bundled-assets.native.ts` instead.
 */

import type { FamilyPrayer } from '@oremus/content/prayers';

export const deliveredPrayer = (prayer: FamilyPrayer) => prayer;
const normalizePath = (relPath: string) => relPath.replace(/^\/+/, '');

export const rosaryCatalogPath = 'rosary-audio.json';
export const initializeDelivery = async () => {};
export const pictureUpgrade = (_uri: string): string | null => null;
export const missingAudioBytes = (): number | null => null;
export const saveAudio = async (_signal: AbortSignal, _progress: (done: number, total: number) => void) => {};

/** Returns a URI for an image, initial, or optional audio track inside Oremus's asset tree. */
export function bundledAssetUri(relPath: string): string {
	return `${process.env.EXPO_BASE_URL ?? ''}/${normalizePath(relPath)}`;
}

/** Reads a JSON file from Oremus's asset tree, returning `null` when absent. */
export async function readBundledJson(relPath: string): Promise<unknown | null> {
	const res = await fetch(bundledAssetUri(relPath));
	if (res.status === 404) return null;
	if (!res.ok) throw new Error(`Could not load ${relPath} (${res.status})`);
	return res.json();
}
