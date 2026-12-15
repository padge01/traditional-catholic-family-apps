import { expect, test } from 'vitest';
import { IRISH_PRAYERS } from '../irish-prayers.ts';
import { irishAfterPages, rosaryPrayer } from './irish.ts';
import { PRAYER_LINES, type PrayerId } from './script.ts';

test('Irish responses preserve the catechism text and prayer roles', () => {
	for (const id of ['ourFather', 'hailMary', 'salveRegina'] as const) {
		expect(rosaryPrayer(id, 'ga').map(line => line.text).join(' ')).toBe(IRISH_PRAYERS[id].text.replace(/\s+/g, ' '));
	}
	for (const id of ['ourFather', 'hailMary', 'creed', 'gloryBe'] as const) {
		expect(rosaryPrayer(id, 'ga').map(line => line.role)).toEqual(['V', 'R']);
	}
	expect(rosaryPrayer('sign', 'ga')[0]).toMatchObject({ language: 'ga', text: expect.stringContaining('I n-Ainim an Athar') });
	expect(rosaryPrayer('creed', 'ga')[0].text).toContain('d’aiseírig an treas lá');
	expect(rosaryPrayer('creed', 'ga')[1].text).toContain('i n-aiseirghe na colna');
});

test('the Irish Angelus fits the two TV steps and the last step ends with a single Sign of the Cross', () => {
	const pages = irishAfterPages('angelus')!;
	expect(pages).toHaveLength(2);
	expect(pages[0].map(line => line.role)).toEqual(['V', 'R', 'all', 'V', 'R', 'all', 'V', 'R', 'all']);
	expect(pages.flat().map(line => line.text).join(' ')).toBe(IRISH_PRAYERS.angelus.text.replace(/^[VR]\. /gm, '').replace(/\s+/g, ' '));
	expect(irishAfterPages('regina-caeli')).toBeUndefined();
	const last = irishAfterPages('divine-assistance')!.flat();
	expect(last.map(line => line.role)).toEqual(['V', 'R', 'all']);
	expect(last.slice(2)).toEqual(rosaryPrayer('sign', 'ga'));
});

test('the closing uses the Salve responses, then only the English collect', () => {
	expect(rosaryPrayer('closing', 'ga')).toEqual([
		{ role: 'V', language: 'ga', text: 'Guidh orrainn, a Naomh Mháthair Dé.' },
		{ role: 'R', language: 'ga', text: 'Ionas go mb’fhiú sinn toradh geallamhna Chríost d’fhághail.' },
		...rosaryPrayer('closing', 'en').slice(2)
	]);
});

test('unavailable Irish prayers remain English and the recording scripts stay intact', () => {
	expect(rosaryPrayer('fatima', 'ga')).toEqual(rosaryPrayer('fatima', 'en'));
	for (const id of Object.keys(PRAYER_LINES) as PrayerId[]) {
		for (const language of ['en', 'la'] as const) {
			expect(rosaryPrayer(id, language).map(line => line.text)).toEqual(PRAYER_LINES[id].map(line => line[language]));
		}
	}
});
