/**
 * Writes a Rosary recording's cue file from Whisper's word timestamps:
 *
 *   npx jiti scripts/rosary-align.ts <voice> <en|la> <words-dir> [--steady] [--beads]
 *
 * <words-dir> holds <voice>-joyful.json, <voice>-sorrowful.json and <voice>-glorious.json: the
 * verbose_json answers of a Whisper server (speaches on Jess) asked for word timestamps, e.g.
 *
 *   curl 127.0.0.1:8011/v1/audio/transcriptions -F file=@rosary-joyful.mp3 -F language=en \
 *     -F model=deepdml/faster-whisper-large-v3-turbo-ct2 -F response_format=verbose_json \
 *     -F 'timestamp_granularities[]=word' -o <voice>-joyful.json
 *
 * The cues go to src/lib/core/data/rosary-cues/<voice>.json, and a report of how well each set
 * aligned is printed. The recordings themselves stay in the media pack, outside git.
 *
 * --steady sets each decade's Hail Marys at a steady pace. Use it when the report shows Hail Marys of
 * very different lengths (Whisper loses a quiet congregation's responses, and then times the next
 * Hail Mary seconds out). --beads keeps only the start of each prayer, for such a recording: its
 * line times are not to be trusted, so the room follows it bead by bead and lights no line.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROSARY_SETS } from '../src/lib/core/rosary.ts';
import { alignScript, type HeardWord } from '../src/lib/core/rosaryAlign.ts';
import type { VoiceCues } from '../src/lib/core/rosaryCues.ts';
import { buildScript, type Lang } from '../src/lib/core/rosaryScript.ts';

const args = process.argv.slice(2);
const steady = args.includes('--steady');
const beads = args.includes('--beads');
const [voice, lang, dir] = args.filter((a) => !a.startsWith('--'));
if (!voice || (lang !== 'en' && lang !== 'la') || !dir) {
	console.error('usage: rosary-align.ts <voice> <en|la> <words-dir> [--steady] [--beads]');
	process.exit(1);
}

const out: VoiceCues = {};
for (const set of Object.values(ROSARY_SETS)) {
	const file = join(dir, `${voice}-${set.id}.json`);
	if (!existsSync(file)) {
		console.warn(`${set.id}: no ${file}, skipped`);
		continue;
	}
	const heard = JSON.parse(readFileSync(file, 'utf8')) as { duration: number; words: { word: string; start: number; end: number }[] };
	const words: HeardWord[] = heard.words.map((w) => ({ w: w.word, s: w.start, e: w.end }));
	const script = buildScript(set);
	const { steps, extras, report } = alignScript(script, lang as Lang, words, { steady });
	if (beads) {
		for (const id of Object.keys(steps)) {
			const first = steps[id].find((t) => t !== null) ?? null;
			steps[id] = steps[id].map((_, line) => (line === 0 ? first : null));
		}
	}
	out[set.id] = { duration: Math.round(heard.duration * 100) / 100, steps, extras, ...(beads ? { beadsOnly: true } : {}) };
	const hm = report.hailMary;
	console.log(
		`${voice} ${set.id}: ${(report.matched * 100).toFixed(1)}% of the script heard · Hail Mary ${hm.min}–${hm.max}s (median ${hm.median}s)` +
			` · ${extras.length} added passages` +
			(report.steadied ? ` · steadied by ${report.steadied.median}s (at most ${report.steadied.max}s)` : '') +
			(report.interpolated.length ? ` · interpolated: ${report.interpolated.join(' ')}` : '') +
			(report.missing.length ? ` · missing: ${report.missing.join(' ')}` : '')
	);
}

const dest = new URL(`../src/lib/core/data/rosary-cues/${voice}.json`, import.meta.url);
// One step per line: small in git, and a changed cue is a one-line diff.
const body = Object.entries(out)
	.map(([id, set]) => {
		const steps = Object.entries(set!.steps)
			.map(([step, times]) => `\t\t\t${JSON.stringify(step)}: ${JSON.stringify(times)}`)
			.join(',\n');
		const extras = (set!.extras ?? []).map((e) => `\t\t\t${JSON.stringify(e)}`).join(',\n');
		return `\t${JSON.stringify(id)}: {\n\t\t"duration": ${set!.duration},${set!.beadsOnly ? '\n\t\t"beadsOnly": true,' : ''}\n\t\t"steps": {\n${steps}\n\t\t},\n\t\t"extras": [${extras ? `\n${extras}\n\t\t` : ''}]\n\t}`;
	})
	.join(',\n');
writeFileSync(dest, `{\n${body}\n}\n`);
console.log(`wrote ${dest.pathname}`);
