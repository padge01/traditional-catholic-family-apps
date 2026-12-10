import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { expect, test } from 'vitest';
import { Stories } from './schema.ts';
import { storyOf, sundayOf } from './stories.ts';

const stories = v.parse(Stories, JSON.parse(readFileSync(new URL('../data/day-stories.json', import.meta.url), 'utf8')));

test('a feast with a story of its own has it in any season', () => {
	expect(storyOf(stories, { feast: 'St. Peter Chrysologus', season: 'adventus' })).toMatch(/^Today we remember St\. Peter Chrysologus/);
	expect(storyOf(stories, { feast: 'St. Peter Chrysologus', season: 'postpentecosten' })).toMatch(/^Today we remember St\. Peter Chrysologus/);
});

test("a weekday that says its Sunday's Mass again tells its Sunday's story, so each week of Advent has its own", () => {
	expect(sundayOf('Feria V after II Sunday of Advent')).toBe('II Sunday of Advent');
	expect(sundayOf('Saturday after II Sunday of Advent')).toBe('II Sunday of Advent');
	expect(sundayOf('Feria II after the IV Sunday of Lent')).toBe('IV Sunday of Lent');
	expect(sundayOf('Feria III after XXII Sunday after Pentecost')).toBe('XXII Sunday after Pentecost');
	expect(sundayOf('Feria IV after Septuagesima')).toBe('Septuagesima Sunday');
	expect(sundayOf('Feria V after the Ascension')).toBeUndefined();
	expect(sundayOf('Ember Wednesday of Advent')).toBeUndefined();

	const second = storyOf(stories, { feast: 'II Sunday of Advent', season: 'adventus' });
	expect(second).toMatch(/St\. John the Baptist sent friends/);
	expect(storyOf(stories, { feast: 'Feria V after II Sunday of Advent', season: 'adventus' })).toBe(second);
	expect(storyOf(stories, { feast: 'Feria V after III Sunday of Advent', season: 'adventus' })).not.toBe(second);
	expect(storyOf(stories, { feast: 'Ember Wednesday of Advent', season: 'adventus' })).toMatch(/Hail, full of grace/);
});

test("any other day has its season's story", () => {
	expect(storyOf(stories, { feast: 'Feria II after Ash Wednesday', season: 'quadragesimae' })).toBe(stories.seasons.quadragesimae);
	expect(storyOf(stories, { feast: 'St. Leo the Great', season: 'paschatis' })).toMatch(/^It is bright Eastertide/);
});

test('the days between the Ascension and Pentecost are still Eastertide, and the week of Pentecost is Pentecost', () => {
	expect(storyOf(stories, { feast: 'Feria V after the Ascension', season: 'ascensionis' })).toMatch(/Eastertide/);
	expect(storyOf(stories, { feast: 'Thursday after Pentecost', season: 'pentecostes' })).toMatch(/Holy Ghost/);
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
