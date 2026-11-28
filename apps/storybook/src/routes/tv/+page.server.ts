import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { booksDir } from '#lib/server/books.js';

/** The Downloader page for Fire TV and Android TV: served by the home server only, never prerendered. */
export const prerender = false;

const APKS = [
	{ file: 'storybook.apk', name: 'Storybook (Offline)', desc: 'Read-aloud classic picture books, Bible Stories & calm classical music' },
	{ file: 'bible-in-pictures.apk', name: 'Bible in Pictures (Offline)', desc: '240 Schnorr woodcuts, Douay-Rheims verses & guided human read-aloud Favorites' }
];

export const load = ({ setHeaders }) => {
	setHeaders({ 'cache-control': 'no-cache' });
	const tvDir = join(booksDir(), '_tv');
	return {
		apps: APKS.map((a) => {
			const p = join(tvDir, a.file);
			const ok = existsSync(p);
			const bytes = ok ? statSync(p).size : 0;
			const size = !ok ? 'Not uploaded yet' : bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
			return { ...a, ok, size };
		})
	};
};
