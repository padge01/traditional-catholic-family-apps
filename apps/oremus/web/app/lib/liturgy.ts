/** Names for the SSPX Ordo's codes, and the Rosary of the day. Tables only: the calendar itself comes from the Ordo. */
import type { Day } from '@oremus/content/schema';

export const SEASONS: Record<string, string> = {
	adventus: 'Advent',
	nativitatis: 'Christmastide',
	epiphaniae: 'Epiphany',
	postepiphaniam: 'Time after Epiphany',
	septuagesimae: 'Septuagesima',
	quadragesimae: 'Lent',
	passionis: 'Passiontide',
	paschatis: 'Eastertide',
	ascensionis: 'Ascensiontide',
	pentecostes: 'Pentecost',
	postpentecosten: 'Time after Pentecost'
};

/** Each colour's name: always written beside or on the colour (the ribbon), so colour is never the only sign. */
export const COLORS: Record<Day['color'], string> = { albus: 'White', ruber: 'Red', viridis: 'Green', violaceus: 'Violet', roseus: 'Rose', niger: 'Black' };

export const RANKS: Record<Day['rank'], string> = { '1': 'First class', '2': 'Second class', '3': 'Third class', '4': 'Fourth class' };

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ORDINALS = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth', 'Twenty-first', 'Twenty-second', 'Twenty-third', 'Twenty-fourth'];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV'];

/** The Ordo's names in plain English: "Feria IV after I Sunday of Advent" reads "Wednesday after the First Sunday of Advent". */
export function plain(name: string): string {
	return name
		.replace(/^Feria (II|III|IV|V|VI|VII)\b/, (_, n: string) => WEEKDAYS[['II', 'III', 'IV', 'V', 'VI', 'VII'].indexOf(n)])
		.replace(/\b(after|before) ([XVI]+) Sunday\b/g, (_, w: string, n: string) => `${w} the ${ORDINALS[ROMAN.indexOf(n)] ?? n} Sunday`)
		.replace(/^([XVI]+) Sunday\b/, (_, n: string) => `${ORDINALS[ROMAN.indexOf(n)] ?? n} Sunday`);
}

export const feastName = (day: Day) => plain(day.feast);

export type Mysteries = { id: 'joyful' | 'sorrowful' | 'glorious'; name: string };
const JOYFUL: Mysteries = { id: 'joyful', name: 'Joyful Mysteries' };
const SORROWFUL: Mysteries = { id: 'sorrowful', name: 'Sorrowful Mysteries' };
const GLORIOUS: Mysteries = { id: 'glorious', name: 'Glorious Mysteries' };

/** The family's custom: Joyful Mon & Thu, Sorrowful Tue & Fri, Glorious Wed & Sat; Sundays follow the season; Christmas Day is Joyful. */
export function mysteriesFor(date: string, season: string): Mysteries {
	if (date.endsWith('-12-25')) return JOYFUL;
	const weekday = new Date(`${date}T12:00:00`).getDay();
	if (weekday === 0) {
		if (['adventus', 'nativitatis', 'epiphaniae', 'postepiphaniam'].includes(season)) return JOYFUL;
		if (['septuagesimae', 'quadragesimae', 'passionis'].includes(season)) return SORROWFUL;
		return GLORIOUS;
	}
	return [JOYFUL, SORROWFUL, GLORIOUS][(weekday - 1) % 3];
}
