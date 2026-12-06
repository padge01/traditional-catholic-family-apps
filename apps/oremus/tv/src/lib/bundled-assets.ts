/**
 * Reads Oremus's bundled content/media/initials assets on web and in Node tests.
 * Native Android TV and Apple TV builds resolve `bundled-assets.native.ts` instead.
 */

const normalizePath = (relPath: string) => relPath.replace(/^\/+/, '');

/** Returns a URI for an image, initial, or optional audio track inside Oremus's asset tree. */
export function bundledAssetUri(relPath: string): string {
	return `/${normalizePath(relPath)}`;
}

/** Reads a JSON file from Oremus's asset tree, returning `null` when absent. */
export async function readBundledJson(relPath: string): Promise<unknown | null> {
	const res = await fetch(bundledAssetUri(relPath));
	if (res.status === 404) return null;
	if (!res.ok) throw new Error(`Could not load ${relPath} (${res.status})`);
	return res.json();
}
