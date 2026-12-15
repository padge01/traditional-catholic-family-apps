import { expect, test } from 'vitest';
import { afterRosary } from './after.ts';
import { LAMB_OF_GOD, LITANIES, LITANY_OPENING } from './after-texts.ts';
import { rosaryPrayer, setName } from './irish.ts';
import { ROSARY_SETS } from './mysteries.ts';
import { PRAYER_LINES, buildScript, type PrayerId } from './script.ts';

test('every Rosary prayer has its Irish, said by the same voices as the English', () => {
	for (const id of Object.keys(PRAYER_LINES) as PrayerId[]) {
		const irish = rosaryPrayer(id, 'ga');
		expect(irish.map((line) => line.role), id).toEqual(rosaryPrayer(id, 'en').map((line) => line.role));
		expect(irish.every((line) => line.language === 'ga' && line.text.length > 0), id).toBe(true);
	}
	expect(rosaryPrayer('hailMary', 'ga').map((line) => line.text)).toEqual([
		'’Sé do bheatha, a Mhuire, atá lán de ghrásta. Tá an Tiarna leat.',
		'Is beannaithe thú idir mhná, agus is beannaithe toradh do bhroinne, Íosa.',
		'A Naomh-Mhuire, a Mháthair Dé,',
		'guigh orainn, na peacaigh, anois agus ar uair ár mbáis. Amen.'
	]);
});

test('the English and Latin recording scripts are untouched by the Irish', () => {
	for (const id of Object.keys(PRAYER_LINES) as PrayerId[]) {
		for (const language of ['en', 'la'] as const) {
			expect(rosaryPrayer(id, language).map((line) => line.text)).toEqual(PRAYER_LINES[id].filter((l) => l.role !== 'title').map((line) => line[language]));
		}
	}
});

test('each mystery is announced in Irish, and each set is named', () => {
	expect(Object.values(ROSARY_SETS).map((set) => setName(set, 'ga'))).toEqual(['Na Rúndiamhra Sólásacha', 'Na Rúndiamhra Dólásacha', 'Na Rúndiamhra Glórmhara']);
	expect(setName(ROSARY_SETS.joyful, 'la')).toBe('The Joyful Mysteries');
	const announced = buildScript(ROSARY_SETS.sorrowful).flatMap((step) => step.lines.filter((line) => line.role === 'title').map((line) => line.ga));
	expect(announced).toEqual([
		'An Chéad Rúndiamhair Dhólásach: An tAllas Fola sa Ghairdín',
		'An Dara Rúndiamhair Dhólásach: An Sciúrsáil ag an bPiléar',
		'An Tríú Rúndiamhair Dhólásach: An Corónú le Deilgne',
		'An Ceathrú Rúndiamhair Dhólásach: Iompar na Croise',
		'An Cúigiú Rúndiamhair Dhólásach: An Céasadh'
	]);
});

test('every line said after the Rosary has its Irish, the litanies whole', () => {
	for (const eastertide of [false, true]) {
		for (const prayer of afterRosary(6, eastertide)) {
			for (const block of prayer.pages.flat()) {
				for (const bi of block.kind === 'prose' ? [block.text, ...(block.lead ? [block.lead] : [])] : block.lines.map((l) => l.text)) {
					expect(bi.ga.length, prayer.id).toBeGreaterThan(5);
				}
			}
		}
	}
	for (const litany of LITANIES) {
		for (const bi of [litany.title, litany.resp, ...litany.calls, litany.versicle.v, litany.versicle.r, litany.collect]) expect(bi.ga, litany.id).not.toBe('');
		expect(litany.calls.every((call) => call.ga.endsWith(',')), litany.id).toBe(true);
	}
	expect(LITANIES.map((litany) => litany.resp.ga)).toEqual(['guigh orainn.', 'guigh orainn.', 'déan trócaire orainn.', 'slánaigh sinn.']);
	expect(LITANY_OPENING[0]).toMatchObject({ call: { ga: 'A Thiarna, déan trócaire orainn.' }, resp: { ga: 'A Chríost, déan trócaire orainn.' } });
	expect(LAMB_OF_GOD.resps.map((resp) => resp.ga)).toEqual(['ná daor sinn, a Thiarna.', 'deonaigh éisteacht linn, a Thiarna.', 'déan trócaire orainn, a Thiarna.']);
});
