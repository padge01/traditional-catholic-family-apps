import * as v from 'valibot';
import { IRISH_PRAYERS, prayerStanzas } from '../prayers.ts';
import type { AfterPrayer } from './after.ts';
import { PRAYER_LINES, type Lang, type PrayerId } from './script.ts';

export type RosaryLanguage = Lang | 'ga';
export type RosaryPrayerLine = { role: 'V' | 'R' | 'all'; text: string; language: RosaryLanguage };

function irish(text: string, response?: string): RosaryPrayerLine[] {
	const words = v.parse(v.pipe(v.string(), v.trim(), v.nonEmpty()), text).replace(/\s+/g, ' ');
	if (!response) return [{ role: 'all', text: words, language: 'ga' }];
	const boundary = words.indexOf(response);
	if (boundary <= 0) throw new Error(`Missing Irish response: ${response}`);
	return [
		{ role: 'V', text: words.slice(0, boundary).trim(), language: 'ga' },
		{ role: 'R', text: words.slice(boundary), language: 'ga' }
	];
}

function scriptPrayer(id: PrayerId, language: Lang): RosaryPrayerLine[] {
	return PRAYER_LINES[id].flatMap(line => line.role === 'title' ? [] : [{ role: line.role, text: line[language], language }]);
}

const prayers: Partial<Record<PrayerId, RosaryPrayerLine[]>> = {
	sign: irish('I n-Ainim an Athar, agus an Mhic, agus an Spioraid Naoimh. Amen.'),
	creed: irish(`Creidim i nDia, an t-Athair Uile-chomhachtach, Cruthuightheóir neimhe agus talmhan, agus i n-Íosa Críosd,
		a aon Mhac san, ár dTighearna, a gabhadh ó’n Spioraid Naomh, a rugadh ó Mhuire Ógh, d’fhuiling páis fé Phontius Pílait,
		do céasadh ar chrois, do fuair bás agus do h-adhlacadh, a chuaidh síos go h-ifrion, d’aiseírig an treas lá ó mharbhaibh,
		a chuaidh suas ar neamh, atá ’na shuídhe ar deasláimh Dé, an t-Athair Uile-chomhachtach. As san tiocfaidh ag tabhairt breitheamhantais ar bheóibh agus ar mharbhaíbh.
		Creidim sa Spioraid Naomh, sa Naomh Eaglais Chaitilicíghe i gcumaoine na naomh, i maitheamhnachas na bpeacaidhe,
		i n-aiseirghe na colna, agus sa bheatha shíoruidhe. Amen.`, 'Creidim sa Spioraid'),
	ourFather: irish(IRISH_PRAYERS.ourFather.text, 'Ár n-arán'),
	hailMary: irish(IRISH_PRAYERS.hailMary.text, 'A Naomh Mhuire'),
	gloryBe: irish('Glóire do’n Athair, agus do’n Mhac, agus do’n Spioraid Naomh! Mar a bhí ar dtúis, mar atá fós, agus mar a bheidh le saoghal na saoghal. Amen.', 'Mar a bhí'),
	salveRegina: irish(IRISH_PRAYERS.salveRegina.text),
	closing: [
		...irish('Guidh orrainn, a Naomh Mháthair Dé. Ionas go mb’fhiú sinn toradh geallamhna Chríost d’fhághail.', 'Ionas go'),
		...scriptPrayer('closing', 'en').filter(line => line.role === 'all')
	]
};

export function rosaryPrayer(id: PrayerId, language: RosaryLanguage): RosaryPrayerLine[] {
	return language === 'ga' ? prayers[id] ?? scriptPrayer(id, 'en') : scriptPrayer(id, language);
}

const angelus = prayerStanzas(IRISH_PRAYERS.angelus.text).map(stanza => stanza.map(({ kind, text }): RosaryPrayerLine => ({
	role: kind === 'versicle' ? 'V' : kind === 'response' ? 'R' : 'all', text, language: 'ga'
})));

const after: Partial<Record<AfterPrayer['id'], RosaryPrayerLine[][]>> = {
	angelus: [angelus.slice(0, 3).flat(), angelus.slice(3).flat()],
	'divine-assistance': [[
		...irish('Go dtugaidh Dia cabhair agus congnamh i gcómhnuighe dhúinn. Agus go dtugaidh Dia suaineas síoruídhe do na fíoraonaibh d’imthig rómhainn. Amen.', 'Agus go dtugaidh'),
		...rosaryPrayer('sign', 'ga')
	]]
};

export function irishAfterPages(id: AfterPrayer['id']) {
	return after[id];
}
