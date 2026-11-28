import { url } from '@family/web-shell/paths';

/** Family recordings exist only on the home server build. */
export const recordingsAvailable = import.meta.env.VITE_OFFLINE !== '1';

export const recordings = $state({ keys: [] as string[], loaded: false });

export async function loadRecordings(): Promise<void> {
	if (!recordingsAvailable || typeof fetch === 'undefined') return;
	try {
		const res = await fetch(url('/api/recordings'), { cache: 'no-store' });
		if (!res.ok) return;
		const body = (await res.json()) as { recordings: { key: string }[] };
		recordings.keys = body.recordings.map((r) => r.key);
		recordings.loaded = true;
	} catch {
		// No server (or offline): no recordings.
	}
}

export function hasRecording(key: string | undefined | null): boolean {
	return Boolean(key && recordings.keys.includes(key));
}

export function recordingUrl(key: string): string {
	return url(`/api/recordings?key=${encodeURIComponent(key)}`);
}

/** A key-safe slug: "St. Nicholas of Myra" → "st-nicholas-of-myra". */
export function slugKey(text: string): string {
	return text
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 80);
}
