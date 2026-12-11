import { readdirSync, readFileSync } from 'node:fs';
import * as v from 'valibot';
import { expect, test } from 'vitest';
import { Stories } from './schema.ts';
import { storyOf, sundayOf } from './stories.ts';

const stories = v.parse(Stories, JSON.parse(readFileSync(new URL('../data/day-stories.json', import.meta.url), 'utf8')));

test('a feast with a story of its own has it in any season', () => {
	expect(storyOf(stories, { feast: 'St. Peter Chrysologus', season: 'adventus' })).toMatch(/^St\. Peter Chrysologus was the bishop of Ravenna/);
	expect(storyOf(stories, { feast: 'St. Peter Chrysologus', season: 'postpentecosten' })).toBe(stories.feasts['St. Peter Chrysologus']);
});

test("a weekday the stories do not name yet falls back to its Sunday's story, then to its season's", () => {
	expect(sundayOf('Feria V after II Sunday of Advent')).toBe('II Sunday of Advent');
	expect(sundayOf('Saturday after II Sunday of Advent')).toBe('II Sunday of Advent');
	expect(sundayOf('Feria II after the IV Sunday of Lent')).toBe('IV Sunday of Lent');
	expect(sundayOf('Feria III after XXII Sunday after Pentecost')).toBe('XXII Sunday after Pentecost');
	expect(sundayOf('Feria IV after Septuagesima')).toBe('Septuagesima Sunday');
	expect(sundayOf('Feria V after the Ascension')).toBeUndefined();
	expect(sundayOf('Ember Wednesday of Advent')).toBeUndefined();

	const few = { seasons: { adventus: 'Advent.' }, feasts: { 'II Sunday of Advent': 'The second Sunday.' } };
	expect(storyOf(few, { feast: 'Feria V after II Sunday of Advent', season: 'adventus' })).toBe('The second Sunday.');
	expect(storyOf(few, { feast: 'Feria V after III Sunday of Advent', season: 'adventus' })).toBe('Advent.');
});

test('every day of every year in the calendar has a story of its own, so a weekday never repeats its Sunday', () => {
	const dir = new URL('../../web/public/content/calendar/', import.meta.url);
	const years = readdirSync(dir).filter((f) => f.endsWith('.json'));
	expect(years.length).toBeGreaterThan(10);
	for (const year of years) {
		const { days } = JSON.parse(readFileSync(new URL(year, dir), 'utf8')) as { days: { date: string; feast: string }[] };
		const missing = days.filter((d) => !(d.feast in stories.feasts)).map((d) => `${d.date} ${d.feast}`);
		expect(missing, year).toEqual([]);
	}
	expect(storyOf(stories, { feast: 'Feria V after II Sunday of Advent', season: 'adventus' })).not.toBe(stories.feasts['II Sunday of Advent']);
	expect(storyOf(stories, { feast: 'Ember Wednesday of Advent', season: 'adventus' })).toMatch(/Hail, full of grace/);
});

test("any other day has its season's story", () => {
	expect(storyOf(stories, { feast: 'Feria II after Ash Wednesday', season: 'quadragesimae' })).toBe(stories.seasons.quadragesimae);
	expect(storyOf(stories, { feast: 'A saint with no story yet', season: 'paschatis' })).toMatch(/^It is bright Eastertide/);
});

test('the days between the Ascension and Pentecost are still Eastertide, and the week of Pentecost is Pentecost', () => {
	expect(storyOf(stories, { feast: 'A saint with no story yet', season: 'ascensionis' })).toMatch(/went up into Heaven/);
	expect(storyOf(stories, { feast: 'A saint with no story yet', season: 'pentecostes' })).toMatch(/Holy Ghost/);
});

test('no two days tell the same story, except Pentecost and its octave', () => {
	const seen = new Map<string, string>();
	for (const [key, story] of [...Object.entries(stories.seasons), ...Object.entries(stories.feasts)]) {
		if (key === 'Pentecost Sunday') continue;
		expect(seen.get(story), `${key} repeats ${seen.get(story)}`).toBeUndefined();
		seen.set(story, key);
	}
});

test('a season the stories do not know has none', () => {
	expect(storyOf(stories, { feast: 'A day', season: 'unknown' })).toBeUndefined();
});

test('every story is a short plain paragraph', () => {
	for (const s of [...Object.values(stories.seasons), ...Object.values(stories.feasts)]) {
		expect(s.length).toBeGreaterThan(60);
		expect(s.length).toBeLessThan(260);
		expect(s).not.toMatch(/[<>{}\n]/);
	}
});
