import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { availableChantTracks, chantCatalog } from '@oremus/content/chant';
import { isPublicRosaryVoice } from '@oremus/content/rosary-voices';

const webRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = process.env.OREMUS_PUBLIC || join(webRoot, 'public');
const audioDst = join(pub, 'audio');
const mediaRoot = process.env.OREMUS_MEDIA || join(homedir(), '.cache', 'family-tv-media', 'oremus');
const audioSrc = join(mediaRoot, 'audio');

function availableRosaries() {
	const catalog = join(audioSrc, 'rosary.json');
	if (!existsSync(catalog)) return;
	try {
		const { voices } = JSON.parse(readFileSync(catalog, 'utf8'));
		const available = Object.create(null);
		for (const voice of voices) {
			// A voice anyone may share is offered from the public recordings, never twice.
			if (typeof voice?.id !== 'string' || !/^[\w-]+$/.test(voice.id) || isPublicRosaryVoice(voice.id)) continue;
			if (!statSync(join(audioSrc, 'cues', `${voice.id}.json`), { throwIfNoEntry: false })?.isFile()) continue;
			const sets = ['joyful', 'sorrowful', 'glorious'].filter((set) => {
				const file = voice.files?.[set];
				return typeof file === 'string' && /^audio\/[\w .-]+\.(mp3|m4a)$/i.test(file) && statSync(join(mediaRoot, file), { throwIfNoEntry: false })?.isFile();
			});
			if (sets.length) available[voice.id] = sets;
		}
		if (Object.keys(available).length) return available;
	} catch {
		return;
	}
}

mkdirSync(pub, { recursive: true });

let tracks = [];
if (existsSync(audioSrc)) {
	const destination = lstatSync(audioDst, { throwIfNoEntry: false });
	if (destination && !destination.isSymbolicLink()) throw new Error('Refusing to replace an existing audio file or directory');
	if (destination) rmSync(audioDst);
	symlinkSync(audioSrc, audioDst, 'dir');
	tracks = availableChantTracks(readdirSync(audioSrc));
} else if (lstatSync(audioDst, { throwIfNoEntry: false })?.isSymbolicLink()) {
	rmSync(audioDst, { force: true });
}

writeFileSync(join(pub, 'chant.json'), JSON.stringify({ ...chantCatalog(tracks), rosary: availableRosaries() }));
// The voices with their files, for the Expo site; the app itself leaves out any that repeat a public recording.
const voices = join(audioSrc, 'rosary.json');
writeFileSync(join(pub, 'rosary-audio.json'), existsSync(voices) ? readFileSync(voices) : 'null');
