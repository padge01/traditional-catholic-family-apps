/**
 * Reads the Mass texts the SSPX Ordo gives for one date (`/calendar/Y/M/D/texts`, cached in data/ordo/texts) into the
 * plain lines a Mass is kept in. Nothing is reworded: a text is the Ordo's own, cut where its markup cuts it.
 */
import { clean } from './divinum.ts';
import type { Line } from './schema.ts';

export type OrdoAnswer = {
	day: {
		date: string;
		celebration: { id: number; name: string; rank: string; source: string };
		commemorations: { id: number; name: string; genitive: string }[];
	};
	texts: { missa: { items: Record<string, string> } };
};

/** The Ordo's markup as plain words. A red initial ("<span>G</span>lória") runs into its word. */
export const plain = (html: string) =>
	clean(html.replace(/<span class=["']lit-rubrica["']>(\p{L})<\/span>/gu, '$1').replace(/<[^>]+>/g, ' '))
		.replace(/\s+([,.])/g, '$1')
		.trim();

/**
 * Latin as it is compared between two books: without accents, capitals, punctuation or spacing, and with the spellings
 * that differ from one printing to the next made one (æ, œ and e; j and i).
 */
export const fold = (latin: string) =>
	latin
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[æœ]|ae|oe/g, 'e')
		.replace(/j/g, 'i')
		.replace(/[^a-z]/g, '');

/** The words of a part: its lines of text and the lines led by a mark, without rubrics and references. */
export const words = (lines: Line[]) => lines.flatMap((line) => (typeof line === 'string' ? [line] : Array.isArray(line) && line[0] === 'm' ? [line[2]] : [])).join(' ');

const RUBRIC = /<span class=["']lit-rubrica["']>([\s\S]*?)<\/span>/;

/** The Introit: its reference, antiphon, psalm verse, and the antiphon the Ordo names again by its first words. */
export function introit(html: string) {
	const m = /^<h4>[^<]*<span class='ref'>([^<]*)<\/span><\/h4><p class='introit'[^>]*>([\s\S]*)<\/p>$/.exec(html);
	if (!m) throw new Error('The Ordo’s Introit is not in the form expected');
	const [antiphon, psalm, rest, ...more] = m[2].replace(/<span class=["']lit-rubrica["']>(\p{L})<\/span>/gu, '$1').split(RUBRIC);
	const end = /^([\s\S]*?)\s*(?:Glória Patri, et Fílio, \* et Spirítui Sancto\.|Glory be to the Father, and to the Son, \* and to the Holy Spirit\.)\s*(\S[\s\S]*?)\s*…\s*$/.exec(rest ?? '');
	if (!end || more.length || !plain(antiphon).startsWith(plain(end[2]))) throw new Error('The Ordo’s Introit is not in the form expected');
	return { reference: plain(m[1]), antiphon: plain(antiphon), psalm: plain(psalm), verse: plain(end[1]) };
}

export type Prayer = { heading?: string; text: string };

/** A Collect, Secret or Postcommunion: the day's own prayer, then each commemoration under the Ordo's heading for it. */
export function prayers(html: string): Prayer[] {
	const body = html.replace(/^<h4[^>]*>[^<]*<\/h4>/, '');
	const found = [...body.matchAll(/<p class='(oratio|commemoratio)'[^>]*>([\s\S]*?)<\/p>/g)];
	if (!found.length || found.map((m) => m[0]).join('') !== body) throw new Error('The Ordo’s prayers are not in the form expected');
	const out: Prayer[] = [];
	let heading: string | undefined;
	for (const [, kind, text] of found) {
		if (kind === 'commemoratio') heading = plain(text);
		else {
			out.push(heading ? { heading, text: plain(text) } : { text: plain(text) });
			heading = undefined;
		}
	}
	if (heading || out[0]?.heading || out.slice(1).some((p) => !p.heading)) throw new Error('The Ordo’s prayers are not in the form expected');
	return out;
}

/** A lesson or Gospel: how it is announced, its reference and its text. */
export function reading(html: string) {
	const m = /^<div class='lectio'[^>]*><h4><span class='ref'>([^<]*)<\/span>([^<]*)<\/h4>((?:<p>[\s\S]*?<\/p>)+)<\/div>$/.exec(html);
	if (!m) throw new Error('The Ordo’s reading is not in the form expected');
	return { announce: plain(m[1]), reference: plain(m[2]), text: [...m[3].matchAll(/<p>([\s\S]*?)<\/p>/g)].map((p) => plain(p[1])) };
}

/**
 * A chant (Gradual, Tract, Alleluia, Offertory, Communion). The Ordo prints its rubrics in red: a verse mark leads the
 * words after it, anything else red is a reference. The chant's own name, which the part already bears, is left off.
 */
export function chant(html: string): Line[] {
	const m = /^<p class='pars'[^>]*>([\s\S]*)<\/p>$/.exec(html);
	if (!m) throw new Error('The Ordo’s chant is not in the form expected');
	const lines: Line[] = [];
	let verse = false;
	for (const [index, token] of m[1].split(RUBRIC).entries()) {
		const text = plain(token);
		if (!text) continue;
		if (index % 2 === 0) {
			lines.push(verse ? ['m', '℣.', text] : text);
			verse = false;
		} else if (text === '℣.') verse = true;
		else {
			const reference = lines.length ? text : text.replace(/^(Graduale|Gradual|Offertorium|Offertory|Communio|Communion)\.\s*/, '');
			if (reference) lines.push(['r', reference]);
		}
	}
	if (verse || !lines.some((line) => !Array.isArray(line) || line[0] === 'm')) throw new Error('The Ordo’s chant is not in the form expected');
	return lines;
}

/** The numbers of a scripture reference, to set "Io. 19, 25-27" beside "Ioann 19:25-27". */
export const verses = (reference: string) => reference.match(/\d+/g)?.join(' ') ?? '';
