import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { aacArgs, VOICE } from './aac.mjs';

const source = process.argv[2];
if (!source) throw new Error('Supply the folder of original Verbum Gloriae Ogg recordings.');
const ordinals = ['primer', 'segundo', 'tercer', 'cuarto', 'quinto'];
const rate = 48000;
const format = ['-ar', String(rate), '-ac', '1', '-f', 's16le'];
const license = 'Verbum Gloriae copyleft https://www.verbumgloriae.es/licencia-copyleft/';
const clips = new Map();
const cues = {};
const scratch = mkdtempSync(join(tmpdir(), 'sung-rosary-'));

function render(set, adjective) {
	const pcm = join(scratch, `${set}.pcm`);
	const output = openSync(pcm, 'w');
	let samples = 0;
	const steps = {};
	function append(name, step) {
		if (step) steps[step] = [samples / rate];
		if (!clips.has(name)) {
			const input = join(source, `${name}.ogg`);
			clips.set(name, execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', input, '-map', '0:a:0', ...format, '-'], { maxBuffer: 32 * 1024 * 1024 }));
		}
		const clip = clips.get(name);
		writeFileSync(output, clip);
		samples += clip.length / 2;
	}
	try {
		append('In-nomine-Patris', 'o:sign');
		append('Credo-in-Deum', 'o:creed');
		for (let decade = 0; decade <= 5; decade++) {
			const prefix = decade ? `m${decade}` : 'o';
			if (decade) append(`Anuncio-del-${ordinals[decade - 1]}-misterio-${adjective}`, `${prefix}:of`);
			append('Pater-noster', decade ? undefined : 'o:of');
			for (let bead = 1; bead <= (decade ? 10 : 3); bead++) append('Ave-Maria', `${prefix}:hm${bead}`);
			append('Gloria-Patri', `${prefix}:gb`);
			if (decade) append('Jaculatorias');
		}
		append('Salve-Regina-del-Rosario', 'c:salve');
		steps['c:prayer'] = [steps['c:salve'][0] + 100];
		append('In-nomine-Patris');
	} finally {
		closeSync(output);
	}
	const file = join(import.meta.dirname, `../media/sounds/rosary-${set}.m4a`);
	execFileSync('ffmpeg', ['-y', '-v', 'error', ...format, '-i', pcm, ...aacArgs(VOICE),
		'-metadata', 'artist=Verbum Gloriae', '-metadata', `title=Sanctum Rosarium · ${set}`,
		'-metadata', `copyright=${license}`, '-metadata', `comment=Oremus arrangement of sung prayers from https://www.verbumgloriae.es/cantos/santo-rosario/misterios-${adjective}s/; mono HE-AAC. ${license}`, file]);
	cues[set] = { duration: samples / rate, steps };
	console.log(set, cues[set].duration, createHash('sha256').update(readFileSync(file)).digest('hex'));
}

try {
	render('joyful', 'gozoso');
	render('sorrowful', 'doloroso');
	render('glorious', 'glorioso');
	writeFileSync(join(import.meta.dirname, 'sung-rosary.json'), JSON.stringify(cues, null, 2) + '\n');
} finally {
	rmSync(scratch, { recursive: true, force: true });
}
