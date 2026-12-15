import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildScript, ROSARY_SETS } from '@oremus/content/rosary';
import { PUBLIC_CHANT } from '@oremus/content/chant';
import { SUNG_CUES } from '@oremus/content/sung-rosary';
import { expect, test } from 'vitest';
import { prayerAt, startForPart, timedPrayers } from './rosary-audio';

const script = buildScript(ROSARY_SETS.joyful);

test('the first usable line timestamp identifies a prayer, skipping missing and backwards cues', () => {
	const prayers = timedPrayers(script, {
		duration: 100,
		steps: { 'o:sign': [null], 'o:creed': [-1, null, 3, 5], 'o:of': [2], 'o:hm2': [10], 'o:gb': [20], 'c:salve': [120] }
	});
	expect(prayers.map((prayer) => prayer.id)).toEqual(['o:creed', 'o:hm2', 'o:gb']);
	expect(prayerAt(prayers, Number.NaN)).toBeUndefined();
	expect(prayerAt(prayers, 0)).toBeUndefined();
	expect(prayerAt(prayers, 3)).toMatchObject({ part: 'opening', start: 3, said: 0 });
	expect(prayerAt(prayers, 9.8)).toMatchObject({ part: 'opening', said: 2, label: 'Hail Mary 2 of 3' });
	expect(prayerAt(prayers, 22)?.said).toBe(3);
});

test('recording and manual jumps use the same decade and bead numbers', () => {
	const steps = Object.fromEntries(script.map((step, index) => [step.id, [index + 1]]));
	const prayers = timedPrayers(script, { duration: 100, steps });
	expect(startForPart(prayers, 'opening', 0)).toBe(0);
	expect(startForPart(prayers, 'opening', 2)).toBe(steps['o:hm2'][0]);
	for (let decade = 1; decade <= 5; decade++) {
		const part = `mystery-${decade}`;
		expect(startForPart(prayers, part, 0)).toBe(steps[`m${decade}:of`][0]);
		for (let bead = 1; bead <= 10; bead++) {
			const time = steps[`m${decade}:hm${bead}`][0];
			expect(startForPart(prayers, part, bead)).toBe(time);
			expect(prayerAt(prayers, time)).toMatchObject({ part, said: bead });
		}
		expect(prayerAt(prayers, steps[`m${decade}:gb`][0])?.said).toBe(10);
	}
	expect(prayerAt(prayers, steps['c:prayer'][0])?.part).toBe('salve');
	expect(startForPart(prayers, 'angelus', 0)).toBeUndefined();
});

test('all sung sets cover every prayer in order with distinct bead times', () => {
	for (const cues of Object.values(SUNG_CUES)) {
		const prayers = timedPrayers(script, cues);
		expect(prayers.map((prayer) => prayer.id)).toEqual(script.map((step) => step.id));
		expect(prayers.filter((prayer) => prayer.kind === 'hm')).toHaveLength(53);
		for (const prayer of prayers) expect(prayerAt(prayers, prayer.start)).toEqual(prayer);
	}
});

test('the linker advertises only installed local recordings with cues alongside the bundled tracks', () => {
	const root = mkdtempSync(join(tmpdir(), 'rosary-audio-'));
	try {
		const media = join(root, 'media');
		const audio = join(media, 'audio');
		const pub = join(root, 'public');
		function manifest() {
			const run = spawnSync(process.execPath, [join(import.meta.dirname, '../../scripts/link-audio.mjs')], {
				env: { ...process.env, OREMUS_MEDIA: media, OREMUS_PUBLIC: pub }
			});
			expect(run.status).toBe(0);
			return JSON.parse(readFileSync(join(pub, 'chant.json'), 'utf8'));
		}
		expect(manifest()).toEqual(PUBLIC_CHANT);
		mkdirSync(join(audio, 'cues'), { recursive: true });
		writeFileSync(join(audio, 'rosary.json'), '{');
		expect(manifest()).toEqual(PUBLIC_CHANT);
		const files = { joyful: 'audio/test.mp3', sorrowful: 'audio/missing.mp3', glorious: 'audio/../test.mp3' };
		writeFileSync(join(audio, 'rosary.json'), JSON.stringify({ voices: [{ id: 'reader', files }] }));
		writeFileSync(join(audio, 'test.mp3'), 'test');
		writeFileSync(join(media, 'test.mp3'), 'test');
		expect(manifest()).toEqual(PUBLIC_CHANT);
		writeFileSync(join(audio, 'cues/reader.json'), '{}');
		expect(manifest()).toEqual({ ...PUBLIC_CHANT, rosary: { reader: ['joyful'] } });
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
