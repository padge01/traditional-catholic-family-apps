/**
 * Links optional local Oremus audio (`$OREMUS_MEDIA/audio`, default `~/.cache/family-tv-media/oremus/audio`)
 * into `public/audio` and writes `public/chant.json` so `/chant.json` always returns HTTP 200 (an empty list on
 * public checkouts without audio, or the available sacred chant tracks when audio is present).
 */
import { existsSync, lstatSync, mkdirSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { availableChantTracks } from '@oremus/content/chant';

const webRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(webRoot, 'public');
const audioDst = join(pub, 'audio');
const mediaRoot = process.env.OREMUS_MEDIA || join(homedir(), '.cache', 'family-tv-media', 'oremus');
const audioSrc = join(mediaRoot, 'audio');

mkdirSync(pub, { recursive: true });

let tracks = [];
if (existsSync(audioSrc)) {
	if (lstatSync(audioDst, { throwIfNoEntry: false })) {
		rmSync(audioDst, { recursive: true, force: true });
	}
	symlinkSync(audioSrc, audioDst, 'dir');
	tracks = availableChantTracks(readdirSync(audioSrc));
} else if (lstatSync(audioDst, { throwIfNoEntry: false })?.isSymbolicLink()) {
	rmSync(audioDst, { force: true });
}

writeFileSync(join(pub, 'chant.json'), JSON.stringify({ tracks }));
