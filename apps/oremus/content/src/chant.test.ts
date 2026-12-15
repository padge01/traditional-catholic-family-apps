import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as v from 'valibot';
import { CHANT_CREDITS, CHANT_TRACKS, ChantCatalogSchema, PUBLIC_CHANT, availableChantTracks, chantCatalog, inSeasonFirst, isSeasonalChant } from './chant';
import { isPublicSound } from './check-chant.mjs';
import { CHANT_SETS } from './chant-sets.mjs';
import built from './chant-sets.json';

describe('chant catalog', () => {
	it('validates all defined chant tracks against the schema', () => {
		const parsed = v.parse(ChantCatalogSchema, { tracks: [...CHANT_TRACKS] });
		expect(parsed.tracks).toHaveLength(6);
		const ids = new Set(parsed.tracks.map((t) => t.id));
		expect(ids.size).toBe(parsed.tracks.length);
		for (const track of parsed.tracks) {
			expect(track.file).toMatch(/^audio\/[a-z0-9-]+\.mp3$/);
		}
	});

	it('marks seasonal chant tracks for Advent, Lent, and Eastertide', () => {
		const victoria = CHANT_TRACKS.find((t) => t.id === 'victoria-alma')!;
		const stabat = CHANT_TRACKS.find((t) => t.id === 'stabat-mater')!;
		const regina = CHANT_TRACKS.find((t) => t.id === 'regina-coeli')!;
		const marian = CHANT_TRACKS.find((t) => t.id === 'marian-chant')!;

		expect(isSeasonalChant(victoria, 'adventus')).toBe(true);
		expect(isSeasonalChant(victoria, 'nativitatis')).toBe(true);
		expect(isSeasonalChant(victoria, 'quadragesimae')).toBe(false);

		expect(isSeasonalChant(stabat, 'quadragesimae')).toBe(true);
		expect(isSeasonalChant(stabat, 'passionis')).toBe(true);
		expect(isSeasonalChant(stabat, 'paschatis')).toBe(false);

		expect(isSeasonalChant(regina, 'paschatis')).toBe(true);
		expect(isSeasonalChant(regina, 'pentecostes')).toBe(true);
		expect(isSeasonalChant(regina, 'adventus')).toBe(false);

		expect(isSeasonalChant(marian, 'adventus')).toBe(false);
		expect(isSeasonalChant(victoria, null)).toBe(false);
	});

	it('filters available tracks cleanly by filenames present on disk', () => {
		expect(availableChantTracks([])).toEqual([]);
		const partial = availableChantTracks(['marian-chant.mp3', 'regina-coeli.mp3', 'unrelated.mp3']);
		expect(partial.map((t) => t.id)).toEqual(['marian-chant', 'regina-coeli']);
	});

	it('offers nine sets of chant and six shorter ones, each a checked file with a credit', () => {
		expect(PUBLIC_CHANT.tracks.map((t) => t.id)).toEqual([...CHANT_SETS.map((set) => set.id), 'chant-ave-maria', 'chant-pater-noster',
			'chant-antiphona-et-magnificat', 'chant-deus-in-adjutorium-meum-intende', 'chant-kyrie-eleison', 'chant-oratio-de-s-v-pallotti']);
		for (const track of PUBLIC_CHANT.tracks) {
			expect(existsSync(join(import.meta.dirname, '..', track.file)), track.file).toBe(true);
			expect(isPublicSound(track.file), track.file).toBe(true);
			expect(CHANT_CREDITS[track.source!]).toBeTruthy();
		}
	});

	it('names each set as it was built, long enough to pray a decade or more by', () => {
		for (const set of CHANT_SETS) {
			const track = PUBLIC_CHANT.tracks.find((t) => t.id === set.id)!;
			expect(track.label).toBe(set.label);
			expect(track.source).toBe('verbum-gloriae');
			const made = (built as Record<string, { duration: number; pieces: { title: string; start: number }[] }>)[set.id];
			expect(made.pieces.map((piece) => piece.title)).toEqual(set.pieces.map((piece) => piece.title));
			expect(made.duration).toBeGreaterThan(9 * 60);
		}
	});

	it('keeps a home\'s own recordings and adds the ones anyone may share', () => {
		expect(chantCatalog([])).toBe(PUBLIC_CHANT);
		const home = availableChantTracks(['marian-chant.mp3']);
		expect(chantCatalog(home).tracks.map((t) => t.id)).toEqual(['marian-chant', ...PUBLIC_CHANT.tracks.map((t) => t.id)]);
	});

	it('puts the season\'s own chant first and leaves the rest in order', () => {
		const all = chantCatalog([...CHANT_TRACKS]).tracks;
		expect(inSeasonFirst(all, 'adventus').slice(0, 3).map((t) => t.id)).toEqual(['victoria-alma', 'chant-set-advent', 'chant-set-o-antiphons']);
		expect(inSeasonFirst(all, 'quadragesimae').slice(0, 2).map((t) => t.id)).toEqual(['stabat-mater', 'chant-set-lent']);
		expect(inSeasonFirst(all, 'postpentecosten')).toEqual(all);
		expect(inSeasonFirst(all, null)).toEqual(all);
		expect(inSeasonFirst(all, 'paschatis')).toHaveLength(all.length);
	});
});
