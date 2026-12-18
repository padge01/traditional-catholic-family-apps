import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { gildedInitial, initialFiles } from './initials';
import { prayersForSeason } from './prayers';

it('ships every allowed drawing at its original pixel size', () => {
	const directory = new URL('../../web/public/initials/', import.meta.url);
	const names = readdirSync(directory);
	expect(new Set(names.map((name) => 'initials/' + name))).toEqual(initialFiles);
	for (const name of names) {
		const png = readFileSync(new URL(name, directory));
		expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([30, 30]);
	}
});

it('keeps the original spelling while matching the drawing', () => {
	for (const [text, name] of [
		['Ár', 'A-acute'], ['A\u0301r', 'A-acute'], ['É', 'E-acute'], ['í', 'I-acute'],
		['Ó', 'O-acute'], ['Ú', 'U-acute'], ['æ', 'AE'], ['Ǽ', 'AE-acute'], ['Œ', 'OE'],
		['’Sé', 'S-apostrophe'], ["'Sé", 'S-apostrophe'], ['“The', 'T']
	]) {
		const cap = gildedInitial(text)!;
		expect(cap.path).toBe(`initials/${name}.png`);
		expect(cap.original + cap.rest).toBe(text);
	}
	expect(gildedInitial('“The')?.prefix).toBe('“');
	expect(gildedInitial('’Sé')?.prefix).toBe('');
	for (const text of ['', 'Á\u0302', '℣.', '{{', 'Ç']) expect(gildedInitial(text)).toBeNull();
});

it('has a drawing for the opening letters of every family prayer in all three languages', () => {
	for (const season of ['adventus', 'paschatis']) {
		for (const prayer of prayersForSeason(season)) {
			for (const text of [prayer.en, prayer.ga?.text, prayer.la]) {
				if (!text) continue;
				const cap = gildedInitial(text)!;
				expect(initialFiles.has(cap.path)).toBe(true);
				expect(cap.original + cap.rest).toBe(text);
			}
		}
	}
});
