/**
 * The Ordo's Latin-style names for ordinary days, in plain English for the family:
 *
 *   "Feria VI after XXIV Sunday after Pentecost" → "Friday after the 24th Sunday after Pentecost"
 *   "Feria II of Holy Week"                      → "Monday of Holy Week"
 *   "XXIV Sunday after Pentecost"                → "24th Sunday after Pentecost"
 *
 * Display only: the Ordo's own name (OremusDay.feast) stays as it is, since saints' cards and family
 * recordings are keyed by it. Only numerals right before "Sunday" or "Week" change, so popes' names
 * ("St. Pius X") are left alone.
 */
const FERIA: Record<string, string> = {
	I: 'Sunday',
	II: 'Monday',
	III: 'Tuesday',
	IV: 'Wednesday',
	V: 'Thursday',
	VI: 'Friday',
	VII: 'Saturday'
};

const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10, L: 50 };

export function romanToInt(roman: string): number {
	let total = 0;
	for (let i = 0; i < roman.length; i++) {
		const v = ROMAN[roman[i]];
		if (!v) return 0;
		const next = ROMAN[roman[i + 1]] ?? 0;
		total += next > v ? -v : v;
	}
	return total;
}

export function ordinal(n: number): string {
	const teen = n % 100 >= 11 && n % 100 <= 13;
	const suffix = teen ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th';
	return `${n}${suffix}`;
}

export function humanizeFeast(name: string): string {
	if (!name) return name;
	let s = name.replace(/^Feria (VII|VI|V|IV|III|II|I)\b/, (_, r: string) => FERIA[r]);
	s = s.replace(/(^|\b(?:after|of|before|in)\s+)(?:the\s+)?([IVXL]+)\s+(Sunday|Week)\b/g, (whole, pre: string, r: string, word: string) => {
		const n = romanToInt(r);
		if (n < 1 || n > 28) return whole;
		return pre ? `${pre}the ${ordinal(n)} ${word}` : `${ordinal(n)} ${word}`;
	});
	return s;
}

/** Names too long for one line that have a short form everyone knows. */
const SHORT_NAMES: Record<string, string> = {
	'Nativity of Our Lord Jesus Christ': 'Christmas Day',
	'Sunday within the Octave of Christmas': 'Sunday after Christmas',
	'Seven Holy Founders of the Order of the Servants of the Blessed Virgin Mary': 'The Seven Holy Founders',
	'Dedication of the Basilicas of the Apostles Sts. Peter and Paul': 'Dedication of Sts. Peter and Paul',
	'Dedication of the Archbasilica of St. Michael the Archangel': 'Dedication of St. Michael',
	'Dedication of the Lateran Basilica of Our Savior': 'Dedication of the Lateran Basilica',
	'Sts. Isaac Jogues, Jean de Brébeuf and Companions': 'Sts. Isaac Jogues and Companions'
};

/**
 * A day's name for a calendar cell: whole, so it cannot be mistaken for another day, except for the
 * few long names that have a short form everyone knows.
 */
export const cellDayName = (title: string): string => SHORT_NAMES[title] ?? title;

/**
 * A day's name for a small label (Yesterday and Tomorrow at the foot of Today): the same day, said
 * in fewer words. "Friday after the 24th Sunday after Pentecost" becomes "Friday after the 24th Sunday".
 */
export function shortDayName(title: string): string {
	const known = SHORT_NAMES[title];
	if (known) return known;
	return title
		.replace(/ \(Transferred\)$/, '')
		.replace(/( after the (?:\d+\w+ )?Sunday) after (?:Pentecost|Easter|Epiphany|the Ascension)$/, '$1')
		.replace(/ in the (\d+\w+) week of Advent$/, ', $1 week of Advent')
		.replace(/ of (?:the Blessed Virgin Mary|Our Lord Jesus Christ)(?= at |$)/, '');
}
