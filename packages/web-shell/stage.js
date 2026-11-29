/**
 * Stages an app's static build and its media into a folder, for the shells that bundle it
 * (packages/android-shell, packages/desktop-shell). Reads the app's family-app.json:
 *
 *   "bundle": {
 *     "exclude": ["books"],                       // top-level names in build-offline/ to leave out
 *     "media": [{ "env": "STORYBOOK_MEDIA", "default": "~/.cache/…", "to": "media", "exclude": ["_tv"],
 *                 "compact": { "speech": 18 } }]  // optional: see compact.js; used by shells that ask for it
 *   }
 *
 * Media live outside git; each folder comes from its environment variable or the default path,
 * and is skipped with a warning when missing.
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import { compactMedia } from './compact.js';

/** The app's family-app.json. */
export function readApp(appDir) {
	return JSON.parse(readFileSync(join(appDir, 'family-app.json'), 'utf8'));
}

/**
 * Runs the app's static build (npm run build:offline) and copies it and its media into `dest`.
 * With `compact`, a media folder that has "compact" settings is bundled as its smaller copy.
 */
export async function stageWeb(appDir, dest, { build = true, compact = false } = {}) {
	const app = readApp(appDir);
	if (build) execFileSync('npm', ['run', 'build:offline'], { cwd: appDir, stdio: 'inherit' });
	copy(join(appDir, 'build-offline'), dest, app.bundle?.exclude ?? []);
	for (const m of app.bundle?.media ?? []) {
		const from = expandHome(process.env[m.env] ?? m.default);
		if (!existsSync(from)) {
			console.warn(`[stage] media not found at ${from} (set ${m.env}); bundling without it`);
			continue;
		}
		const smaller = compact && m.compact ? await compactMedia(from, m.compact, m.exclude ?? []) : from;
		copy(smaller, join(dest, m.to), m.exclude ?? []);
	}
	return app;
}

export function expandHome(p) {
	return p.startsWith('~/') ? join(homedir(), p.slice(2)) : p;
}

function copy(from, to, exclude) {
	cpSync(from, to, { recursive: true, dereference: true, filter: (src) => !exclude.includes(basename(src)) });
}
