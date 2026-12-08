import { describe, expect, it } from 'vitest';
import * as v from 'valibot';
import { CHANT_TRACKS, ChantCatalogSchema, availableChantTracks, isSeasonalChant } from './chant';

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
});
