import { describe, expect, it } from 'vitest';
import { FAMILY_PRAYERS, REGINA_CAELI } from '@oremus/content/prayers';
import { LITANIES, LITANY_OPENING } from '@oremus/content/rosary';
import {
	CLOSING_TYPE,
	closingHeight,
	closingType,
	columnHeight,
	litanyColumns,
	paginateLitany,
	paginateMissalLines,
	paginatePrayerText
} from './pagination.ts';

describe('TV pagination helpers', () => {
	it('pages every litany so each column stays on the screen in English, Latin and Irish, then closes on one page', () => {
		for (const litany of LITANIES) {
			const pages = paginateLitany(litany);
			const calls = pages.flatMap((page) => (page.kind === 'invocations' ? page.items : []));
			expect(pages.at(-1)?.kind, litany.id).toBe('closing');
			expect(pages.slice(0, -1).every((page) => page.kind === 'invocations'), litany.id).toBe(true);
			expect(calls.map((c) => c.call), litany.id).toEqual(litany.calls);
			expect(calls[0].resp).toEqual(litany.resp);
			expect(calls.slice(1).every((c) => c.resp === undefined)).toBe(true);
			for (const [i, page] of pages.entries()) {
				if (page.kind !== 'invocations') continue;
				expect(page.includeOpening).toBe(i === 0);
				expect(page.columns).toBe(litany.id === 'our-lady' ? 3 : 2);
				const rows = page.includeOpening ? [...LITANY_OPENING, ...page.items] : page.items;
				for (const lang of ['en', 'la', 'ga'] as const) {
					const cols = litanyColumns(rows, page.columns, lang);
					expect(cols, `${litany.id} ${lang}`).toHaveLength(page.columns);
					expect(cols.flat(), `${litany.id} ${lang}`).toEqual(rows);
					for (const col of cols) expect(columnHeight(col, page.columns, lang), `${litany.id} page ${i + 1} ${lang}`).toBeLessThanOrEqual(370);
				}
			}
		}
	});

	it('sets each litany\'s closing page small enough to fit in every language, and at full size where it fits', () => {
		for (const litany of LITANIES) {
			for (const lang of ['en', 'la', 'ga'] as const) {
				const type = closingType(litany, lang);
				expect(closingHeight(litany, lang, type), `${litany.id} (${lang})`).toBeLessThanOrEqual(380);
				if (type !== CLOSING_TYPE[0]) expect(closingHeight(litany, lang, CLOSING_TYPE[0]), `${litany.id} (${lang})`).toBeGreaterThan(380);
			}
		}
		expect(LITANIES.map((litany) => closingType(litany, 'la'))).toEqual(LITANIES.map(() => CLOSING_TYPE[0]));
	});

	it('sets a litany page in columns of even height', () => {
		const ourLady = LITANIES.find((l) => l.id === 'our-lady')!;
		const page = paginateLitany(ourLady)[0];
		if (page.kind !== 'invocations') throw new Error('expected calls');
		const rows = [...LITANY_OPENING, ...page.items];
		for (const lang of ['en', 'la', 'ga'] as const) {
			const heights = litanyColumns(rows, 3, lang).map((col) => columnHeight(col, 3, lang));
			// The opening calls are long, so a split by count would leave the first column far taller than the rest.
			expect(Math.max(...heights) - Math.min(...heights), `${lang} ${heights.join('/')}`).toBeLessThanOrEqual(75);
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

	it('paginates every family prayer in English, Latin and Irish without dropping a word, overfilling a page or leaving a heading alone', () => {
		const options = { maxRows: 11, rowChars: 60, stanzaGap: 0.35 };
		const rowsOf = (line: string) => Math.max(1, Math.ceil(line.length / options.rowChars)) * 1.12;
		for (const p of [...FAMILY_PRAYERS, REGINA_CAELI]) {
			const reservedRows = (p.seasonNote ? 1 : 0) + (p.note.length > 56 ? 1 : 0);
			for (const lang of ['en', 'la', 'ga'] as const) {
				const text = lang === 'ga' ? p.ga!.text : p[lang];
				const pages = paginatePrayerText(text, { ...options, reservedRows });
				expect(pages.length, `${p.id} (${lang})`).toBeGreaterThanOrEqual(1);
				expect(pages.flat().join(' ').replace(/\s+/g, ' '), `${p.id} (${lang})`).toBe(text.trim().replace(/\s+/g, ' '));
				for (const page of pages) {
					const rows = page.reduce((sum, stanza, i) => sum + (i ? options.stanzaGap : 0) + stanza.split('\n').reduce((s, l) => s + rowsOf(l), 0), 0);
					expect(rows, `${p.id} (${lang}) ${page[0].slice(0, 30)}`).toBeLessThanOrEqual(Math.max(4, options.maxRows - reservedRows));
					expect(page.at(-1)!.split('\n').at(-1), `${p.id} (${lang})`).not.toMatch(/:$/);
				}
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
