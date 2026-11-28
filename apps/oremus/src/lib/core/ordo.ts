import { humanizeFeast, ordinal } from './feastName.js';
import { disciplineFor } from './dayPictures.js';
import { adventCandles, computeDay, observancesFor } from './calendar1962.js';
import { saintCardFor, type SaintCard } from './saints.js';

interface RawCelebration {
	id?: number;
	name: string;
	rank?: string;
	color?: string;
	kind?: string;
}

interface RawDay {
	date: string;
	weekday: number; // 1 = Sun .. 7 = Sat
	season: string;
	cycle?: string;
	marian?: string;
	celebration: RawCelebration;
	commemorations?: RawCelebration[];
	observances?: {
		fast?: boolean;
		abstinence?: boolean;
		ofPrecept?: boolean;
		firstFriday?: boolean;
		firstSaturday?: boolean;
	};
}

/**
 * The bundled US Ordo (src/lib/core/data/ordo/calendar_<year>.json, from scripts/sync-ordo-api.mjs):
 * every year found there is used; other years are computed by calendar1962.ts.
 */
const BUNDLED = import.meta.glob<{ year?: number; days?: RawDay[] }>('./data/ordo/calendar_*.json', {
	eager: true,
	import: 'default'
});

/** The years the bundled Ordo covers, e.g. [2026, 2027, 2028]. */
export const BUNDLED_YEARS: number[] = Object.keys(BUNDLED)
	.map((path) => Number(/calendar_(\d{4})\.json$/.exec(path)?.[1]))
	.filter((y) => y > 0)
	.sort((a, b) => a - b);

export type RosarySetId = 'joyful' | 'sorrowful' | 'glorious';

export interface LiturgicalColor {
	code: string;
	name: string;
	meaning: string;
	accent: string;
	wash: string;
}

export interface MarianAntiphon {
	code: string;
	title: string;
	latin: string;
	english: string;
}

export interface OremusDay {
	date: string;
	displayDate: string;
	weekdayName: string;
	prevDate: string;
	nextDate: string;
	isToday: boolean;
	/** 'ordo' when the bundled Ordo has the day, 'computed' when the 1962 calendar was computed. */
	source: 'ordo' | 'computed';
	feast: string;
	/** The feast in plain English for display (ferias as weekdays, ordinal Sundays); feast stays the Ordo's name. */
	feastTitle: string;
	rankLabel: string;
	seasonCode: string;
	seasonName: string;
	seasonBlurb: string;
	emblem: 'advent' | 'christmas' | 'epiphany' | 'lent' | 'easter' | 'pentecost' | 'ordinary';
	adventCandles: number;
	color: LiturgicalColor;
	commemorations: string[];
	badges: string[];
	marian: MarianAntiphon;
	rosarySet: RosarySetId;
	rosaryReason: string;
	saint: SaintCard;
}

let cachedDays: Map<string, RawDay> | null = null;

/** The day from the bundled Ordo, else from the computed 1962 calendar (any year). */
function rawDay(iso: string): { raw: RawDay; source: OremusDay['source'] } {
	const bundled = loadDays().get(iso);
	if (bundled) return { raw: bundled, source: 'ordo' };
	const c = computeDay(iso);
	return {
		raw: {
			date: c.date,
			weekday: c.weekday,
			season: c.season,
			marian: c.marian,
			celebration: { name: c.celebration.sub ? `${c.celebration.name}<span class="lit-titulus">${c.celebration.sub}</span>` : c.celebration.name, rank: c.celebration.rank, color: c.celebration.color, kind: c.celebration.kind },
			commemorations: c.commemorations.map((name) => ({ name }))
		},
		source: 'computed'
	};
}

function loadDays(): Map<string, RawDay> {
	if (cachedDays) return cachedDays;
	const map = new Map<string, RawDay>();
	for (const parsed of Object.values(BUNDLED)) {
		const list: RawDay[] = Array.isArray(parsed.days) ? parsed.days : [];
		for (const d of list) {
			if (d?.date) map.set(d.date, d);
		}
	}
	cachedDays = map;
	return map;
}

export function todayIso(): string {
	const tz = typeof process !== 'undefined' && process.env?.TZ ? process.env.TZ : undefined;
	const parts = new Intl.DateTimeFormat('en-CA', {
		...(tz ? { timeZone: tz } : {}),
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).formatToParts(new Date());
	const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
	const m = parts.find((p) => p.type === 'month')?.value ?? '11';
	const d = parts.find((p) => p.type === 'day')?.value ?? '26';
	return `${y}-${m}-${d}`;
}

export function validIsoDate(iso?: string | null): string | null {
	if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
	const dt = new Date(`${iso}T12:00:00Z`);
	if (Number.isNaN(dt.getTime())) return null;
	return dt.toISOString().slice(0, 10) === iso ? iso : null;
}

function shiftDate(iso: string, delta: number): string {
	const dt = new Date(`${iso}T12:00:00Z`);
	dt.setUTCDate(dt.getUTCDate() + delta);
	return dt.toISOString().slice(0, 10);
}

const ROSE_COLOR: LiturgicalColor = {
	code: 'roseus',
	name: 'Rose',
	meaning: 'A joyful pause in waiting',
	accent: '#c47589',
	wash: 'rgba(196, 117, 137, 0.14)'
};

const COLORS: Record<string, LiturgicalColor> = {
	albus: {
		code: 'albus',
		name: 'White & Gold',
		meaning: 'Joy, light & glory',
		accent: '#c9a24b',
		wash: 'rgba(201, 162, 75, 0.12)'
	},
	ruber: {
		code: 'ruber',
		name: 'Red',
		meaning: 'Brave love & the Holy Ghost',
		accent: '#b6463c',
		wash: 'rgba(182, 70, 60, 0.13)'
	},
	viridis: {
		code: 'viridis',
		name: 'Green',
		meaning: 'Growing in hope & grace',
		accent: '#4d7c59',
		wash: 'rgba(77, 124, 89, 0.13)'
	},
	violaceus: {
		code: 'violaceus',
		name: 'Violet',
		meaning: 'Quiet waiting & prayer',
		accent: '#7d5a94',
		wash: 'rgba(125, 90, 148, 0.15)'
	},
	roseus: ROSE_COLOR,
	rosaceus: ROSE_COLOR,
	niger: {
		code: 'niger',
		name: 'Black',
		meaning: 'Remembering loved ones in prayer',
		accent: '#78736d',
		wash: 'rgba(120, 115, 109, 0.14)'
	}
};

const ALMA_REDEMPTORIS: MarianAntiphon = {
	code: 'almaap',
	title: 'Alma Redemptoris Mater',
	latin: 'Alma Redemptóris Mater, quæ pérvia cæli porta manes, et stella maris, succúrre cadénti, súrgere qui curat, pópulo: tu quæ genuísti, natúra miránte, tuum sanctum Genitórem, Virgo prius ac postérius, Gabriélis ab ore sumens illud Ave, peccatórum miserére.',
	english: 'Loving Mother of our Redeemer, gate of heaven and star of the sea, help thy falling people who strive to rise again. Thou who, while nature wondered, didst bear thy holy Creator, Virgin before and after, receiving that Ave from Gabriel’s lips, have mercy on us sinners.'
};

const MARIAN: Record<string, MarianAntiphon> = {
	almaap: ALMA_REDEMPTORIS,
	almapp: ALMA_REDEMPTORIS,
	alma: ALMA_REDEMPTORIS,
	ave: {
		code: 'ave',
		title: 'Ave Regina Caelorum',
		latin: 'Ave, Regína cælórum, Ave, Dómina Angelórum: Salve, radix, salve, porta, ex qua mundo lux est orta: Gaude, Virgo gloriósa, super omnes speciósa, Vale, o valde decóra, et pro nobis Christum exóra.',
		english: 'Hail, Queen of Heaven! Hail, Lady of the Angels! Hail, thou root, hail, thou gate from whom unto the world a light has arisen. Rejoice, O glorious Virgin, lovely beyond all others! Farewell, most beautiful maiden, and pray for us to Christ.'
	},
	regina: {
		code: 'regina',
		title: 'Regina Caeli',
		latin: 'Regína cæli, lætáre, allelúia: Quia quem meruísti portáre, allelúia, Resurréxit, sicut dixit, allelúia: Ora pro nobis Deum, allelúia.',
		english: 'Queen of Heaven, rejoice, alleluia! For He whom thou didst merit to bear, alleluia, has risen as He said, alleluia! Pray for us to God, alleluia!'
	},
	salve: {
		code: 'salve',
		title: 'Salve Regina',
		latin: 'Salve, Regína, Mater misericórdiæ, vita, dulcédo, et spes nostra, salve. Ad te clamámus, éxsules fílii Hevæ. Ad te suspirámus, geméntes et flentes in hac lacrimárum valle. Eia, ergo, advocáta nostra, illos tuos misericórdes óculos ad nos convérte. Et Jesum, benedíctum fructum ventris tui, nobis post hoc exsílium osténde. O clemens, O pia, O dulcis Virgo María.',
		english: 'Hail, holy Queen, Mother of mercy, our life, our sweetness, and our hope. To thee do we cry, poor banished children of Eve. To thee do we send up our sighs, mourning and weeping in this valley of tears. Turn then, most gracious advocate, thine eyes of mercy toward us, and after this our exile, show unto us the blessed fruit of thy womb, Jesus. O clement, O loving, O sweet Virgin Mary.'
	}
};

function decodeEntities(s: string): string {
	return s
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&apos;/g, '’')
		.replace(/&nbsp;/g, ' ')
		.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function stripTags(s?: string | null): string {
	if (!s) return '';
	return decodeEntities(s.replace(/<[^>]+>/g, ' '))
		.replace(/\s+/g, ' ')
		.replace(/\s+([,.;:])/g, '$1')
		.trim();
}

function splitFeast(rawName: string): { feast: string; subtitle: string } {
	const m = /^(.*?)<span[^>]*class=["'][^"']*lit-titulus[^"']*["'][^>]*>(.*?)<\/span>/is.exec(rawName);
	if (m) {
		return { feast: stripTags(m[1]), subtitle: stripTags(m[2]) };
	}
	return { feast: stripTags(rawName), subtitle: '' };
}

function seasonInfo(
	code: string,
	iso: string
): {
	name: string;
	blurb: string;
	emblem: OremusDay['emblem'];
	adventCandles: number;
} {
	const c = (code || '').toLowerCase();
	if (c.includes('advent')) {
		const candles = Math.max(1, adventCandles(iso));
		return {
			name: 'Advent',
			blurb: `Waiting joyfully for Baby Jesus · ${candles} ${candles === 1 ? 'candle' : 'candles'} lit`,
			emblem: 'advent',
			adventCandles: candles
		};
	}
	if (c.includes('nativ')) {
		return { name: 'Christmastide', blurb: 'Celebrating Baby Jesus in the manger', emblem: 'christmas', adventCandles: 0 };
	}
	if (c.includes('epiph')) {
		return { name: 'Time after Epiphany', blurb: 'Following the Star to Jesus', emblem: 'epiphany', adventCandles: 0 };
	}
	if (c.includes('septuag')) {
		return { name: 'Septuagesima', blurb: 'Preparing our hearts for Lent', emblem: 'lent', adventCandles: 0 };
	}
	if (c.includes('quadrag') || c.includes('passion')) {
		return { name: c.includes('passion') ? 'Passiontide' : 'Lent', blurb: 'Walking quietly with Jesus toward Easter', emblem: 'lent', adventCandles: 0 };
	}
	if (c.includes('pasch') || c.includes('ascens')) {
		return { name: 'Eastertide', blurb: 'Alleluia! Fifty bright days of Resurrection joy', emblem: 'easter', adventCandles: 0 };
	}
	if (c.includes('pentec') && !c.includes('post')) {
		return { name: 'Pentecost', blurb: 'Filled with the light of the Holy Ghost', emblem: 'pentecost', adventCandles: 0 };
	}
	return { name: 'Time after Pentecost', blurb: 'Growing in God’s love every day', emblem: 'ordinary', adventCandles: 0 };
}

/** Traditional 1962 SSPX 15-mystery Rosary schedule */
function rosaryForDay(weekday: number, season: string, iso: string): { set: RosarySetId; reason: string } {
	// Christmas Day is always Joyful even when it falls on a Friday
	if (iso.endsWith('-12-25')) {
		return { set: 'joyful', reason: 'Christmas Day · Joyful Mysteries' };
	}
	const s = (season || '').toLowerCase();
	if (weekday === 2 || weekday === 5) return { set: 'joyful', reason: weekday === 2 ? 'Monday · Joyful Mysteries' : 'Thursday · Joyful Mysteries' };
	if (weekday === 3 || weekday === 6) return { set: 'sorrowful', reason: weekday === 3 ? 'Tuesday · Sorrowful Mysteries' : 'Friday · Sorrowful Mysteries' };
	if (weekday === 4 || weekday === 7) return { set: 'glorious', reason: weekday === 4 ? 'Wednesday · Glorious Mysteries' : 'Saturday · Glorious Mysteries' };
	// Sunday varies by liturgical season in the traditional 15-mystery cycle
	if (s.includes('advent')) return { set: 'joyful', reason: 'Sunday of Advent · Joyful Mysteries' };
	if (s.includes('nativ')) return { set: 'joyful', reason: 'Sunday in Christmastide · Joyful Mysteries' };
	if (s.includes('epiph')) return { set: 'joyful', reason: 'Sunday after Epiphany · Joyful Mysteries' };
	if (s.includes('septuag')) return { set: 'sorrowful', reason: 'Sunday of Septuagesima · Sorrowful Mysteries' };
	if (s.includes('quadrag') || s.includes('passion')) return { set: 'sorrowful', reason: 'Sunday in Lent · Sorrowful Mysteries' };
	return { set: 'glorious', reason: 'Sunday · Glorious Mysteries' };
}

function rankText(rank?: string): string {
	if (rank === '1') return 'First Class Feast';
	if (rank === '2') return 'Second Class Feast';
	if (rank === '3') return 'Third Class Feast';
	return 'Feria / Daily Commemoration';
}

/** Commemorations worth showing a family: saints, not the ferias or Sundays they displace. */
function shownCommemorations(raw: RawDay): string[] {
	return (raw.commemorations ?? [])
		.map((c) => splitFeast(c.name).feast)
		.filter((n) => n && !/^(Feria|Of the feria)\b|\bSunday\b|\bWeek\b|\bOctave\b|^Ember|Litanies/i.test(n));
}

/**
 * Holy Days of Obligation: Oremus's own rule (calendar1962.ts: the six traditional US Holy Days, every
 * year), or the bundled US Ordo's ofPrecept. The Ordo API drops a Holy Day falling on a Saturday or a
 * Monday (and Ascension Thursday), as the US bishops allow; Oremus keeps them, so the rule is the base.
 */
function holyDay(iso: string, raw?: RawDay): boolean {
	return observancesFor(iso).ofPrecept || Boolean(raw?.observances?.ofPrecept);
}

/** The day's name in plain words: "Tuesday in the 1st week of Advent" for an Advent feria the Ordo only calls "Of the feria". */
function titleFor(feast: string, weekdayName: string, adventWeek: number): string {
	if (/^Of the feria$/i.test(feast) && adventWeek) return `${weekdayName} in the ${ordinal(adventWeek)} week of Advent`;
	return humanizeFeast(feast).replace(' Within The ', ' within the ');
}

/** The rubric badges, in words: subtitle, Holy Day, First Friday/Saturday, fast and abstinence. */
function badgesFor(iso: string, subtitle: string, raw?: RawDay): string[] {
	const obs = observancesFor(iso);
	const badges: string[] = [];
	if (subtitle) badges.push(subtitle);
	if (holyDay(iso, raw)) badges.push('Holy Day of Obligation');
	if (obs.firstFriday) badges.push('First Friday');
	if (obs.firstSaturday) badges.push('First Saturday');
	// Fast and abstinence as the SSPX keeps them, where the table covers the year; else the 1962 law.
	const kept = disciplineFor(iso) ?? obs;
	if (kept.fast) badges.push('Fast Day');
	if (kept.abstinence) badges.push('Abstinence');
	return badges;
}

export function getDay(requestedDate?: string | null): OremusDay {
	const today = todayIso();
	const iso = validIsoDate(requestedDate) ?? today;
	const { raw, source } = rawDay(iso);
	const dt = new Date(`${iso}T12:00:00Z`);
	const weekday = raw.weekday ?? dt.getUTCDay() + 1;
	const weekdayName = dt.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
	const displayDate = dt.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

	const seasonCode = raw.season;
	const season = seasonInfo(seasonCode, iso);
	const colorCode = raw.celebration?.color ?? 'viridis';
	const color = COLORS[colorCode] ?? COLORS.viridis;
	const feastParts = raw.celebration?.name ? splitFeast(raw.celebration.name) : { feast: displayDate, subtitle: '' };
	const feast = feastParts.feast || displayDate;
	const marian = MARIAN[raw.marian ?? 'salve'] ?? MARIAN.salve;
	const rosary = rosaryForDay(weekday, seasonCode, iso);

	const saint = saintCardFor({
		feast,
		subtitle: feastParts.subtitle,
		date: iso,
		season: seasonCode,
		color: colorCode,
		kind: raw.celebration?.kind ?? 'feria'
	});

	return {
		date: iso,
		displayDate,
		weekdayName,
		prevDate: shiftDate(iso, -1),
		nextDate: shiftDate(iso, 1),
		isToday: iso === today,
		source,
		feast,
		feastTitle: titleFor(feast, weekdayName, season.adventCandles),
		rankLabel: rankText(raw.celebration?.rank),
		seasonCode,
		seasonName: season.name,
		seasonBlurb: season.blurb,
		emblem: season.emblem,
		adventCandles: season.adventCandles,
		color,
		commemorations: shownCommemorations(raw),
		badges: badgesFor(iso, feastParts.subtitle, raw),
		marian,
		rosarySet: rosary.set,
		rosaryReason: rosary.reason,
		saint
	};
}

export interface CalendarCell {
	date: string;
	day: number;
	weekday: number;
	feast: string;
	/** The feast in plain English, for display. */
	title: string;
	colorAccent: string;
	colorName: string;
	rank: string;
	isToday: boolean;
	holyDay: boolean;
}

export function getMonth(year: number, month: number): {
	year: number;
	month: number;
	label: string;
	prev: { year: number; month: number };
	next: { year: number; month: number };
	cells: CalendarCell[];
	leadingBlanks: number;
} {
	const today = todayIso();
	const safeYear = Number.isInteger(year) && year >= 1970 && year <= 2199 ? year : Number(today.slice(0, 4));
	const safeMonth = Number.isInteger(month) && month >= 1 && month <= 12 ? month : 1;
	const first = new Date(Date.UTC(safeYear, safeMonth - 1, 1, 12));
	const label = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
	const leadingBlanks = first.getUTCDay();
	const lastDay = new Date(Date.UTC(safeYear, safeMonth, 0, 12)).getUTCDate();
	const cells: CalendarCell[] = [];
	for (let d = 1; d <= lastDay; d++) {
		const iso = `${safeYear}-${String(safeMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
		const { raw } = rawDay(iso);
		const color = COLORS[raw.celebration?.color ?? 'viridis'] ?? COLORS.viridis;
		cells.push({
			date: iso,
			day: d,
			weekday: new Date(`${iso}T12:00:00Z`).getUTCDay(),
			feast: splitFeast(raw.celebration?.name ?? '').feast,
			title: humanizeFeast(splitFeast(raw.celebration?.name ?? '').feast),
			colorAccent: color.accent,
			colorName: color.name,
			rank: raw.celebration?.rank ?? '4',
			isToday: iso === today,
			holyDay: holyDay(iso, raw)
		});
	}
	const prev = safeMonth === 1 ? { year: safeYear - 1, month: 12 } : { year: safeYear, month: safeMonth - 1 };
	const next = safeMonth === 12 ? { year: safeYear + 1, month: 1 } : { year: safeYear, month: safeMonth + 1 };
	return { year: safeYear, month: safeMonth, label, prev, next, cells, leadingBlanks };
}
