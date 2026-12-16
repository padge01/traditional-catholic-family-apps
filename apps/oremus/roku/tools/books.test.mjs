import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import test from 'node:test';
import { jesseDayForDate, JESSE_TREE } from '../../content/src/jesse-tree.ts';
import { mysteriesFor } from '../../content/src/liturgy.ts';
import { loadFullMass, PAGE_SIZE } from '../../content/src/full-mass.ts';
import { massParts } from '../../content/src/mass.ts';
import { loadOffice, HOURS } from '../../content/src/office.ts';
import { isEastertide, prayersForSeason } from '../../content/src/prayers.ts';
import { childLineFor, meditationFor, meditationText } from '../../content/src/rosary/index.ts';
import { buildRosaryPlan } from '../../tv/src/rosary-steps.ts';
import cues from '../../content/src/sung-rosary.json' with { type: 'json' };
import gregorianCues from '../../content/src/gregorian-rosary.json' with { type: 'json' };
import { PUBLIC_ROSARY_VOICES } from '../../content/src/rosary-voices.ts';

const root = '../out/channel';
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const config = read(`${root}/config.json`);
const source = config.base ? `../../tv/dist/content/${config.base.split('/').at(-1)}` : '../../web/public';
const readSource = async path => read(`${source}/${path}`);
const book = name => read(`${root}/content/${name}.json`);

test('every calendar tile, opening day, meditation and seasonal book follows the shared source', () => {
	const days = readdirSync(`${root}/content/calendar`).sort().flatMap(file => Object.values(read(`${root}/content/calendar/${file}`)));
	assert.deepEqual(days.map(day => day.date), config.dates);
	assert.equal(config.months.length, 180);
	assert.equal(days.filter(day => day.gospel != null).length, 5479);
	assert.equal(days.filter(day => day.collect != null).length, 5464);
	const texts = book('readings');
	const checked = new Set();
	for (const [index, day] of days.entries()) {
		const month = config.months[day.monthIndex];
		assert.equal(index - month.start + 1, Number(day.date.slice(-2)));
		assert.ok(index < month.start + month.count);
		assert.equal((index - month.start + month.weekday) % 7, new Date(day.date).getUTCDay());
		assert.equal(day.jesse, jesseDayForDate(day.date));
		assert.equal(day.rosary, mysteriesFor(day.date, day.season).id);
		assert.equal(day.prayerBook, isEastertide(day.season) ? 'easter' : 'ordinary');
		if (day.mass) assert.ok(texts[day.gospel].en && day.forms[day.form]);
		else assert.equal(day.gospel, undefined);
		if (day.collect != null) assert.ok(texts[day.collect].en);
		for (const [setIndex, set] of config.sets.entries()) {
			for (const [mystery, point] of day.points[setIndex].entries()) {
				assert.equal(config.meditations[point], meditationText(meditationFor(set.id, mystery, day.date)));
				assert.equal(config.meditations[day.children[setIndex][mystery]], childLineFor(set.id, mystery, day.date));
			}
		}
		if (checked.has(day.ending)) continue;
		checked.add(day.ending);
		const prayers = book(day.prayerBook);
		assert.deepEqual(prayers.map(entry => entry.en), prayersForSeason(day.season).map(prayer => prayer.en));
		assert.ok(prayers.every(entry => entry.en && entry.ga));
		const { steps } = buildRosaryPlan(Number(day.date.slice(5, 7)), isEastertide(day.season));
		const ending = book(day.ending);
		assert.deepEqual(ending.map(entry => entry.title), steps.filter(step => !step.cueId).map(step => step.label));
		assert.ok(ending.every(entry => entry.en && entry.la && entry.ga));
	}
});

test('the Roku package includes every preview but no audio, and only connected builds contain cues and hashes', () => {
	for (const name of ['ordinary', 'easter', 'jesse', ...config.sets.map(set => set.id)]) {
		for (const entry of book(name)) {
			assert.ok(existsSync(`${root}/media/${entry.art}`), entry.art);
			const size = config.sizes[entry.art];
			assert.ok(size.w > 0 && size.h > 0 && size.file === entry.art);
		}
	}
	assert.equal(book('jesse').length, 25);
	assert.equal(readdirSync(root, { recursive: true }).some(file => /\.(mp3|m4a)$/.test(file)), false);
	assert.equal(existsSync(`${root}/content/hashes.json`), !!config.base);
	assert.equal(config.root, config.base.slice(0, -17));
	assert.equal(existsSync(`${root}/content/orders.json`), !!config.base);
	assert.equal(existsSync(`${root}/content/credits.json`), !!config.base);
	if (config.base) {
		const credits = book('credits');
		assert.deepEqual(credits.map(section => section.title), ['Sung Rosary', 'Chant sets', 'Gregorian chant', 'Angelus bells', 'Source unknown']);
		for (const section of credits.slice(0, -1)) assert.match(section.en, /https:\/\//);
		assert.match(credits.at(-1).en, /Palestrina[\s\S]*Victoria/);
		const manifest = read(`${source}/manifest.json`);
		const hashes = book('hashes');
		for (const [path, file] of Object.entries(manifest.files)) {
			if (/^content\/(missal|office|full-mass)\//.test(path)) assert.equal(hashes[path], file.sha256);
		}
	}
	const steps = buildRosaryPlan(1, false).steps.filter(step => step.cueId);
	for (const { id } of config.sets) {
		const entries = book(id);
		assert.equal(entries.filter(entry => entry.intro).length, 5);
		assert.ok(entries.every(entry => entry.en && entry.la && entry.ga));
		assert.ok(entries.filter(entry => entry.intro).every(entry => /^An (Chéad|Dara|Tríú|Ceathrú|Cúigiú) Rúndiamhair/.test(entry.ga)));
		assert.equal(entries[0].en.match(/^V\. /gm).length, 1);
		assert.equal(entries.length, 68);
		assert.deepEqual(entries.map(entry => entry.at), steps.map(step => config.base ? [cues[id], gregorianCues[id]].map(voice => voice.steps[step.cueId][0]) : undefined));
	}
	assert.deepEqual(config.voices, config.base ? PUBLIC_ROSARY_VOICES.map(({ label, detail, files }) => ({ label, detail, files })) : []);
	for (const voice of config.voices) {
		for (const file of Object.values(voice.files)) assert.match(file, /^media\/sounds\/rosary-[a-z]+\.m4a$/);
	}
});

test('BrightScript remote moves through dates, menus, Rosary notes, audio cues and Back', context => {
	const fixture = mkdtempSync('../out/navigation-');
	context.after(() => rmSync(fixture, { recursive: true, force: true }));
	for (const file of ['config', 'content/calendar/2026', 'content/stories', 'content/pictures', 'content/joyful']) {
		cpSync(`${root}/${file}.json`, `${fixture}/${file}.json`);
	}
	const components = ['Reading', 'Today', 'Books', 'Navigation', 'Reader', 'Playback'].map(name => `../components/${name}.brs`);
	const output = execFileSync('brs', ['-r', fixture, ...components, 'navigation.brs'], { encoding: 'utf8' });
	assert.deepEqual(output.trim().split('\n'), [
		'2026-12-26', '2026-12-25', 'Look closely', 'Story', 'Sections', 'Calendar', 'December 2026',
		'Friday, December 25, 2026', '2026-12-24', 'Today', 'Our Father', 'Family notes', 'true', 'false',
		'Hail Mary 1 of 10', 'Play sung Rosary · Verbum Gloriae · Gregorian · Latin', 'Play sung Rosary · Gregorian Chant · Latin · Monastic Choir',
		'70', 'media/sounds/rosary-joyful.m4a', 'mp4', 'Hail Mary 1 of 10', 'pause', 'Hail Mary 2 of 10', 'stop', 'Hail Mary 1 of 10',
		'140', 'media/sounds/rosary-gregorian.m4a', 'Playing: Gregorian Chant', 'Hail Mary 2 of 10', 'Hail Mary 1 of 10', 'Today', '2026-12-24'
	]);
});

const flatten = lines => lines.map(line => Array.isArray(line) ? line.slice(1).join(' ') : line || '').join('\n').replaceAll('{{', '').replaceAll('}}', '');
const printed = parts => parts.map(part => ({ en: flatten(part.en), la: flatten(part.la) }));

test('BrightScript opens the local books and matches all Christmas forms and eight Office hours in both languages', async context => {
	const fixture = mkdtempSync('../out/books-');
	context.after(() => rmSync(fixture, { recursive: true, force: true }));
	const date = '2026-12-25';
	const day = book('calendar/2026')[date];
	const index = await readSource('content/full-mass/index.json');
	const month = await readSource('content/office/2026-12.json');
	for (const name of ['calendar/2026', 'joyful', day.ending, day.prayerBook, 'jesse', 'readings']) {
		cpSync(`${root}/content/${name}.json`, `${fixture}/books/${name}.json`);
	}
	writeFileSync(`${fixture}/books/orders.json`, JSON.stringify({ ...index, pageSize: PAGE_SIZE }));
	writeFileSync(`${fixture}/books/hashes.json`, '{}');
	const files = new Set([`missal/${day.mass}.json`, 'office/2026-12.json', ...month.common.map(name => `office/${name}.json`)]);
	for (const form of index.orders[index.dates[date]].masses) {
		for (const ref of form.parts) files.add(`full-mass/${index.pages[Math.floor(ref / PAGE_SIZE)]}.json`);
	}
	for (const file of files) cpSync(`${source}/content/${file}`, `${fixture}/content/${file}`);
	const output = execFileSync('brs', ['-r', fixture, '../components/Books.brs', '../components/OpenBook.brs', 'books.brs'],
		{ encoding: 'utf8', maxBuffer: 4_000_000 }).trim().split('\n');
	assert.equal(output.shift(), 'site/content/office/2026-12.json site/0123456789abcdef/content/office/2026-12.json');
	assert.equal(output.shift(), 'No verified Mass is linked to this date.');
	assert.match(output.shift(), /connected edition/);
	assert.match(output.shift(), /^In ainm an Athar agus an Mhic/);
	assert.equal(output.shift(), 'Divine assistance');
	assert.deepEqual(output.splice(0, 3), ['1', '2', '1']);
	const text = () => output.shift().replaceAll('\x1e', '\n');
	const entries = (bilingual = true) => Array.from({ length: Number(output.shift()) }, () => (
		bilingual ? { title: text(), en: text(), la: text() } : { title: text(), en: text() }
	));
	const readings = book('readings');
	assert.deepEqual(entries(false), [readings[day.gospel], readings[day.collect]]);
	assert.equal(output.shift(), `25. ${JESSE_TREE[24].title}`);
	assert.equal(output.shift(), prayersForSeason(day.season)[0].title);
	assert.deepEqual(output.splice(0, 2), ['true', 'true']);
	for (const mass of [await readSource(`content/missal/${day.mass}.json`), await loadFullMass(date, readSource)]) {
		for (const form of mass.masses) {
			const rows = entries();
			assert.deepEqual(rows.map(({ en, la }) => ({ en, la })), printed(massParts(form.parts)));
		}
	}
	assert.equal(output.shift(), 'true');
	for (const hour of HOURS) {
		const expected = await loadOffice(date, hour.id, readSource);
		assert.equal(text(), `${expected.title} · ${expected.rank}`);
		const rows = printed(expected.parts);
		assert.deepEqual(entries(), expected.parts.map((part, index) => ({ title: part.title, ...rows[index] })));
	}
	assert.equal(output.length, 0);
});
