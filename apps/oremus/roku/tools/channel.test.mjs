import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { makePatch } from '../../tv/scripts/prepare-update.mjs';
import test from 'node:test';
import { storyOf } from '../../content/src/stories.ts';
import { PUBLIC_CHANT } from '../../content/src/chant.ts';
import { contentUrl } from './stage.mjs';

test('BrightScript accepts the publisher format, falls back to packaged books and rejects mismatches', context => {
	const fixture = mkdtempSync('../out/update-');
	context.after(() => rmSync(fixture, { recursive: true, force: true }));
	mkdirSync(`${fixture}/content`);
	cpSync('../out/channel/content/ordinary.json', `${fixture}/content/ordinary.json`);
	cpSync('../out/channel/content/calendar/2026.json', `${fixture}/content/calendar/2026.json`);
	writeFileSync(`${fixture}/content/stories.json`, JSON.stringify({ seasons: { test: 'Éire' }, feasts: {} }));
	const from = { release: { version: '0123456789abcdef' }, rokuFiles: { 'content/stories.json': { sha256: 'old' } } };
	const to = { release: { version: 'fedcba9876543210' }, roku: fixture, rokuFiles: { 'content/stories.json': { sha256: 'changed' } } };
	const { pointer, body } = makePatch(from, to, 'roku', 3);
	rmSync(`${fixture}/content/stories.json`);
	writeFileSync(`${fixture}/pointer.json`, JSON.stringify(pointer));
	writeFileSync(`${fixture}/body.json`, body);
	writeFileSync(`${fixture}/bad.json`, body.replace('content/stories.json', '../script.brs'));
	const output = execFileSync('brs', ['-r', fixture, '../components/UpdateFormat.brs', '../components/Packaged.brs', 'updates.brs'], { encoding: 'utf8' });
	assert.deepEqual(output.trim().split('\n'), ['true', 'false', 'false', to.release.version, 'Éire', 'Guardian Angel', 'true', 'true', 'true', 'true', 'false', 'false', 'true']);
});

test('accepts an offline or versioned HTTPS base only', () => {
	assert.equal(contentUrl(''), '');
	const base = 'https://example.org/oremus/0123456789abcdef';
	assert.equal(contentUrl(base), base);
	for (const value of [base.replace('https:', 'http:'), 'https://example.org/v1', `${base}?key=value`, `${base}/`]) {
		assert.throws(() => contentUrl(value));
	}
});

test('the packaged calendar and recordings are complete for the selected edition', () => {
	const config = JSON.parse(readFileSync('../out/channel/config.json', 'utf8'));
	assert.equal(new Set(config.dates).size, 5479);
	assert.equal(config.tracks.length, config.base ? PUBLIC_CHANT.tracks.length : 0);
	for (const track of config.tracks) assert.match(track.file, /^media\/sounds\/chant-[a-z0-9-]+\.m4a$/);
});

test('BrightScript reads the staged stories, colour and calendar boundaries', (context) => {
	const read = (file) => JSON.parse(readFileSync(`../out/channel/content/${file}.json`, 'utf8'));
	const stories = read('stories');
	const days = read('calendar/2026');
	const fixture = mkdtempSync('../out/test-');
	context.after(() => rmSync(fixture, { recursive: true, force: true }));
	for (const file of ['config.json', 'content/stories.json', 'content/calendar/2026.json']) {
		cpSync(`../out/channel/${file}`, `${fixture}/channel/${file}`);
	}
	const output = execFileSync('brs', ['-r', fixture, '../components/Reading.brs', 'reading.brs'], { encoding: 'utf8' });
	assert.deepEqual(output.trim().split('\n'), [
		...['2026-01-01', '2026-01-02', '2026-01-19', '2026-12-25'].map((iso) => storyOf(stories, days[iso])),
		'First class · White · US Holy Day of Obligation', '2028-03-01', '2027-01-01'
	]);
});
