import { describe, expect, it } from 'vitest';
import { IRISH_TEXTS, irishCredit, irishLine, type IrishKey } from './irish-prayers.ts';
import { FAMILY_PRAYERS, REGINA_CAELI, prayerReading, prayerStanzas, prayersForSeason, type FamilyPrayer } from './prayers.ts';
import {
	AFTER_ROSARY,
	IRISH_ROSARY_NOTE,
	LAMB_OF_GOD,
	LET_US_PRAY,
	LITANIES,
	LITANY_OPENING,
	ROSARY_SETS,
	afterRosary,
	buildScript,
	rosaryPrayer,
	setName,
	type AfterPrayer,
	type Bi,
	type Block,
	type Litany,
	type PrayerId
} from './rosary/index.ts';

const ga = (bis: (Bi | undefined)[]) => bis.flatMap((bi) => (bi ? [bi.ga] : [])).join('\n');
const blocks = (pages: Block[][]) => ga(pages.flat().flatMap((b) => (b.kind === 'prose' ? [b.lead, b.text] : b.lines.map((l) => l.text))));
const litanyText = (l: Litany) =>
	ga([l.title, l.resp, ...l.calls, l.versicle.v, l.versicle.r, LET_US_PRAY, l.collect]);
const afterText = (id: AfterPrayer['id'], eastertide = false) => blocks(afterRosary(1, eastertide).find((p) => p.id === id)!.pages);
const rosary = (id: PrayerId) => rosaryPrayer(id, 'ga').map((line) => line.text).join('\n');
const prayer = (id: string, list: FamilyPrayer[] = FAMILY_PRAYERS) => {
	const reading = prayerReading(list.find((p) => p.id === id)!, 'ga');
	expect(reading.language, id).toBe('ga');
	return reading.text;
};

/** Where the app shows each reviewed item in Irish: the words a family sees when Irish is chosen. */
const SHOWN: Record<IrishKey, () => string> = {
	'sign-of-the-cross-rosary': () => rosary('sign'),
	'apostles-creed-rosary': () => rosary('creed'),
	'our-father-rosary': () => rosary('ourFather'),
	'hail-mary-rosary': () => rosary('hailMary'),
	'glory-be-rosary': () => rosary('gloryBe'),
	'fatima-prayer-rosary': () => rosary('fatima'),
	'the-mysteries-set-names-and-announcements': () =>
		Object.values(ROSARY_SETS)
			.flatMap((set) => [setName(set, 'ga'), ...buildScript(set).flatMap((step) => step.lines.filter((l) => l.role === 'title').map((l) => l.ga))])
			.join('\n'),
	'hail-holy-queen-rosary': () => rosary('salveRegina'),
	'closing-prayer-rosary': () => rosary('closing'),
	'how-every-litany-opens': () => ga(LITANY_OPENING.flatMap((row) => [row.call, row.resp])),
	'litany-of-st-joseph': () => litanyText(LITANIES[0]),
	'litany-of-our-lady': () => litanyText(LITANIES[1]),
	'litany-of-the-sacred-heart': () => litanyText(LITANIES[2]),
	'litany-of-the-most-precious-blood': () => litanyText(LITANIES[3]),
	'lamb-of-god-end-of-every-litany': () => ga([LAMB_OF_GOD.call, ...LAMB_OF_GOD.resps]),
	'st-michael-the-archangel': () => afterText('st-michael') + prayer('st-michael'),
	'prayer-to-st-joseph': () => afterText('st-joseph') + prayer('st-joseph'),
	'o-lord-grant-us-priests': () => afterText('priests'),
	'the-angelus': () => afterText('angelus') + prayer('angelus'),
	'regina-caeli': () => afterText('regina-caeli', true) + prayer('angelus', prayersForSeason('paschatis')),
	'may-the-divine-assistance': () => afterText('divine-assistance'),
	'guardian-angel-family-prayers-page': () => prayer('guardian-angel'),
	'morning-offering-family-prayers-page': () => prayer('morning-offering'),
	'hail-mary-family-prayers-page': () => prayer('hail-mary'),
	'our-father-family-prayers-page': () => prayer('our-father'),
	'grace-before-meals-family-prayers-page': () => prayer('grace'),
	'grace-after-meals-family-prayers-page': () => prayer('grace-after'),
	'salve-regina-family-prayers-page': () => prayer('salve-regina'),
	'the-memorare-family-prayers-page': () => prayer('memorare'),
	'sub-tuum-praesidium-family-prayers-page': () => prayer('sub-tuum'),
	'alma-redemptoris-mater-family-prayers-page': () => prayer('alma-redemptoris'),
	'come-holy-ghost-family-prayers-page': () => prayer('come-holy-ghost'),
	'anima-christi-family-prayers-page': () => prayer('anima-christi'),
	'spiritual-communion-family-prayers-page': () => prayer('spiritual-communion'),
	'act-of-contrition-family-prayers-page': () => prayer('act-of-contrition'),
	'faith-hope-charity-family-prayers-page': () => prayer('acts-of-virtues'),
	'eternal-rest-family-prayers-page': () => prayer('eternal-rest'),
	'night-prayer-family-prayers-page': () => prayer('bedtime')
};

describe('the reviewed Irish', () => {
	it('shows every line of all 38 items in Irish where the app offers Irish', () => {
		expect(IRISH_TEXTS).toHaveLength(38);
		expect(Object.keys(SHOWN).sort()).toEqual(IRISH_TEXTS.map((item) => item.key).sort());
		for (const item of IRISH_TEXTS) {
			const shown = SHOWN[item.key]();
			for (const [en, irish] of item.rows) if (irish) expect(shown, `${item.key}: ${en}`).toContain(irish);
		}
	});

	it('gives every family prayer its Irish, in both seasons, line for line with the English', () => {
		for (const list of [prayersForSeason('adventus'), prayersForSeason('paschatis')]) {
			expect(list.map((p) => prayerReading(p, 'ga').language)).toEqual(list.map(() => 'ga'));
			for (const p of list) {
				expect(prayerReading(p, 'ga').options.map((o) => o.value), p.id).toEqual(['en', 'la', 'ga']);
				expect(prayerReading(p, 'ga').notice, p.id).toBeUndefined();
				const stanzas = (text: string) => prayerStanzas(text).map((stanza) => stanza.map((line) => line.kind));
				expect(stanzas(p.ga!.text), p.id).toEqual(stanzas(p.en));
			}
		}
		expect(REGINA_CAELI.ga?.text).toMatch(/^V\. Déan gairdeas, a Bhanríon na bhflaitheas, alleluia\./);
	});

	it('finds each line by its English, so a changed English line has no Irish until it is reviewed', () => {
		expect(irishLine('litany-of-st-joseph', 'Holy Mary,')).toBe('A Naomh-Mhuire,');
		expect(() => irishLine('litany-of-st-joseph', 'Holy Mary, Mother of God,')).toThrow(/No Irish/);
		expect(AFTER_ROSARY.stJoseph.map((p) => p.ga)[0]).toMatch(/^Is chugatsa, a Iósaef Bheannaithe,/);
	});

	it('says where each prayer’s Irish comes from, and when it is our own translation', () => {
		for (const item of IRISH_TEXTS) {
			const credit = irishCredit(item.key);
			const ours = item.rows.filter(([, irish, from]) => irish && irish !== 'Amen.' && from === 'mine').length;
			const printed = item.rows.filter(([, irish, from]) => irish && from !== 'mine').length;
			if (!printed) expect(credit, item.key).toEqual({ text: 'Irish: our own translation, as none was found in print.' });
			else {
				expect(credit.text, item.key).toContain(credit.name!);
				expect(credit.text.includes('our own translation'), item.key).toBe(ours > 0);
				if (credit.url) expect(credit.url).toMatch(/^https:\/\//);
			}
		}
		expect(irishCredit('sub-tuum-praesidium-family-prayers-page')).toEqual({
			text: 'Irish from Fr Peadar Ua Laoghaire’s catechism (1920), in modern spelling.',
			name: 'Fr Peadar Ua Laoghaire’s catechism (1920)',
			url: 'https://archive.org/details/teagasgcrosdai00ca/page/n45'
		});
	});

	it('names in the Rosary’s note every part said in our own translation', () => {
		const rosaryKeys = Object.keys(SHOWN).filter((key) => !key.endsWith('-family-prayers-page')) as IrishKey[];
		const ours = rosaryKeys.filter((key) => irishCredit(key).text.includes('our own translation'));
		expect(ours).toEqual([
			'the-mysteries-set-names-and-announcements',
			'litany-of-st-joseph',
			'litany-of-our-lady',
			'litany-of-the-sacred-heart',
			'litany-of-the-most-precious-blood',
			'o-lord-grant-us-priests'
		]);
		for (const words of ['mysteries’ names', 'St Joseph', 'Sacred Heart', 'Precious Blood', 'end of the Litany of Our Lady', 'O Lord, grant us priests']) {
			expect(IRISH_ROSARY_NOTE).toContain(words);
		}
	});

	it('reads Irish rubrics as rubrics', () => {
		const virtues = prayerStanzas(prayer('acts-of-virtues'));
		expect(virtues.map((stanza) => stanza[0])).toEqual([
			{ kind: 'label', text: 'Gníomh Creidimh:' },
			{ kind: 'label', text: 'Gníomh Dóchais:' },
			{ kind: 'label', text: 'Gníomh Carthanachta:' }
		]);
		const holyGhost = prayerStanzas(prayer('come-holy-ghost'));
		expect(holyGhost.map((stanza) => stanza[0].kind)).toEqual(['versicle', 'versicle', 'label']);
		expect(holyGhost[2][0].text).toBe('Guímis.');
	});
});
