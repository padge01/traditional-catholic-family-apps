import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { aacArgs, LONG_STEREO, STEREO } from './aac.mjs';

/**
 * Encodes the public recordings that are single files rather than sets: the Schola Gregoriana chants and the Angelus
 * bells from their Wikimedia Commons originals, and the three recordings whose source is unknown from the copies we
 * have (see data/recordings.md). Run from apps/oremus: `node content/src/recordings-build.mjs /path/to/originals`,
 * with the files below under the names given. Needs FFmpeg with AudioToolbox (macOS); see aac.mjs.
 */
const source = process.argv[2];
if (!source) throw new Error('Supply the folder of original recordings.');
const schola = {
	artist: 'Schola Gregoriana, Pallottine Seminary, Ołtarzew, Poland; dir. Fr Dariusz Smolarek',
	album: 'Gregorian Vespers in honour of St Vincent Pallotti',
	copyright: 'CC BY-SA 3.0 https://creativecommons.org/licenses/by-sa/3.0/'
};
const commons = (file) => `Transcoded from https://commons.wikimedia.org/wiki/File:${file} (Ogg Vorbis to HE-AAC; CC BY-SA 3.0)`;
const unknown = 'Source unknown: the copy came without tags or credits';
const RECORDINGS = [
	...[
		['Ave Maria', 'ave-maria'],
		['Pater Noster', 'pater-noster'],
		['Antiphona et Magnificat', 'antiphona-et-magnificat'],
		['Deus in adjutorium meum intende', 'deus-in-adjutorium-meum-intende'],
		['Kyrie eleison', 'kyrie-eleison'],
		['Oratio de S. V. Pallotti', 'oratio-de-s-v-pallotti']
	].map(([title, slug]) => {
		const file = `Schola_Gregoriana-${title.replaceAll(' ', '_')}.ogg`;
		return { name: `chant-${slug}`, file, settings: STEREO, tags: { title, ...schola, comment: commons(file) } };
	}),
	{
		name: 'angelus-bells', file: 'Angelusläuten_Beispiel.ogg', settings: STEREO,
		tags: { title: 'Angelus bells', artist: 'St. Mary in Lyskirchen, Cologne; recorded by Andreasdz.', copyright: schola.copyright, comment: commons('Angelusl%C3%A4uten_Beispiel.ogg') }
	},
	{ name: 'chant-palestrina-salve', file: 'palestrina-salve.mp3', settings: STEREO, tags: { title: 'Palestrina · Salve Regina', comment: unknown } },
	{ name: 'chant-victoria-alma', file: 'victoria-alma.mp3', settings: STEREO, tags: { title: 'Victoria · Alma Redemptoris Mater', comment: unknown } },
	{ name: 'rosary-gregorian', file: 'rosary-gregorian.mp3', settings: LONG_STEREO, tags: { title: 'Gregorian Rosary', comment: unknown } }
];

for (const { name, file, settings, tags } of RECORDINGS) {
	const output = join(import.meta.dirname, `../media/sounds/${name}.m4a`);
	const metadata = Object.entries(tags).flatMap(([key, value]) => ['-metadata', `${key}=${value}`]);
	execFileSync('ffmpeg', ['-y', '-v', 'error', '-xerror', '-i', join(source, file), '-map', '0:a:0', '-map_metadata', '-1', ...aacArgs(settings), ...metadata, output]);
	console.log(name, createHash('sha256').update(readFileSync(output)).digest('hex'));
}
