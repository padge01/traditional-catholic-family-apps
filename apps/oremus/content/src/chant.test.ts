import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as v from 'valibot';
import { CHANT_CREDITS, CHANT_TRACKS, ChantCatalogSchema, PUBLIC_CHANT, availableChantTracks, chantCatalog, inSeasonFirst, isSeasonalChant } from './chant';
import { isPublicSound } from './check-chant.mjs';
import { CHANT_SETS } from './chant-sets.mjs';
import built from './chant-sets.json';
import { buildScript, ROSARY_SETS } from './rosary/index';
import { isPublicRosaryVoice, PUBLIC_ROSARIES, PUBLIC_ROSARY_FILES } from './sung-rosary';

describe('chant catalog', () => {
	it('validates all defined chant tracks against the schema', () => {
		const parsed = v.parse(ChantCatalogSchema, { tracks: [...CHANT_TRACKS] });
		expect(parsed.tracks.map((t) => t.id)).toEqual(['marian-chant', 'eucharistic-chant', 'stabat-mater', 'regina-coeli']);
		const ids = new Set(parsed.tracks.map((t) => t.id));
		expect(ids.size).toBe(parsed.tracks.length);
		for (const track of parsed.tracks) {
			expect(track.file).toMatch(/^audio\/[a-z0-9-]+\.mp3$/);
		}
	});

	it('marks seasonal chant tracks for Advent, Lent, and Eastertide', () => {
		const victoria = PUBLIC_CHANT.tracks.find((t) => t.id === 'chant-victoria-alma')!;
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

	it('offers nine sets of chant, two pieces of polyphony and six shorter chants, each a checked file with a credit', () => {
		expect(PUBLIC_CHANT.tracks.map((t) => t.id)).toEqual([...CHANT_SETS.map((set) => set.id), 'chant-palestrina-salve', 'chant-victoria-alma', 'chant-ave-maria', 'chant-pater-noster',
			'chant-antiphona-et-magnificat', 'chant-deus-in-adjutorium-meum-intende', 'chant-kyrie-eleison', 'chant-oratio-de-s-v-pallotti']);
		for (const track of PUBLIC_CHANT.tracks) {
			expect(existsSync(join(import.meta.dirname, '..', track.file)), track.file).toBe(true);
			expect(track.file, track.file).toMatch(/^media\/sounds\/[a-z0-9-]+\.m4a$/);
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
		expect(inSeasonFirst(all, 'adventus').slice(0, 3).map((t) => t.id)).toEqual(['chant-set-advent', 'chant-set-o-antiphons', 'chant-victoria-alma']);
		expect(inSeasonFirst(all, 'quadragesimae').slice(0, 2).map((t) => t.id)).toEqual(['stabat-mater', 'chant-set-lent']);
		expect(inSeasonFirst(all, 'postpentecosten')).toEqual(all);
		expect(inSeasonFirst(all, null)).toEqual(all);
		expect(inSeasonFirst(all, 'paschatis')).toHaveLength(all.length);
	});

	it('offers two sung Rosaries anyone may share, each a checked file with a cue for every prayer', () => {
		expect(PUBLIC_ROSARIES.map((voice) => voice.id)).toEqual(['verbum-gloriae', 'gregorian']);
		expect(PUBLIC_ROSARY_FILES).toEqual(['media/sounds/rosary-joyful.m4a', 'media/sounds/rosary-sorrowful.m4a',
			'media/sounds/rosary-glorious.m4a', 'media/sounds/rosary-gregorian.m4a']);
		for (const file of PUBLIC_ROSARY_FILES) expect(isPublicSound(file), file).toBe(true);
		for (const voice of PUBLIC_ROSARIES) {
			for (const set of Object.values(ROSARY_SETS)) {
				const cues = voice.cues[set.id];
				for (const step of buildScript(set)) expect(cues.steps[step.id as keyof typeof cues.steps]?.[0], `${voice.id} ${step.id}`).toBeTypeOf('number');
			}
		}
		expect(isPublicRosaryVoice('gregorian')).toBe(true);
		expect(isPublicRosaryVoice('reader')).toBe(false);
	});
});
