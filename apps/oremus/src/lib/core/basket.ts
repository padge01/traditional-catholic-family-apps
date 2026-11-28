/**
 * The Catholic Morning Basket: the day's woodcut in The Bible in Pictures and the matching chapter of
 * "Stories From God's Holy Book" in Storybook. Plate and chapter numbers are those apps' own.
 *
 * Feasts first, then the Septuagesima weeks (whose Matins read Genesis), then the Jesse Tree in Advent.
 */
import { anchors, parseIso } from './calendar1962.js';
import { getJesseView } from './jesseTree.js';

export interface BasketLinks {
	/** Plate in The Bible in Pictures. */
	plate?: number;
	/** Chapter of "Stories From God's Holy Book" in Storybook. */
	chapter?: number;
}

const FEASTS: [RegExp, BasketLinks][] = [
	[/Vigil of the Nativity|Christmas Eve/i, { plate: 165, chapter: 12 }],
	[/Nativity of Our Lord|^Christmas/i, { plate: 166, chapter: 12 }],
	[/Holy Innocents/i, { plate: 172, chapter: 13 }],
	[/St\. Stephen/i, { plate: 228 }],
	[/Epiphany/i, { plate: 169, chapter: 13 }],
	[/Holy Family/i, { plate: 173, chapter: 14 }],
	[/Baptism of Our Lord/i, { plate: 175 }],
	[/Purification|Presentation of (Our Lord|the Lord)/i, { plate: 168, chapter: 14 }],
	[/Annunciation/i, { plate: 162, chapter: 12 }],
	[/Visitation/i, { plate: 163, chapter: 12 }],
	[/Nativity of St\. John the Baptist/i, { plate: 164 }],
	[/Beheading of St\. John/i, { plate: 187 }],
	[/^St\. Joseph(,| the Worker|$)/i, { plate: 170, chapter: 14 }],
	[/Transfiguration/i, { plate: 195, chapter: 17 }],
	[/Michael|Guardian Angels|Raphael|Gabriel/i, { chapter: 2 }],
	[/Palm Sunday|Second Sunday of the Passion/i, { plate: 205, chapter: 18 }],
	[/Holy Thursday|Lord'?s Supper|Corpus Christi/i, { plate: 207, chapter: 18 }],
	[/Good Friday|Friday of the Passion and Death/i, { plate: 216, chapter: 19 }],
	[/Holy Saturday/i, { plate: 217, chapter: 19 }],
	[/Exaltation of the Holy Cross|Seven Sorrows/i, { plate: 215, chapter: 19 }],
	[/Low Sunday|Sunday in Albis|Octave Day of Easter/i, { plate: 223, chapter: 20 }],
	[/^Easter|Resurrection|in the Octave of Easter/i, { plate: 218, chapter: 20 }],
	[/^Ascension/i, { plate: 225, chapter: 21 }],
	[/^Pentecost|in the Octave of Pentecost|Whit/i, { plate: 226, chapter: 21 }],
	[/Christ the King|All Saints/i, { plate: 240 }]
];

export function basketFor(iso: string, feast: string): BasketLinks {
	for (const [match, links] of FEASTS) if (match.test(feast)) return links;

	// Septuagesima to Ash Wednesday: the Church reads Creation, Noah and Abraham.
	const a = anchors(Number(iso.slice(0, 4)));
	const n = parseIso(iso);
	if (n >= a.septuagesima && n < a.septuagesima + 7) return { plate: 1, chapter: 1 };
	if (n >= a.septuagesima + 7 && n < a.septuagesima + 14) return { plate: 16, chapter: 4 };
	if (n >= a.septuagesima + 14 && n < a.ashWednesday) return { plate: 28, chapter: 6 };

	// Advent: the Jesse Tree's day.
	const jesse = getJesseView(iso);
	if (jesse.inSeason) {
		const e = jesse.entries[jesse.todayIndex];
		if (e.plate || e.chapter) return { plate: e.plate, chapter: e.chapter };
	}
	return {};
}

/** Base URLs of the sister apps, from VITE_PICTURES_URL and VITE_STORYBOOK_URL; unset hides the link. */
const PICTURES = (import.meta.env.VITE_PICTURES_URL as string | undefined)?.trim() || '';
const STORYBOOK = (import.meta.env.VITE_STORYBOOK_URL as string | undefined)?.trim() || '';

function withParams(base: string, params: Record<string, string | number | null>): string {
	const u = new URL(base, 'http://x');
	for (const [k, v] of Object.entries(params)) {
		if (v === null) u.searchParams.set(k, '');
		else u.searchParams.set(k, String(v));
	}
	const qs = u.searchParams.toString().replace(/=(&|$)/g, '$1');
	return /^https?:/i.test(base) ? `${u.origin}${u.pathname}?${qs}` : `${u.pathname}?${qs}`;
}

export function picturesLink(plate: number | undefined, tv: boolean): string | null {
	if (!PICTURES || !plate) return null;
	return withParams(PICTURES, tv ? { plate, tv: null } : { plate });
}

export function storybookLink(chapter: number | undefined, tv: boolean): string | null {
	if (!STORYBOOK || !chapter) return null;
	const params: Record<string, string | number | null> = { play: 'stories-holy-book', chapter };
	if (tv) params.tv = null;
	return withParams(STORYBOOK, params);
}
