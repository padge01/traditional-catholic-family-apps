import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PUBLIC_CHANT } from '@oremus/content/chant';
import { expect, test } from 'vitest';

test('the linker advertises only installed local recordings with cues alongside the bundled tracks', () => {
	const root = mkdtempSync(join(tmpdir(), 'rosary-audio-'));
	try {
		const media = join(root, 'media');
		const audio = join(media, 'audio');
		const pub = join(root, 'public');
		function manifest() {
			const run = spawnSync(process.execPath, [join(import.meta.dirname, 'link-audio.mjs')], {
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
