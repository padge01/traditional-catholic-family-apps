/**
 * The 1962 Roman calendar, computed for any year: Easter by the Gregorian computus, then the
 * temporal cycle (Advent, Christmastide, Septuagesima, Lent, Passiontide, Eastertide, Pentecost and
 * the Sundays after), the fixed feasts (data/sanctoral.ts), vigils, Ember Days, transfers and the
 * 1960 rules of precedence, simplified where the difference never shows in a family app.
 *
 * ordo.ts prefers the bundled Ordo where it has the day and falls back to this, so Oremus never runs
 * out of calendar. Fast, abstinence and Holy Days of Obligation are computed here for every day
 * (observancesFor), so they follow one rule set whichever source names the day.
 */
import { SANCTORAL, type FixedFeast } from './data/sanctoral.js';

export type Rank = '1' | '2' | '3' | '4';
export type Kind = 'festum' | 'feria' | 'dominica' | 'octava' | 'vigilia';

export interface CalCelebration {
	name: string;
	sub?: string;
	rank: Rank;
	color: string;
	kind: Kind;
}

export interface CalDay {
	date: string;
	/** 1 = Sunday … 7 = Saturday, as in the bundled Ordo. */
	weekday: number;
	/** The bundled Ordo's season codes: adventus, nativitatis, epiphaniae, postepiphaniam, septuagesimae,
	 * quadragesimae, passionis, paschatis, ascensionis, pentecostes, postpentecosten. */
	season: string;
	/** Marian antiphon code: almaap, almapp, ave, regina, salve. */
	marian: string;
	celebration: CalCelebration;
	commemorations: string[];
}

export interface Observances {
	fast: boolean;
	abstinence: boolean;
	ofPrecept: boolean;
	firstFriday: boolean;
	firstSaturday: boolean;
}

const DAY = 86_400_000;

/** Days since 1970-01-01 for a civil date (UTC, so no daylight-saving surprises). */
export function dayNumber(y: number, m: number, d: number): number {
	return Math.round(Date.UTC(y, m - 1, d) / DAY);
}

export function isoOf(n: number): string {
	return new Date(n * DAY).toISOString().slice(0, 10);
}

export function parseIso(iso: string): number {
	const [y, m, d] = iso.split('-').map(Number);
	return dayNumber(y, m, d);
}

/** 0 = Sunday … 6 = Saturday. */
function dow(n: number): number {
	return (((n + 4) % 7) + 7) % 7; // 1970-01-01 was a Thursday
}

/** Easter Sunday (Gregorian), by the anonymous ("Meeus/Jones/Butcher") computus. */
export function easter(year: number): { month: number; day: number } {
	const a = year % 19;
	const b = Math.floor(year / 100);
	const c = year % 100;
	const d = Math.floor(b / 4);
	const e = b % 4;
	const f = Math.floor((b + 8) / 25);
	const g = Math.floor((b - f + 1) / 3);
	const h = (19 * a + b - d - g + 15) % 30;
	const i = Math.floor(c / 4);
	const k = c % 4;
	const l = (32 + 2 * e + 2 * i - h - k) % 7;
	const m = Math.floor((a + 11 * h + 22 * l) / 451);
	const month = Math.floor((h + l - 7 * m + 114) / 31);
	const day = ((h + l - 7 * m + 114) % 31) + 1;
	return { month, day };
}

export interface YearAnchors {
	year: number;
	easter: number;
	septuagesima: number;
	ashWednesday: number;
	lent1: number;
	passionSunday: number;
	palmSunday: number;
	holyThursday: number;
	goodFriday: number;
	holySaturday: number;
	lowSunday: number;
	ascension: number;
	pentecost: number;
	trinity: number;
	corpusChristi: number;
	sacredHeart: number;
	christTheKing: number;
	advent1: number;
	holyName: number;
	holyFamily: number;
	christmasOctaveSunday: number;
	emberDays: number[];
	allSouls: number;
}

const anchorCache = new Map<number, YearAnchors>();

/** The movable days of one civil year. */
export function anchors(year: number): YearAnchors {
	const hit = anchorCache.get(year);
	if (hit) return hit;
	const e = easter(year);
	const E = dayNumber(year, e.month, e.day);
	const dec25 = dayNumber(year, 12, 25);
	const advent4 = dec25 - (dow(dec25) === 0 ? 7 : dow(dec25));
	const advent1 = advent4 - 21;
	const oct31 = dayNumber(year, 10, 31);
	const jan2 = dayNumber(year, 1, 2);
	const jan7 = dayNumber(year, 1, 7);
	const sundayJan2to5 = jan2 + ((7 - dow(jan2)) % 7);
	const sep1 = dayNumber(year, 9, 1);
	const thirdSundaySep = sep1 + ((7 - dow(sep1)) % 7) + 14;
	const dec26 = dayNumber(year, 12, 26);
	const sundayDec26to31 = dec26 + ((7 - dow(dec26)) % 7);
	const nov2 = dayNumber(year, 11, 2);
	const lent1 = E - 42;
	const pentecost = E + 49;
	const advent3 = advent1 + 14;
	const a: YearAnchors = {
		year,
		easter: E,
		septuagesima: E - 63,
		ashWednesday: E - 46,
		lent1,
		passionSunday: E - 14,
		palmSunday: E - 7,
		holyThursday: E - 3,
		goodFriday: E - 2,
		holySaturday: E - 1,
		lowSunday: E + 7,
		ascension: E + 39,
		pentecost,
		trinity: E + 56,
		corpusChristi: E + 60,
		sacredHeart: E + 68,
		christTheKing: oct31 - dow(oct31),
		advent1,
		holyName: sundayJan2to5 <= dayNumber(year, 1, 5) ? sundayJan2to5 : jan2,
		holyFamily: jan7 + ((7 - dow(jan7)) % 7),
		christmasOctaveSunday: sundayDec26to31 <= dayNumber(year, 12, 31) ? sundayDec26to31 : dayNumber(year, 12, 30),
		emberDays: [lent1, pentecost, thirdSundaySep, advent3].flatMap((s) => [s + 3, s + 5, s + 6]),
		allSouls: dow(nov2) === 0 ? nov2 + 1 : nov2
	};
	anchorCache.set(year, a);
	return a;
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI', 'XXVII', 'XXVIII'];
const ORDINAL = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh'];
const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Feasts of the Lord of the 2nd class, which take the place of a Sunday of the 2nd class. */
const LORD_FEASTS = new Set(['02-02', '08-06', '09-14', '11-09']);

export function seasonOf(n: number, a: YearAnchors): string {
	const y = a.year;
	if (n >= dayNumber(y, 12, 25)) return 'nativitatis';
	if (n >= a.advent1) return 'adventus';
	if (n < dayNumber(y, 1, 6)) return 'nativitatis';
	if (n <= dayNumber(y, 1, 13)) return 'epiphaniae';
	if (n < a.septuagesima) return 'postepiphaniam';
	if (n < a.ashWednesday) return 'septuagesimae';
	if (n < a.passionSunday) return 'quadragesimae';
	if (n < a.easter) return 'passionis';
	if (n < a.ascension) return 'paschatis';
	if (n < a.pentecost) return 'ascensionis';
	if (n < a.trinity) return 'pentecostes';
	return 'postpentecosten';
}

function marianOf(n: number, a: YearAnchors): string {
	const y = a.year;
	if (n >= dayNumber(y, 12, 25) || n <= dayNumber(y, 2, 1)) return 'almapp';
	if (n >= a.advent1) return 'almaap';
	if (n <= a.holySaturday) return 'ave';
	if (n < a.trinity) return 'regina';
	return 'salve';
}

interface Temporal extends CalCelebration {
	/** Saturday of Our Lady may replace this feria. */
	plainFeria?: boolean;
	/** A Sunday (yields to 1st-class feasts and to feasts of the Lord). */
	sunday?: boolean;
	/** Lent or Passiontide feria: keeps its place against 3rd-class feasts. */
	lenten?: boolean;
	/** A movable feast that gives way to a 1st-class fixed feast on the same day. */
	yields?: boolean;
	/** Too privileged for commemorations (Holy Week, the great octaves). */
	privileged?: boolean;
	comms?: string[];
}

function t(name: string, rank: Rank, color: string, kind: Kind, extra: Partial<Temporal> = {}): Temporal {
	return { name, rank, color, kind, ...extra };
}

/** The day of the temporal cycle (and the computed vigils and All Souls). */
function temporal(n: number, a: YearAnchors): Temporal {
	const y = a.year;
	const wd = dow(n);
	const wdName = WEEKDAY[wd];
	const season = seasonOf(n, a);
	const ember = a.emberDays.includes(n);
	const md = isoOf(n).slice(5);

	// Fixed points of the temporal cycle first.
	if (n === a.allSouls) return t('All Souls', '1', 'niger', 'feria', { privileged: true });
	if (md === '12-24') return t('Christmas Eve', '1', 'violaceus', 'vigilia', { privileged: true });

	switch (season) {
		case 'adventus': {
			const week = Math.floor((n - a.advent1) / 7) + 1;
			if (wd === 0) return t(`${ROMAN[week]} Sunday of Advent`, '1', week === 3 ? 'roseus' : 'violaceus', 'dominica', { sunday: true });
			if (ember) return t(`Ember ${wdName} of Advent`, '2', 'violaceus', 'feria');
			if (n >= dayNumber(y, 12, 17)) return t(`${wdName} of Advent`, '2', 'violaceus', 'feria');
			return t(`${wdName} in the ${ORDINAL[week]} Week of Advent`, '3', 'violaceus', 'feria');
		}
		case 'nativitatis': {
			if (n >= dayNumber(y, 12, 25)) {
				if (n === a.christmasOctaveSunday) return t('Sunday within the Octave of Christmas', '2', 'albus', 'dominica', { sunday: true });
				const day = n - dayNumber(y, 12, 25) + 1;
				if (day >= 5) return t(`${ORDINAL[day]} Day within the Octave of Christmas`, '2', 'albus', 'octava');
				return t(`${wdName} within the Octave of Christmas`, '4', 'albus', 'octava');
			}
			if (n === a.holyName) return t('Most Holy Name of Jesus', '2', 'albus', 'festum');
			return t(`${wdName} of Christmastide`, '4', 'albus', 'feria', { plainFeria: true });
		}
		case 'epiphaniae': {
			if (n === a.holyFamily) return t('The Holy Family: Jesus, Mary & Joseph', '2', 'albus', 'festum', { sunday: true });
			return t(`${wdName} after Epiphany`, '4', 'albus', 'feria', { plainFeria: true });
		}
		case 'postepiphaniam': {
			const week = Math.floor((n - a.holyFamily) / 7) + 1;
			if (wd === 0) return t(`${ROMAN[week]} Sunday after Epiphany`, '2', 'viridis', 'dominica', { sunday: true });
			return t(`${wdName} after the ${ROMAN[week]} Sunday after Epiphany`, '4', 'viridis', 'feria', { plainFeria: true });
		}
		case 'septuagesimae': {
			const names = ['Septuagesima', 'Sexagesima', 'Quinquagesima'];
			const week = Math.floor((n - a.septuagesima) / 7);
			if (wd === 0) return t(`${names[week]} Sunday`, '2', 'violaceus', 'dominica', { sunday: true });
			return t(`${wdName} after ${names[week]}`, '4', 'violaceus', 'feria', { plainFeria: true });
		}
		case 'quadragesimae': {
			if (n === a.ashWednesday) return t('Ash Wednesday', '1', 'violaceus', 'feria', { privileged: true });
			if (n < a.lent1) return t(`${wdName} after Ash Wednesday`, '3', 'violaceus', 'feria', { lenten: true });
			const week = Math.floor((n - a.lent1) / 7) + 1;
			if (wd === 0) return t(`${ROMAN[week]} Sunday of Lent`, '1', week === 4 ? 'roseus' : 'violaceus', 'dominica', { sunday: true });
			if (ember) return t(`Ember ${wdName} of Lent`, '2', 'violaceus', 'feria', { lenten: true });
			return t(`${wdName} in the ${ORDINAL[week]} Week of Lent`, '3', 'violaceus', 'feria', { lenten: true });
		}
		case 'passionis': {
			if (n === a.passionSunday) return t('Passion Sunday', '1', 'violaceus', 'dominica', { sunday: true });
			if (n === a.palmSunday) return t('Palm Sunday', '1', 'violaceus', 'dominica', { sunday: true, privileged: true });
			if (n === a.holyThursday) return t('Holy Thursday', '1', 'albus', 'feria', { privileged: true });
			if (n === a.goodFriday) return t('Good Friday', '1', 'niger', 'feria', { privileged: true });
			if (n === a.holySaturday) return t('Holy Saturday', '1', 'violaceus', 'feria', { privileged: true });
			if (n > a.palmSunday) return t(`${wdName} of Holy Week`, '1', 'violaceus', 'feria', { privileged: true });
			// The bundled Ordo keeps Our Lady of the Seven Sorrows on the Friday of Passion Week as a 1st-class
			// feast; when a 1st-class saint (St. Joseph) has that Friday, she follows on the Saturday.
			const sorrowsMoved = SANCTORAL[isoOf(a.passionSunday + 5).slice(5)]?.feast?.rank === 1;
			if (n === a.passionSunday + (sorrowsMoved ? 6 : 5))
				return t('Our Lady of the Seven Sorrows', '1', 'albus', 'festum', {
					yields: true,
					comms: [sorrowsMoved ? 'Saturday of Passion Week' : 'Friday in Passion Week']
				});
			return t(`${wdName} of Passion Week`, '3', 'violaceus', 'feria', { lenten: true });
		}
		case 'paschatis': {
			if (n === a.easter) return t('Easter Sunday', '1', 'albus', 'dominica', { sunday: true, privileged: true });
			if (n < a.lowSunday) return t(`${wdName} in the Octave of Easter`, '1', 'albus', 'octava', { privileged: true });
			if (n === a.lowSunday) return t('Low Sunday', '1', 'albus', 'dominica', { sunday: true });
			const week = Math.floor((n - a.easter) / 7);
			if (wd === 0) return t(`${ROMAN[week]} Sunday after Easter`, '2', 'albus', 'dominica', { sunday: true });
			if (n === a.ascension - 1) return t('Vigil of the Ascension', '2', 'albus', 'vigilia');
			return t(`${wdName} after the ${ROMAN[week]} Sunday after Easter`, '4', 'albus', 'feria', { plainFeria: true });
		}
		case 'ascensionis': {
			if (n === a.ascension) return t('Ascension of the Lord', '1', 'albus', 'festum');
			if (n === a.pentecost - 1) return t('Vigil of Pentecost', '1', 'ruber', 'vigilia', { privileged: true });
			if (wd === 0) return t('Sunday after the Ascension', '2', 'albus', 'dominica', { sunday: true });
			return t(`${wdName} after the Ascension`, '4', 'albus', 'feria', { plainFeria: true });
		}
		case 'pentecostes': {
			if (n === a.pentecost) return t('Pentecost Sunday', '1', 'ruber', 'dominica', { sunday: true, privileged: true });
			if (ember) return t(`Ember ${wdName} of Pentecost`, '1', 'ruber', 'octava', { privileged: true });
			return t(`${wdName} after Pentecost`, '1', 'ruber', 'octava', { privileged: true });
		}
		default: {
			if (n === a.trinity) return t('Trinity Sunday', '1', 'albus', 'dominica', { sunday: true });
			if (n === a.corpusChristi) return t('Corpus Christi', '1', 'albus', 'festum');
			if (n === a.sacredHeart) return t('Sacred Heart of Jesus', '1', 'albus', 'festum');
			if (n === a.christTheKing) return t('Christ the King', '1', 'albus', 'festum', { sunday: true });
			const sunday = sundayAfterPentecost(Math.floor((n - a.pentecost) / 7), a);
			if (wd === 0) return t(sunday, '2', 'viridis', 'dominica', { sunday: true });
			if (ember) return t(`Ember ${wdName} of September`, '2', 'violaceus', 'feria');
			const vigil = VIGILS[md];
			if (vigil) return t(vigil.name, vigil.rank, 'violaceus', 'vigilia');
			return t(`${wdName} after the ${sunday}`, '4', 'viridis', 'feria', { plainFeria: true });
		}
	}
}

/**
 * The k-th Sunday after Pentecost. The last before Advent is always the 24th; when there are more than
 * 24, the ones before it take the Sundays after Epiphany that Septuagesima left out.
 */
function sundayAfterPentecost(k: number, a: YearAnchors): string {
	const last = (a.advent1 - a.pentecost) / 7 - 1;
	if (k === last) return 'XXIV Sunday after Pentecost';
	if (k >= 24 && last > 24) return `${ROMAN[6 - (last - 24) + (k - 23)]} Sunday after Epiphany (Transferred)`;
	return `${ROMAN[k]} Sunday after Pentecost`;
}

/** Vigils of the 1962 calendar that keep a liturgical day (never on a Sunday). */
const VIGILS: Record<string, { name: string; rank: Rank }> = {
	'06-23': { name: 'Vigil of the Nativity of St. John the Baptist', rank: '2' },
	'06-28': { name: 'Vigil of Sts. Peter and Paul', rank: '2' },
	'08-09': { name: 'Vigil of St. Lawrence', rank: '3' },
	'08-14': { name: 'Vigil of the Assumption of the Blessed Virgin Mary', rank: '2' }
};

interface Placed extends FixedFeast {
	md: string;
}

const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** In a leap year the feasts of 24–28 February are kept a day later (24 February is the extra day). */
function leapShift(year: number, m: number, d: number): number {
	return isLeap(year) && m === 2 && d >= 24 ? 1 : 0;
}

/** The SANCTORAL key (month-day) whose feasts fall on a day, after the leap-year shift. */
function sanctoralKey(n: number): string {
	const iso = isoOf(n);
	const [y, m, d] = iso.split('-').map(Number);
	if (isLeap(y) && m === 2 && d >= 24) return d === 24 ? '' : `02-${String(d - 1).padStart(2, '0')}`;
	return iso.slice(5);
}

/** Fixed feasts of the year after transfers: 1st-class feasts impeded by a 1st-class day move on. */
const placedCache = new Map<number, Map<number, Placed>>();

function placedFeasts(year: number): Map<number, Placed> {
	const hit = placedCache.get(year);
	if (hit) return hit;
	const a = anchors(year);
	const placed = new Map<number, Placed>();
	const transfers: { n: number; f: Placed }[] = [];
	for (const [md, day] of Object.entries(SANCTORAL)) {
		if (!day.feast) continue;
		const [m, d] = md.split('-').map(Number);
		const n = dayNumber(year, m, d + leapShift(year, m, d));
		const f: Placed = { ...day.feast, md };
		if (f.rank === 1 && blocksFirstClass(n, a, md)) transfers.push({ n, f });
		else placed.set(n, f);
	}
	// St. Joseph and the Annunciation impeded by Holy Week or the Easter octave go after Low Sunday.
	for (const { n, f } of transfers.sort((x, y) => x.n - y.n)) {
		let to = n >= a.palmSunday && n <= a.lowSunday ? a.lowSunday + 1 : n + 1;
		while (placed.get(to)?.rank === 1 || blocksFirstClass(to, a, isoOf(to).slice(5))) to++;
		placed.set(to, f);
	}
	placedCache.set(year, placed);
	return placed;
}

/** Whether a 1st-class fixed feast on this day must be transferred. */
function blocksFirstClass(n: number, a: YearAnchors, md: string): boolean {
	if (md === '12-08') return false; // the Immaculate Conception takes the place of the 2nd Sunday of Advent
	if (['12-24', '12-25', '01-01', '01-06'].includes(md)) return false;
	const tp = temporal(n, a);
	return tp.rank === '1' && !tp.yields;
}

const dayCache = new Map<string, CalDay>();

/** The 1962 calendar's day, for any date (ISO yyyy-mm-dd). */
export function computeDay(iso: string): CalDay {
	const hit = dayCache.get(iso);
	if (hit) return hit;
	const n = parseIso(iso);
	const year = Number(iso.slice(0, 4));
	const a = anchors(year);
	const md = iso.slice(5);
	const wd = dow(n);
	const tp = temporal(n, a);
	const fixed = placedFeasts(year).get(n);
	const comms = [...(SANCTORAL[sanctoralKey(n)]?.comms ?? [])];
	let win: CalCelebration;
	const extra: string[] = [];

	const temporalWins = (): boolean => {
		if (!fixed) return true;
		if (md === '01-13' && n === a.holyFamily) return true; // the Holy Family replaces the Baptism
		const f = Number(fixed.rank);
		const r = Number(tp.rank);
		if (r === 1) return tp.yields ? f !== 1 : md !== '12-08';
		if (r === 2) {
			if (f === 1) return false;
			if (fixed.particular && !tp.sunday) return true; // a US 2nd-class feast yields to an Ember day
			if (tp.sunday) return !(f === 2 && LORD_FEASTS.has(md));
			return f === 3;
		}
		if (r === 3) return f === 3 && Boolean(tp.lenten);
		return false;
	};

	if (temporalWins()) {
		win = strip(tp);
		if (fixed && !tp.privileged && tp.rank !== '1' && md !== '01-13') extra.push(fixed.name);
		if (tp.rank === '1' && !tp.yields) comms.length = 0;
		if (tp.plainFeria && wd === 6 && !fixed && !a.emberDays.includes(n)) {
			win = { name: 'Saturday of Our Lady', rank: '4', color: 'albus', kind: 'festum' };
		}
	} else {
		win = { name: fixed!.name, sub: fixed!.sub, rank: String(fixed!.rank) as Rank, color: fixed!.color, kind: 'festum' };
		if (tp.yields) extra.push(tp.name);
		else if (tp.rank !== '4' && !tp.plainFeria && tp.kind !== 'octava') extra.push(tp.name);
	}
	if (tp.comms && win.name === tp.name) extra.push(...tp.comms);
	if (md === '04-25' && n > a.lowSunday) extra.push('Greater Litanies');

	const day: CalDay = {
		date: iso,
		weekday: wd + 1,
		season: seasonOf(n, a),
		marian: marianOf(n, a),
		celebration: win,
		commemorations: [...extra, ...comms]
	};
	dayCache.set(iso, day);
	return day;
}

function strip(tp: Temporal): CalCelebration {
	return { name: tp.name, rank: tp.rank, color: tp.color, kind: tp.kind };
}

/** US Holy Days of Obligation in the 1962 discipline. */
function ofPrecept(n: number, a: YearAnchors): boolean {
	const md = isoOf(n).slice(5);
	return n === a.ascension || ['01-01', '08-15', '11-01', '12-08', '12-25'].includes(md);
}

/**
 * Fast and abstinence in the discipline the bundled Ordo follows (1962, United States):
 * - fast: Ash Wednesday and every weekday of Lent to Holy Saturday, the Ember Days, and the vigils of
 *   Pentecost, All Saints, the Immaculate Conception (in the US, for the Assumption's) and Christmas;
 * - abstinence: every Friday, Ash Wednesday, the Ember Days and those vigils;
 * - Friday abstinence is dispensed only on a 1st-class Holy Day of Obligation outside Lent.
 * A vigil that falls on a Sunday is not kept.
 */
export function observancesFor(iso: string): Observances {
	const n = parseIso(iso);
	const a = anchors(Number(iso.slice(0, 4)));
	const wd = dow(n);
	const md = iso.slice(5);
	const lent = n >= a.ashWednesday && n <= a.holySaturday;
	const ember = a.emberDays.includes(n);
	const fastingVigil = wd !== 0 && (n === a.pentecost - 1 || ['10-31', '12-07', '12-24'].includes(md));
	const precept = ofPrecept(n, a);
	const fast = (lent && wd !== 0) || ember || fastingVigil;
	let abstinence = n === a.ashWednesday || ember || fastingVigil || wd === 5;
	if (wd === 5 && precept && !lent && !ember && !fastingVigil) abstinence = false;
	const dom = Number(md.slice(3));
	return {
		fast,
		abstinence,
		ofPrecept: precept,
		firstFriday: wd === 5 && dom <= 7,
		firstSaturday: wd === 6 && dom <= 7
	};
}

/** The First Sunday of Advent of a year (the fourth Sunday before Christmas). */
export function adventSunday(year: number): string {
	return isoOf(anchors(year).advent1);
}

/** How many Advent candles are lit on a day (0 outside Advent). */
export function adventCandles(iso: string): number {
	const n = parseIso(iso);
	const a = anchors(Number(iso.slice(0, 4)));
	if (n < a.advent1 || n >= dayNumber(a.year, 12, 25)) return 0;
	return Math.min(4, Math.floor((n - a.advent1) / 7) + 1);
}
