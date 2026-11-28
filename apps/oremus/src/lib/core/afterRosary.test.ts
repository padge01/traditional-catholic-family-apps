import { describe, expect, it } from 'vitest';
import { afterRosary, asText, lineLabels, litanyFor, orderOfRosary } from './afterRosary.js';
import { AFTER_ROSARY, LITANIES, LITANY_OPENING } from './afterRosaryTexts.js';
import { FAMILY_PRAYERS, REGINA_CAELI } from './prayers.js';

describe('after the Rosary, in the order of the chapel card', () => {
	it('says a litany only in March, May, June, July and October', () => {
		const byMonth = Array.from({ length: 12 }, (_, i) => litanyFor(i + 1)?.id ?? '');
		expect(byMonth).toEqual(['', '', 'st-joseph', '', 'our-lady', 'sacred-heart', 'precious-blood', '', '', 'our-lady', '', '']);
	});

	it('follows the card: litany, St Michael, St Joseph, priests, Angelus, divine assistance', () => {
		expect(afterRosary(10, false).map((p) => p.id)).toEqual(['litany', 'st-michael', 'st-joseph', 'priests', 'angelus', 'divine-assistance']);
		expect(afterRosary(11, false).map((p) => p.id)).toEqual(['st-michael', 'st-joseph', 'priests', 'angelus', 'divine-assistance']);
		expect(afterRosary(5, true).map((p) => p.title)).toEqual([
			'Litany of Our Lady',
			'St Michael the Archangel',
			'Prayer to St Joseph',
			'O Lord, grant us priests',
			'Regina Caeli',
			'May the divine assistance'
		]);
	});

	it('numbers the whole Rosary for the start: eleven steps with a litany, ten without', () => {
		const october = orderOfRosary(10, false);
		expect(october).toHaveLength(11);
		expect(october[4]).toEqual({ title: 'Litany of Our Lady', note: 'because it is October' });
		expect(october[0].title).toBe('Sign of the Cross');
		expect(october.at(-1)?.title).toBe('Sign of the Cross');
		expect(orderOfRosary(12, false).map((s) => s.title)).toEqual([
			'Sign of the Cross',
			'Apostles’ Creed',
			'The five decades',
			'Hail Holy Queen',
			'St Michael the Archangel',
			'Prayer to St Joseph',
			'O Lord, grant us priests',
			'The Angelus',
			'May the divine assistance',
			'Sign of the Cross'
		]);
		expect(orderOfRosary(4, true)[7]).toEqual({ title: 'Regina Caeli', note: 'because it is Eastertide' });
	});

	it('gives every prayer its pages, with both languages on every line', () => {
		for (const eastertide of [false, true]) {
			for (const p of afterRosary(6, eastertide)) {
				if (p.litany) continue;
				expect(p.pages.length, p.id).toBeGreaterThan(0);
				for (const block of p.pages.flat()) {
					const texts = block.kind === 'prose' ? [block.text] : block.lines.map((l) => l.text);
					for (const t of texts) {
						expect(t.en.length, p.id).toBeGreaterThan(5);
						expect(t.la.length, p.id).toBeGreaterThan(5);
					}
					if (block.kind === 'prose' && block.lead && block.lead.en !== 'Let us pray.') {
						expect(block.text.en.startsWith(block.lead.en), p.id).toBe(true);
						expect(block.text.la.startsWith(block.lead.la), p.id).toBe(true);
					}
				}
			}
		}
		expect(afterRosary(1, false).find((p) => p.id === 'st-joseph')?.pages).toHaveLength(2);
		expect(afterRosary(1, false).find((p) => p.id === 'angelus')?.pages).toHaveLength(2);
	});

	it('has the litanies whole: 26, 49, 33 and 24 invocations, each ending in a comma', () => {
		expect(LITANIES.map((l) => [l.id, l.calls.length])).toEqual([
			['st-joseph', 26],
			['our-lady', 49],
			['sacred-heart', 33],
			['precious-blood', 24]
		]);
		for (const l of LITANIES) {
			for (const c of l.calls) {
				expect(c.en, l.id).toMatch(/,$/);
				expect(c.la, l.id).toMatch(/,$/);
			}
		}
		expect(LITANY_OPENING).toHaveLength(7);
		expect(LITANIES[1].calls.at(-1)?.en).toBe('Queen of peace,');
	});

	it('labels who speaks where it changes, and again after a gap', () => {
		expect(lineLabels(AFTER_ROSARY.angelus.lines)).toEqual(['Leader', 'All', '', 'Leader', 'All', '', 'Leader', 'All', '']);
		expect(lineLabels(AFTER_ROSARY.divineAssistance)).toEqual(['Leader', 'All', 'All']);
	});

	it('gives Daily Prayers the same words: the whole Prayer to St Joseph, and the Angelus with its ending', () => {
		const prayer = (id: string) => FAMILY_PRAYERS.find((p) => p.id === id)!;
		expect(prayer('st-joseph').en).toMatch(/^To thee, O blessed Joseph, do we have recourse in our tribulation/);
		expect(prayer('st-joseph').en).toMatch(/everlasting happiness in heaven\. Amen\.$/);
		expect(prayer('st-joseph').la).toContain('benígnius respícias');
		expect(prayer('angelus').en).toBe(asText(AFTER_ROSARY.angelus, 'en'));
		expect(prayer('angelus').en.split('\n').slice(0, 4)).toEqual([
			'V. The Angel of the Lord declared unto Mary.',
			'R. And she conceived of the Holy Ghost. (Hail Mary)',
			'',
			'V. Behold the handmaid of the Lord.'
		]);
		expect(prayer('angelus').la).toMatch(/Orémus\.\nGrátiam tuam.*Per eúndem Christum Dóminum nostrum\. Amen\.$/);
		expect(REGINA_CAELI.en.split('\n')).toHaveLength(9);
		expect(REGINA_CAELI.en).toMatch(/^V\. Queen of Heaven, rejoice, alleluia\.\nR\. For He whom/);
		expect(prayer('st-michael').en).toBe(AFTER_ROSARY.stMichael.en);
	});
});
