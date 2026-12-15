/**
 * What follows the Hail Holy Queen, in the order of the chapel card ("Order of the Rosary, as is done
 * in all houses of the SSPX"): the litany of the month, St Michael, the Prayer to St Joseph, "O Lord,
 * grant us priests", the Angelus (the Regina Caeli in Eastertide), and "May the divine assistance"
 * with the Sign of the Cross. No recording says these: the family reads them aloud, a page at a time.
 *
 * The words themselves are in afterRosaryTexts.ts; this file puts them in order and into pages.
 */
import { irishLine, type IrishKey } from '../irish-prayers.ts';
import { AFTER_ROSARY, LITANIES, type Bi, type Litany, type PrayerLine } from './after-texts.ts';

/** A piece of a page: running prose (with its opening words set bold), or lines said in turn. */
export type Block = { kind: 'prose'; text: Bi; lead?: Bi } | { kind: 'lines'; lines: PrayerLine[] };

export interface AfterPrayer {
	id: 'litany' | 'st-michael' | 'st-joseph' | 'priests' | 'angelus' | 'regina-caeli' | 'divine-assistance';
	title: string;
	/** Where its Irish is, in ../irish-texts.ts. */
	irish: IrishKey;
	/** The name short enough for the foot of the page ("Next: St Michael"). */
	short: string;
	/** Said beside the title in the list, in place of the number of pages. */
	note?: string;
	/** The prayer is said by everyone together, start to finish. */
	together?: boolean;
	/** A litany's invocations flow over as many pages as they need; its Lamb of God and prayer take one more. */
	litany?: Litany;
	/** The pages of anything that is not a litany. */
	pages: Block[][];
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthName = (month: number) => MONTHS[month - 1] ?? '';

export const LET_US_PRAY: Bi = { en: 'Let us pray.', la: 'Orémus.', ga: irishLine('the-angelus', 'Let us pray.') };
const prose = (text: Bi, lead?: Bi): Block => ({ kind: 'prose', text, lead });
/** A prayer's opening words, set bold, in the three languages. */
const lead = (key: IrishKey, en: string, la: string): Bi => ({ en, la, ga: irishLine(key, en) });
const lines = (rows: PrayerLine[]): Block => ({ kind: 'lines', lines: rows });
const versicle = (v: { v: Bi; r: Bi }): Block =>
	lines([
		{ role: 'V', text: v.v },
		{ role: 'R', text: v.r }
	]);

/** The litany said after the Rosary in a month (1 = January): March, May, June, July and October have one. */
export function litanyFor(month: number): Litany | null {
	return LITANIES.find((l) => l.months.includes(month)) ?? null;
}

/** The last page of a litany, after the invocations: its versicle and closing prayer (the Lamb of God stands above them). */
export function litanyClose(litany: Litany): Block[] {
	return [versicle(litany.versicle), prose(litany.collect, LET_US_PRAY)];
}

/** The prayers after the Hail Holy Queen for a month, in the card's order. */
export function afterRosary(month: number, eastertide: boolean): AfterPrayer[] {
	const T = AFTER_ROSARY;
	const litany = litanyFor(month);
	const marian = eastertide ? T.reginaCaeli : T.angelus;
	return [
		...(litany ? [{ id: 'litany', title: litany.title.en, irish: litany.irish, short: 'Litany', litany, pages: [] } satisfies AfterPrayer] : []),
		{
			id: 'st-michael',
			title: 'St Michael the Archangel',
			irish: 'st-michael-the-archangel',
			short: 'St Michael',
			together: true,
			pages: [[prose(T.stMichael, lead('st-michael-the-archangel', 'Saint Michael the Archangel,', 'Sancte Míchael Archángele,'))]]
		},
		{
			id: 'st-joseph',
			title: 'Prayer to St Joseph',
			irish: 'prayer-to-st-joseph',
			short: 'St Joseph',
			together: true,
			pages: [[prose(T.stJoseph[0], lead('prayer-to-st-joseph', 'To thee, O blessed Joseph,', 'Ad te, beáte Joseph,'))], T.stJoseph.slice(1).map((p) => prose(p))]
		},
		{ id: 'priests', title: 'O Lord, grant us priests', irish: 'o-lord-grant-us-priests', short: 'Grant us priests', together: true, pages: [[lines(T.priests)]] },
		{
			id: eastertide ? 'regina-caeli' : 'angelus',
			title: eastertide ? 'Regina Caeli' : 'The Angelus',
			irish: eastertide ? 'regina-caeli' : 'the-angelus',
			short: eastertide ? 'Regina Caeli' : 'The Angelus',
			pages: [[lines(marian.lines)], [versicle(marian.versicle), prose(marian.collect, LET_US_PRAY)]]
		},
		{
			id: 'divine-assistance',
			title: 'May the divine assistance',
			irish: 'may-the-divine-assistance',
			short: 'Divine assistance',
			note: 'then the Sign of the Cross',
			pages: [[lines(T.divineAssistance)]]
		}
	];
}

/** The whole order for tonight, as the start of the Rosary shows it: the card's steps, numbered. */
export function orderOfRosary(month: number, eastertide: boolean): { title: string; note?: string }[] {
	const litany = litanyFor(month);
	return [
		{ title: 'Sign of the Cross' },
		{ title: 'Apostles’ Creed' },
		{ title: 'The five decades' },
		{ title: 'Hail Holy Queen' },
		...(litany ? [{ title: litany.title.en, note: `because it is ${monthName(month)}` }] : []),
		{ title: 'St Michael the Archangel' },
		{ title: 'Prayer to St Joseph' },
		{ title: 'O Lord, grant us priests' },
		{ title: eastertide ? 'Regina Caeli' : 'The Angelus', ...(eastertide ? { note: 'because it is Eastertide' } : {}) },
		{ title: 'May the divine assistance' },
		{ title: 'Sign of the Cross' }
	];
}

/** Who says a line, as the page labels it: shown where it changes, and after a gap. */
export function lineLabels(rows: PrayerLine[]): string[] {
	const said = (l: PrayerLine) => (l.role === 'V' ? 'Leader' : 'All');
	return rows.map((l, i) => (i > 0 && !l.gap && said(rows[i - 1]) === said(l) ? '' : said(l)));
}

/**
 * A prayer of versicles as plain text, the way Daily Prayers prints one: "V. …", "R. …", then the prayer. A Hail Mary
 * said between them is named after the line before it: "(Hail Mary)".
 */
export function asText(p: { lines: PrayerLine[]; versicle: { v: Bi; r: Bi }; collect: Bi }, lang: keyof Bi): string {
	const out: string[] = [];
	for (const l of p.lines) {
		if (l.role === 'all') out[out.length - 1] += ` (${l.text[lang].replace(/…$/, '')})`;
		else out.push(`${l.gap ? '\n' : ''}${l.role}. ${l.text[lang]}`);
	}
	out.push(`${p.lines.some((l) => l.gap) ? '\n' : ''}V. ${p.versicle.v[lang]}`, `R. ${p.versicle.r[lang]}`, `\n${LET_US_PRAY[lang]}`, p.collect[lang]);
	return out.join('\n');
}
