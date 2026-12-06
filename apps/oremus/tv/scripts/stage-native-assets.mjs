/**
 * Stages Oremus's public content, media, and gilded initials into `.native-assets/oremus/` as real files
 * (using APFS clonefile on macOS when available) so Gradle and Xcode package them directly into the TV app
 * with zero server dependency.
 *
 * Home-only Rosary audio is excluded from public builds by default. Set `OREMUS_INCLUDE_LOCAL_AUDIO=1` when
 * building a local home APK/IPA to bundle `$OREMUS_MEDIA/audio` (default `~/.cache/family-tv-media/oremus/audio`).
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const tvRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const webPublic = join(tvRoot, '../web/public');
const stageRoot = join(tvRoot, '.native-assets', 'oremus');

function copyTree(src, dst) {
	if (process.platform === 'darwin') {
		try {
			execFileSync('cp', ['-cR', src, dst], { stdio: 'ignore' });
			return;
		} catch {
			// Fall back to regular copy across filesystems.
		}
	}
	cpSync(src, dst, { recursive: true, dereference: true });
}

rmSync(stageRoot, { recursive: true, force: true });
mkdirSync(stageRoot, { recursive: true });

for (const folder of ['content', 'media', 'initials']) {
	const src = join(webPublic, folder);
	if (!existsSync(src)) {
		throw new Error(`Missing ${src}. Run \`pnpm oremus:content\` before staging native TV assets.`);
	}
	copyTree(src, join(stageRoot, folder));
}

if (process.env.OREMUS_INCLUDE_LOCAL_AUDIO === '1') {
	const mediaRoot = process.env.OREMUS_MEDIA || join(homedir(), '.cache', 'family-tv-media', 'oremus');
	const audioSrc = join(mediaRoot, 'audio');
	if (existsSync(audioSrc)) {
		copyTree(audioSrc, join(stageRoot, 'audio'));
		console.log(`Staged Oremus native assets (+ local audio) → ${stageRoot}`);
	} else {
		console.warn(`OREMUS_INCLUDE_LOCAL_AUDIO=1 set, but ${audioSrc} does not exist; continuing without audio.`);
	}
} else {
	console.log(`Staged public Oremus native assets → ${stageRoot}`);
}
