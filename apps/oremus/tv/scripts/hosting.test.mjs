import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { manifest } from './delivery.mjs';
import { siteRules, verifyHost } from './hosting.mjs';
import { makePatch } from './prepare-update.mjs';

const origin = 'https://example.org/oremus';
const audio = 'media/sounds/rosary-joyful.m4a';
let root, updates, base, responses;

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'oremus-host-'));
	mkdirSync(join(root, 'media/sounds'), { recursive: true });
	writeFileSync(join(root, audio), '0123456789abcdefghijklmnop');
	const release = manifest(root);
	base = `${origin}/${release.version}`;
	writeFileSync(join(root, 'manifest.json'), JSON.stringify(release));
	updates = join(root, 'updates/v1', release.version);
	mkdirSync(updates, { recursive: true });
	const snapshot = { release, nativeFiles: release.files, rokuFiles: {} };
	for (const platform of ['native', 'roku']) {
		const { pointer, body } = makePatch(snapshot, snapshot, platform, 1);
		writeFileSync(join(updates, `${platform}.json`), JSON.stringify(pointer));
		writeFileSync(join(updates, `${pointer.sha256}.json`), body);
	}
	responses = new Map();
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

async function request(url, options) {
	expect(options.redirect).toBe('error');
	const path = url.startsWith(`${base}/`) ? url.slice(base.length + 1) : url.slice(origin.length + 1);
	const name = path.split('/').at(-1);
	const range = options.headers.Range;
	const override = responses.get(range ?? name);
	if (override) return override;
	const bytes = readFileSync(join(root, path));
	if (!range) return new Response(bytes, { headers: { 'Cache-Control': 'no-cache' } });
	expect(range).toBe('bytes=1-16');
	return new Response(bytes.subarray(1, 17), {
		status: 206, headers: { 'Content-Range': `bytes 1-16/${bytes.length}`, 'Content-Type': 'audio/mp4' }
	});
}

it('redirects only named audio and rewrites unrendered routes on Pages', () => {
	const rules = siteRules(base, [audio, 'content/stories.json']).trim().split('\n');
	expect(rules.shift()).toBe(`/${audio} ${base}/${audio} 302`);
	expect(rules).toContain('/office /__spa-fallback.html 200');
	expect(rules.every(rule => rule.endsWith('/__spa-fallback.html 200'))).toBe(true);
	expect(() => siteRules(base, ['../secret.m4a'])).toThrow();
	expect(() => siteRules(base, ['media/sounds/old.mp3'])).toThrow();
	expect(() => siteRules(base.replace('https:', 'http:'), [audio])).toThrow();
});

it('verifies immutable files before switching, then requires current, revalidated pointers', async () => {
	expect(await verifyHost(base, root, updates, true, request)).toBe(1);
	responses.set('native.json', new Response('{}', { headers: { 'Cache-Control': 'no-cache' } }));
	expect(await verifyHost(base, root, updates, false, request)).toBe(1);
	await expect(verifyHost(base, root, updates, true, request)).rejects.toThrow('native pointer');
	responses.clear();
	responses.set('roku.json', new Response(readFileSync(join(updates, 'roku.json'))));
	await expect(verifyHost(base, root, updates, true, request)).rejects.toThrow('roku pointer');
});

it('detects corrupt recordings, ignored ranges, wrong samples and damaged patches', async () => {
	const { sha256 } = JSON.parse(readFileSync(join(updates, 'roku.json')));
	for (const [name, response, error] of [
		['rosary-joyful.m4a', new Response('changed'), 'Bad hosted file'],
		['bytes=1-16', new Response('0123456789abcdefghijklmnop'.slice(1, 17), { status: 206, headers: { 'Content-Range': 'bytes 1-16/26', 'Content-Type': 'audio/mpeg' } }), 'Broken seeking'],
		['bytes=1-16', new Response('whole file'), 'HTTP 200'],
		['bytes=1-16', new Response('bad', { status: 206, headers: { 'Content-Range': 'bytes 1-16/26', 'Content-Type': 'audio/mp4' } }), 'Broken seeking'],
		[`${sha256}.json`, new Response('{}'), 'Damaged roku update']
	]) {
		responses.clear();
		responses.set(name, response);
		await expect(verifyHost(base, root, updates, false, request)).rejects.toThrow(error);
	}
});
