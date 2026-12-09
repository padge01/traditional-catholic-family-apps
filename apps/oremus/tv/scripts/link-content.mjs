import { existsSync, mkdirSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { availableChantTracks } from '@oremus/content/chant';

const tvRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(tvRoot, 'public');
const webPublic = join(tvRoot, '../web/public');
// The built content and the gilded initials from the website's public folder; the pictures from their source folder.
const SOURCES = { content: join(webPublic, 'content'), media: join(tvRoot, '../content/media'), initials: join(webPublic, 'initials') };

mkdirSync(pub, { recursive: true });
for (const [folder, src] of Object.entries(SOURCES)) {
	const dst = join(pub, folder);
	if (!existsSync(dst) && existsSync(src)) {
		symlinkSync(relative(pub, src), dst, 'dir');
	}
}

// Optional local audio folder outside git (default ~/.cache/family-tv-media/oremus/audio, overridable via OREMUS_MEDIA).
// Public builds without a local audio folder skip this quietly and write an empty chant manifest.
const mediaRoot = process.env.OREMUS_MEDIA || join(homedir(), '.cache', 'family-tv-media', 'oremus');
const audioSrc = join(mediaRoot, 'audio');
const audioDst = join(pub, 'audio');
let tracks = [];
if (existsSync(audioSrc)) {
	if (!existsSync(audioDst)) symlinkSync(audioSrc, audioDst, 'dir');
	tracks = availableChantTracks(readdirSync(audioSrc));
}
writeFileSync(join(pub, 'chant.json'), JSON.stringify({ tracks }));
