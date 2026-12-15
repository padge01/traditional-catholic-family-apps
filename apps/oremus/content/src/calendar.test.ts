import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { imageSize } from 'image-size';
import * as v from 'valibot';
import { expect, test } from 'vitest';
import { DayPictures, pictureOf } from './pictures.ts';
import { collectOf, gospelOf } from './readings.ts';
import { Mass, Pictures, Stories, Year } from './schema.ts';
import { storyOf } from './stories.ts';

const published = new URL('../../web/public/content/', import.meta.url);
const source = new URL('../data/', import.meta.url);
const read = (path: string, base = published) => JSON.parse(readFileSync(new URL(path, base), 'utf8'));
const years = Array.from({ length: 15 }, (_, index) => 2026 + index);
const calendars = years.map((year) => v.parse(Year, read(`calendar/${year}.json`)));
const days = calendars.flatMap((calendar) => calendar.days);

test('the complete US calendar covers 2026–2040, in order and without gaps or duplicate dates', () => {
	const files = readdirSync(new URL('calendar/', published)).filter((file) => file.endsWith('.json')).sort();
	expect(files).toEqual(years.map((year) => `${year}.json`));
	for (const [index, calendar] of calendars.entries()) {
		const year = years[index];
		const dates: string[] = [];
		for (let time = Date.UTC(year, 0, 1); time < Date.UTC(year + 1, 0, 1); time += 86_400_000) {
			dates.push(new Date(time).toISOString().slice(0, 10));
		}
		expect(calendar.year).toBe(year);
		expect(calendar.source).toBe('ordo.fsspx.org (civitates-foederatae)');
		expect(calendar.days.map((day) => day.date)).toEqual(dates);
		for (const file of [`ordo/${year}.json`, `ordo/${year}-la.json`]) {
			const ordo = read(file, source);
			expect(ordo.days.map((day: { date: string }) => day.date), file).toEqual(dates);
		}
	}
});

test('published stories match the source and every day reads its own feast entry without fallback', () => {
	const stories = v.parse(Stories, read('stories.json'));
	expect(stories).toEqual(read('day-stories.json', source));
	const missing = days.filter((day) => !stories.feasts[day.feast]?.trim() || storyOf(stories, day) !== stories.feasts[day.feast]);
	expect(missing.map((day) => `${day.date} ${day.feast}`)).toEqual([]);
});

test('only the recorded Ordo / Divinum Officium disagreements in CONTENT-REVIEW.md lack a Mass', () => {
	const omitted: Record<string, string[]> = {};
	for (const day of days) {
		if (day.mass === undefined) (omitted[day.feast] ??= []).push(day.date);
	}
	expect(omitted).toEqual({
		'St. Philip of Jesus': [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2035, 2036, 2037, 2038, 2039].map((year) => `${year}-02-05`),
		'Our Lady of the Seven Sorrows': [
			'2026-03-27', '2027-03-20', '2028-04-07', '2029-03-23', '2030-04-12', '2031-04-04', '2032-03-20', '2033-04-08',
			'2034-03-31', '2035-03-16', '2036-04-04', '2037-03-27', '2038-04-16', '2039-04-01', '2040-03-23'
		],
		'St. Turibius of Mogrovejo': [2026, 2027, 2028, 2029, 2032, 2033, 2034, 2035, 2037, 2039, 2040].map((year) => `${year}-04-27`),
		'St. Francis Solanus': [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2034, 2035, 2036, 2037, 2038, 2040].map((year) => `${year}-07-24`),
		'St. Pius X': ['2028-09-03', '2034-09-03'],
		'Seven Sorrows of the Blessed Virgin Mary': ['2030-09-15']
	});
});

test('the US martyrs have their own Mass only when the Ordo names them as the principal celebration', () => {
	const dates = [2028, 2029, 2030, 2033, 2034, 2035, 2039, 2040].map((year) => `${year}-09-26`);
	const linked = days.filter((day) => day.mass === '3ot9aOF_iv-o');
	expect(linked.map((day) => day.date)).toEqual(dates);
	for (const day of linked) {
		expect(day).toMatchObject({ feast: 'Sts. Isaac Jogues, Jean de Brébeuf and Companions', rank: '2', commemorations: ['Sts. Cyprian and Justina'] });
	}
	const mass = v.parse(Mass, read('missal/3ot9aOF_iv-o.json'));
	expect(mass.title).toBe('Ss. Isaaci Jogues, Joannis de Brébeuf et Sociorum Martyrum');
	expect(gospelOf(mass)?.reference).toBe('Luke 6:17-23');
	expect(collectOf(mass)?.join(' ')).toContain('John, Isaac and their companions');
	const parts = mass.masses[0].parts;
	expect(parts.find((part) => part.title === 'Lesson')?.en).toContainEqual(['r', '2 Cor. 12:11-15']);
	expect(parts.find((part) => part.title === 'Collect')?.en).toContainEqual(['r', 'Commemoration Sts. Cyprian and Justina, Martyrs']);
	expect(parts.find((part) => part.title === 'Preface')?.la[0]).toEqual(['r', 'Communis']);
});

test('every Mass resolves by content ID, every form has a Gospel or Passion, and only Good Friday lacks a Collect', () => {
	const hasCollect = new Map<string, boolean>();
	for (const file of readdirSync(new URL('missal/', published))) {
		if (!file.endsWith('.json')) continue;
		const json = readFileSync(new URL(`missal/${file}`, published), 'utf8');
		const id = createHash('sha256').update(json).digest('base64url').slice(0, 12);
		expect(file).toBe(`${id}.json`);
		const mass = v.parse(Mass, JSON.parse(json));
		expect(mass.masses.length, file).toBeGreaterThan(0);
		for (const form of mass.masses) {
			const gospel = gospelOf({ ...mass, masses: [form] });
			const label = `${file}: ${form.name}`;
			expect(gospel?.announce.trim(), label).toBeTruthy();
			expect(gospel?.reference.trim(), label).toBeTruthy();
			expect(gospel?.lines.some((line) => typeof line === 'string' && line.trim()), label).toBe(true);
		}
		hasCollect.set(id, Boolean(collectOf(mass)?.length));
	}
	const linked = days.filter((day) => day.mass !== undefined);
	expect(linked.filter((day) => !hasCollect.has(day.mass!))).toEqual([]);
	const withoutCollect = linked.filter((day) => !hasCollect.get(day.mass!));
	expect(withoutCollect).toHaveLength(15);
	expect(withoutCollect).toEqual(days.filter((day) => day.feast === 'Good Friday'));
});

test('every date in 2026–2040 has its selected picture, preserving the original dated choices', () => {
	const choices = v.parse(DayPictures, read('day-pictures.json', source));
	const pictures = v.parse(Pictures, read('pictures.json'));
	expect(pictures).toEqual(choices.pictures);
	const originals = days.filter((day) => day.date < '2029-01-01');
	expect(Object.keys(choices.days).sort()).toEqual(originals.map((day) => day.date));
	expect(originals.map((day) => day.picture)).toEqual(originals.map((day) => choices.days[day.date][0]));
	const wrong = days.filter((day) => !day.picture || day.picture !== pictureOf(choices, day) || !Object.hasOwn(pictures, day.picture));
	expect(wrong.map((day) => day.date)).toEqual([]);
	for (const picture of Object.values(pictures)) {
		const { width, height } = imageSize(readFileSync(new URL(`../media/${picture.file}`, import.meta.url)));
		expect([width, height], picture.file).toEqual([picture.w, picture.h]);
	}
});

test('the US calendar retains observances, a local title and commemorations', () => {
	expect(days.find((day) => day.date === '2026-02-18')).toMatchObject({ fast: true, abstinence: true, holyDay: false });
	expect(days.find((day) => day.date === '2026-12-08')).toMatchObject({
		feast: 'Immaculate Conception of the Blessed Virgin Mary',
		title: 'Principal Patroness of the United States',
		commemorations: ['Feria III after II Sunday of Advent'],
		rank: '1', color: 'albus', holyDay: true, fast: false, abstinence: false
	});
});

test.each([
	['2026-02-18', 'Ash Wednesday', 'Matt 6:16-21', 1],
	['2026-02-28', 'Ember Saturday of Lent', 'Matt 17:1-9', 2],
	['2026-03-29', 'Palm Sunday', 'Matt 26:36-75; 27:1-60', 1],
	['2026-04-02', 'Holy Thursday', 'Joann 13:1-15', 2],
	['2026-04-03', 'Good Friday', 'John 18. 1-40; 19. 1-42', 1],
	['2026-04-04', 'Holy Saturday', 'Matt 28:1-7', 1],
	['2026-04-05', 'Easter Sunday', 'Mark 16:1-7', 1],
	['2026-05-24', 'Pentecost Sunday', 'John 14:23-31', 1],
	['2026-11-02', 'All Souls', 'John 6:51-55', 3],
	['2026-11-29', 'I Sunday of Advent', 'Luke 21:25-33', 1],
	['2026-12-25', 'Nativity of Our Lord Jesus Christ', 'John 1:1-14', 3],
	['2028-02-29', 'Feria III after Quinquagesima', 'Luke 18:31-43', 1],
	['2034-02-05', 'Septuagesima Sunday', 'Matt 20:1-16', 1],
	['2040-12-31', 'Seventh day of the Octave of Christmas', 'Luke 2:15-20', 1]
] as const)('%s: %s has the recorded forms and Today reading', (date, feast, reference, forms) => {
	const day = days.find((day) => day.date === date);
	expect(day?.feast).toBe(feast);
	const mass = v.parse(Mass, read(`missal/${day?.mass}.json`));
	expect(mass.masses).toHaveLength(forms);
	expect(gospelOf(mass)?.reference).toBe(reference);
});
