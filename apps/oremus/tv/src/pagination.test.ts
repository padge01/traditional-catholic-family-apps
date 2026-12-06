import { describe, expect, it } from 'vitest';
import { FAMILY_PRAYERS, REGINA_CAELI } from '@oremus/content/prayers';
import { LITANIES } from '@oremus/content/rosary';
import { paginateLitany, paginateMissalLines, paginatePrayerText } from './pagination.ts';

describe('TV pagination helpers', () => {
	it('splits every Litany into 3 TV pages and shows the response only on the first invocation', () => {
		for (const litany of LITANIES) {
			const pages = paginateLitany(litany);
			expect(pages, litany.id).toHaveLength(3);
			expect(pages[0].kind).toBe('invocations');
			expect(pages[1].kind).toBe('invocations');
			expect(pages[2].kind).toBe('closing');
			if (pages[0].kind === 'invocations' && pages[1].kind === 'invocations') {
				expect(pages[0].items.length + pages[1].items.length).toBe(litany.calls.length);
				expect(pages[0].items[0].resp).toEqual(litany.resp);
				expect(pages[0].items[1]?.resp).toBeUndefined();
				expect(pages[1].items[0]?.resp).toBeUndefined();
				expect(pages[0].columns).toBe(litany.id === 'our-lady' ? 3 : 2);
			}
		}
	});

	it('splits long Missal passages into readable pages without losing any line or leaving an orphaned heading', () => {
		const heading: ['h', string] = ['h', 'Continuation of the Holy Gospel according to Matthew'];
		const longPara =
			'At that time Jesus said to His disciples: You are the salt of the earth. ' +
			'But if the salt loses its strength, what shall it be salted with? ' +
			'It is no longer of any use but to be cast out and trodden under foot by men. ' +
			'You are the light of the world. A city set on a mountain cannot be hidden. ' +
			'Neither do men light a lamp and put it under the measure, but upon the lamp-stand, so as to give light to all in the house. ' +
			'Even so let your light shine before men, in order that they may see your good works and give glory to your Father in heaven.';
		const pages = paginateMissalLines([heading, longPara], 380);
		expect(pages.length).toBeGreaterThanOrEqual(2);
		expect(pages[0][0]).toEqual(heading);
		expect(pages[0].length).toBeGreaterThan(1);
		expect(pages.flat().filter((l) => typeof l === 'string').join(' ')).toBe(longPara);
	});

	it('paginates every family prayer in English and Latin without dropping a single line', () => {
		for (const p of [...FAMILY_PRAYERS, REGINA_CAELI]) {
			const reservedRows = (p.seasonNote ? 1 : 0) + (p.note.length > 56 ? 1 : 0);
			for (const lang of ['en', 'la'] as const) {
				const pages = paginatePrayerText(p[lang], { reservedRows });
				expect(pages.length, `${p.id} (${lang})`).toBeGreaterThanOrEqual(1);
				const rebuilt = pages
					.flat()
					.map((s) => s.trim())
					.join('\n')
					.replace(/\n+/g, '\n');
				const original = p[lang].trim().replace(/\n+/g, '\n');
				expect(rebuilt, `${p.id} (${lang})`).toBe(original);
			}
		}
		// Short prayers fit on one TV page; long prayers and Regina Caeli with reserved rows paginate safely
		const guardian = FAMILY_PRAYERS.find((p) => p.id === 'guardian-angel')!;
		const virtues = FAMILY_PRAYERS.find((p) => p.id === 'acts-of-virtues')!;
		expect(paginatePrayerText(guardian.en)).toHaveLength(1);
		expect(paginatePrayerText(virtues.en).length).toBeGreaterThanOrEqual(2);
		expect(paginatePrayerText(REGINA_CAELI.en, { reservedRows: 2 }).length).toBeGreaterThanOrEqual(2);
	});
});
