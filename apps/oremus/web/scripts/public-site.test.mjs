import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { PUBLIC_CHANT } from '@oremus/content/chant';
import { writeBookFixture } from '../../content/test/book-fixture.mjs';

test('public builds isolate local audio and reject unexpected or linked files', () => {
	const root = mkdtempSync(join(tmpdir(), 'oremus-site-'));
	try {
		const web = join(root, 'web');
		const stage = join(web, '.release-public');
		const media = join(root, 'content/media');
		const source = join(web, 'public');
		writeBookFixture(join(source, 'content'));
		symlinkSync(join(import.meta.dirname, '../node_modules'), join(web, 'node_modules'), 'dir');
		mkdirSync(join(source, 'initials'));
		cpSync(join(import.meta.dirname, '../../content/media/sounds'), join(media, 'sounds'), { recursive: true });
		mkdirSync(join(root, 'audio'));
		writeFileSync(join(root, 'audio/test.mp3'), 'private');
		symlinkSync(join(root, 'audio'), join(source, 'audio'), 'dir');
		writeFileSync(join(source, 'chant.json'), '{"tracks":[{}]}');
		for (const icon of ['apple-touch-icon.png', 'favicon.ico', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) writeFileSync(join(source, icon), 'icon');
		cpSync(join(import.meta.dirname, '../public/licenses'), join(source, 'licenses'), { recursive: true });
		cpSync(join(import.meta.dirname, 'public-site.mjs'), join(web, 'scripts/public-site.mjs'));
		cpSync(join(import.meta.dirname, '../base-path.ts'), join(web, 'base-path.ts'));
		const run = (mode = 'stage') => spawnSync(process.execPath, [join(web, 'scripts/public-site.mjs'), mode], { encoding: 'utf8', env: { ...process.env, OREMUS_MEDIA: root } });
		const staged = run();
		expect(staged.status, staged.stderr).toBe(0);
		expect(existsSync(join(stage, 'audio'))).toBe(false);
		expect(JSON.parse(readFileSync(join(stage, 'chant.json'), 'utf8'))).toEqual(PUBLIC_CHANT);
		expect(readFileSync(join(source, 'audio/test.mp3'), 'utf8')).toBe('private');
		const fonts = join(root, 'tv/node_modules/@expo-google-fonts/literata');
		mkdirSync(fonts, { recursive: true });
		writeFileSync(join(fonts, 'LICENSE_FONT'), 'OFL');
		const expo = join(root, 'tv/dist/preview-assets');
		const stagedExpo = run('stage-expo');
		expect(stagedExpo.status, stagedExpo.stderr).toBe(0);
		expect(existsSync(join(expo, 'audio'))).toBe(false);
		expect(readFileSync(join(expo, 'rosary-audio.json'), 'utf8')).toBe('null');
		expect(JSON.parse(readFileSync(join(expo, 'chant.json'), 'utf8'))).toEqual(PUBLIC_CHANT);
		expect(readFileSync(join(expo, 'licenses/Literata.txt'), 'utf8')).toBe('OFL');
		writeFileSync(join(media, 'test.mp3'), 'private');
		expect(run().stderr).toContain('Unexpected public file');
		rmSync(join(media, 'test.mp3'));
		symlinkSync(join(root, 'audio/test.mp3'), join(media, 'test.jpg'));
		expect(run().stderr).toContain('Unexpected public entry');
		rmSync(join(media, 'test.jpg'));
		writeFileSync(join(media, 'sounds/chant-ave-maria.m4a'), 'wrong recording');
		expect(run().stderr).toContain('Unexpected public recording');
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
