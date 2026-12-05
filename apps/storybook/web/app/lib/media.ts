/**
 * Where the media is served from. Every path in the catalog is relative to the media folder (see content/src/schema),
 * and the folder is served at /media/ next to the app (scripts/link-media.mjs).
 */
export function mediaUrl(path: string): string {
	return `${import.meta.env.BASE_URL}media/${path.split('/').map(encodeURIComponent).join('/')}`;
}

/** The same, as a full address (the lock screen's artwork needs one). */
export function absoluteMediaUrl(path: string): string {
	return new URL(mediaUrl(path), window.location.href).href;
}
