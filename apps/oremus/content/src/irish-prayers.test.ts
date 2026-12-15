import { describe, expect, it } from 'vitest';
import { FAMILY_PRAYERS, IRISH_PRAYERS, prayerReading, prayerStanzas, prayersForSeason } from './prayers.ts';

describe('Irish family prayers', () => {
	it('associates each Irish form with a prayer and its printed page', () => {
		const available = FAMILY_PRAYERS.filter((prayer) => prayer.ga);
		expect(available).toHaveLength(12);
		expect(new Set(available.map((prayer) => prayer.ga))).toEqual(new Set(Object.values(IRISH_PRAYERS)));
		for (const prayer of available) {
			const reading = prayerReading(prayer, 'ga');
			expect(reading.language).toBe('ga');
			expect(reading.text).toBe(prayer.ga?.text);
			expect(reading.irish?.citation).toContain('An Teagasg Críosdaidhe (1920)');
			expect(reading.irish?.scan).toMatch(/^https:\/\/archive\.org\/details\/teagasgcrosdai00ca\/page\/n(6|42|43|44|45)$/);
		}
	});

	it('keeps all five bedtime petitions before the litany on page 42', () => {
		const bedtime = FAMILY_PRAYERS.find((prayer) => prayer.id === 'bedtime')!;
		const reading = prayerReading(bedtime, 'ga');
		expect(reading.irish?.scan).toMatch(/\/n45$/);
		expect(prayerStanzas(reading.text)).toHaveLength(5);
		expect(reading.text).toMatch(/M’ anam go nglacair uaim, a Thiagharna Íosa\.$/);
	});

	it('does not reuse the Irish Angelus for the same id in Eastertide', () => {
		const angelus = prayersForSeason('adventus').find((prayer) => prayer.id === 'angelus')!;
		const regina = prayersForSeason('paschatis').find((prayer) => prayer.id === 'angelus')!;
		expect(prayerReading(angelus, 'ga').irish).toBe(IRISH_PRAYERS.angelus);
		const reading = prayerReading(regina, 'ga');
		expect(reading.options.map((option) => option.value)).toEqual(['en', 'la']);
		expect(reading.language).toBe('en');
		expect(reading.text).toBe(regina.en);
		expect(reading.notice).toBeTruthy();
		expect(reading.irish).toBeUndefined();
		expect(prayerReading(regina, 'la').text).toBe(regina.la);
	});

	it('distinguishes the responses and headings from prayer text', () => {
		const angelus = prayerStanzas(IRISH_PRAYERS.angelus.text);
		expect(angelus[0].map((line) => line.kind)).toEqual(['versicle', 'response', 'text']);
		expect(angelus.at(-1)?.[0]).toEqual({ kind: 'label', text: 'An Ghuídhe.' });
		expect(prayerStanzas(IRISH_PRAYERS.virtues.text).map((stanza) => stanza[0].kind)).toEqual(['label', 'label', 'label']);
	});
});
