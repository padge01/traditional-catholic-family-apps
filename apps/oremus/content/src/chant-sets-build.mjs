import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { aacArgs, VOICE } from './aac.mjs';
import { CHANT_SETS } from './chant-sets.mjs';

/**
 * Joins Verbum Gloriae's separate chants into the sets Oremus plays while a family prays, so one choice lasts a
 * Rosary instead of two minutes. Run from apps/oremus: `node content/src/chant-sets-build.mjs /path/to/originals`.
 * The folder holds the original Ogg (or MP3) files under the names in chant-sets.mjs. Needs FFmpeg with AudioToolbox
 * (macOS); see aac.mjs.
 */
const source = process.argv[2];
if (!source) throw new Error('Supply the folder of original Verbum Gloriae recordings.');
const rate = 48000;
const format = ['-ar', String(rate), '-ac', '1', '-f', 's16le'];
const license = 'Verbum Gloriae copyleft https://www.verbumgloriae.es/licencia-copyleft/';
/** A breath of silence between one chant and the next. */
const pause = Buffer.alloc(rate * 2 * 3);
const scratch = mkdtempSync(join(tmpdir(), 'chant-sets-'));
const built = {};

try {
	for (const set of CHANT_SETS) {
		const pcm = join(scratch, `${set.id}.pcm`);
		const output = openSync(pcm, 'w');
		let samples = 0;
		const pieces = [];
		try {
			set.pieces.forEach((piece, index) => {
				if (index) {
					writeFileSync(output, pause);
					samples += pause.length / 2;
				}
				const clip = execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', join(source, piece.file.split('/').pop()), '-map', '0:a:0', ...format, '-'], { maxBuffer: 256 * 1024 * 1024 });
				pieces.push({ title: piece.title, start: Math.round((samples / rate) * 10) / 10 });
				writeFileSync(output, clip);
				samples += clip.length / 2;
			});
		} finally {
			closeSync(output);
		}
		const file = join(import.meta.dirname, `../media/sounds/${set.id}.m4a`);
		execFileSync('ffmpeg', ['-y', '-v', 'error', ...format, '-i', pcm, ...aacArgs(VOICE),
			'-metadata', 'artist=Verbum Gloriae', '-metadata', `title=${set.label}`, '-metadata', `copyright=${license}`,
			'-metadata', `comment=Oremus set of chants from https://www.verbumgloriae.es/cantos/repertorio/: ${set.pieces.map((piece) => piece.title).join('; ')}. Joined with short pauses; mono HE-AAC. ${license}`, file]);
		built[set.id] = { duration: Math.round((samples / rate) * 10) / 10, pieces };
		console.log(set.id, built[set.id].duration, createHash('sha256').update(readFileSync(file)).digest('hex'));
	}
	writeFileSync(join(import.meta.dirname, 'chant-sets.json'), JSON.stringify(built, null, 2) + '\n');
} finally {
	rmSync(scratch, { recursive: true, force: true });
}
