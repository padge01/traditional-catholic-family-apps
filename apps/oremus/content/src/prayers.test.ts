import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { imageSize } from 'image-size';
import { describe, expect, it } from 'vitest';
import { FAMILY_PRAYERS, PRAYER_CATEGORIES, REGINA_CAELI, isEastertide, prayerStanzas, prayersForSeason, prayersInCategory } from './prayers.ts';

const mediaDir = join(dirname(fileURLToPath(import.meta.url)), '../media');

describe('Family prayers content', () => {
	it('has unique ids, both English and Latin texts, and valid categories', () => {
		const ids = new Set(FAMILY_PRAYERS.map((p) => p.id));
		expect(ids.size).toBe(FAMILY_PRAYERS.length);
		expect(FAMILY_PRAYERS.length).toBeGreaterThanOrEqual(18);
		const validCats = new Set(PRAYER_CATEGORIES.map((c) => c.id));
		for (const p of [...FAMILY_PRAYERS, REGINA_CAELI]) {
			expect(p.title.length).toBeGreaterThan(0);
			expect(p.en.trim().length).toBeGreaterThan(20);
			expect(p.la.trim().length).toBeGreaterThan(20);
			expect(validCats.has(p.category)).toBe(true);
			if (p.also) expect(validCats.has(p.also)).toBe(true);
		}
	});

	it('replaces The Angelus with Regina Caeli only during Eastertide', () => {
		expect(isEastertide('paschatis')).toBe(true);
		expect(isEastertide('pentecostes')).toBe(true);
		expect(isEastertide('adventus')).toBe(false);

		const advent = prayersForSeason('adventus');
		expect(advent.find((p) => p.id === 'angelus')?.title).toBe('The Angelus');

		const easter = prayersForSeason('paschatis');
		expect(easter.find((p) => p.id === 'angelus')?.title).toBe('Regina Caeli');
		expect(easter.length).toBe(FAMILY_PRAYERS.length);
	});

	it('filters prayers by primary and secondary categories', () => {
		const daily = prayersInCategory(FAMILY_PRAYERS, 'daily');
		const marian = prayersInCategory(FAMILY_PRAYERS, 'marian');
		// The Angelus belongs to both Marian and Daily & Family
		expect(daily.some((p) => p.id === 'angelus')).toBe(true);
		expect(marian.some((p) => p.id === 'angelus')).toBe(true);
		expect(prayersInCategory(FAMILY_PRAYERS, 'all')).toHaveLength(FAMILY_PRAYERS.length);
	});

	it('every prayer painting exists in content/media at its recorded dimensions', () => {
		for (const p of [...FAMILY_PRAYERS, REGINA_CAELI]) {
			const file = join(mediaDir, p.art);
			expect(existsSync(file), `${p.art} missing`).toBe(true);
			const { width, height } = imageSize(readFileSync(file));
			expect([width, height], `${p.art} dimensions`).toEqual([p.w, p.h]);
		}
	});

	it('parses versicles, responses, labels, and plain lines consistently', () => {
		const angelus = FAMILY_PRAYERS.find((p) => p.id === 'angelus')!;
		const stanzas = prayerStanzas(angelus.en);
		expect(stanzas[0][0].kind).toBe('versicle');
		expect(stanzas[0][1].kind).toBe('response');
		expect(stanzas.flat().some((l) => l.kind === 'label' && l.text === 'Let us pray.')).toBe(true);

		const virtues = FAMILY_PRAYERS.find((p) => p.id === 'acts-of-virtues')!;
		expect(prayerStanzas(virtues.la)[0][0]).toEqual({ kind: 'label', text: 'Actus Fídei:' });
	});
});
