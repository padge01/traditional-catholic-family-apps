import { existsSync, mkdirSync, symlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const tvRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(tvRoot, 'public');
const webPublic = join(tvRoot, '../web/public');

mkdirSync(pub, { recursive: true });
for (const folder of ['content', 'media', 'initials']) {
	const dst = join(pub, folder);
	const src = join(webPublic, folder);
	if (!existsSync(dst) && existsSync(src)) {
		symlinkSync(relative(pub, src), dst, 'dir');
	}
}

// Optional local audio folder outside git (default ~/.cache/family-tv-media/oremus/audio, overridable via OREMUS_MEDIA).
// Public builds without a local audio folder skip this quietly and run in text-only mode.
const mediaRoot = process.env.OREMUS_MEDIA || join(homedir(), '.cache', 'family-tv-media', 'oremus');
const audioSrc = join(mediaRoot, 'audio');
const audioDst = join(pub, 'audio');
if (!existsSync(audioDst) && existsSync(audioSrc)) {
	symlinkSync(audioSrc, audioDst, 'dir');
}
