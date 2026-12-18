import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, statSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { availableChantTracks, chantCatalog } from '@oremus/content/chant';

const tvRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(tvRoot, 'public');
const webPublic = join(tvRoot, '../web/public');
const SOURCES = {
	'favicon.ico': join(webPublic, 'favicon.ico'),
	'apple-touch-icon.png': join(webPublic, 'apple-touch-icon.png'),
	content: join(webPublic, 'content'),
	media: join(tvRoot, '../content/media'),
	initials: join(webPublic, 'initials')
};

mkdirSync(pub, { recursive: true });
for (const [folder, src] of Object.entries(SOURCES)) {
	const dst = join(pub, folder);
	if (!existsSync(dst) && existsSync(src)) {
		symlinkSync(relative(pub, src), dst, statSync(src).isDirectory() ? 'dir' : 'file');
	}
}

// Optional local audio folder outside git (default ~/.cache/family-tv-media/oremus/audio, overridable via OREMUS_MEDIA).
const mediaRoot = process.env.OREMUS_MEDIA || join(homedir(), '.cache', 'family-tv-media', 'oremus');
const audioSrc = resolve(mediaRoot, 'audio');
const audioDst = join(pub, 'audio');
const previous = lstatSync(audioDst, { throwIfNoEntry: false });
if (previous && !previous.isSymbolicLink()) throw new Error('Move public/audio out of the TV project before continuing.');
if (previous) unlinkSync(audioDst);
let tracks = [];
if (process.env.OREMUS_INCLUDE_LOCAL_AUDIO === '1' && existsSync(audioSrc)) {
	symlinkSync(audioSrc, audioDst, 'dir');
	tracks = availableChantTracks(readdirSync(audioSrc));
}
writeFileSync(join(pub, 'chant.json'), JSON.stringify(chantCatalog(tracks)));
const catalog = join(audioDst, 'rosary.json');
writeFileSync(join(pub, 'rosary-audio.json'), existsSync(catalog) ? readFileSync(catalog) : 'null');
