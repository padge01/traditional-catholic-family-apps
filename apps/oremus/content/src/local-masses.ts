/**
 * The Masses of the days the Society and the United States keep above the general calendar, which the Divinum Officium
 * engine does not print under the rubrics of 1960 (it prints the feria, the Sunday or another saint). Each is put
 * together from named, real parts and never from words of our own:
 *
 *   from the engine   the feast's Mass as the engine prints it on another day, with the prayers of the day it displaces
 *                     (the feria's or the Sunday's, from the engine's own Mass of that date) as the commemoration
 *   from the Ordo     the propers the SSPX Ordo itself gives for the date, set into the engine's order of Mass
 *
 * A rule holds for the dates listed and only while the Ordo names that celebration and that commemoration on them; the
 * Ordo's Latin is set beside every prayer, the preface and the Gospel reference, and the build stops where they part.
 * CONTENT-REVIEW.md records each feast's sources and what a priest or a printed missal should still confirm.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Part } from './divinum.ts';
import { chant, fold, introit, plain, prayers, reading, verses, words, type OrdoAnswer } from './ordo-texts.ts';
import type { Line } from './schema.ts';

export const RUBRICS_1960 = 'Rubrics 1960 - 1960';
export const RUBRICS_USA = 'Rubrics 1960 - 2020 USA';
export const DIVINO_AFFLATU = 'Divino Afflatu - 1954';

/** One printing of the engine: a date under one of its rubric versions. */
export type Run = { date: string; version: string };
export type Printed = { title: string; parts: Part[] };
/** Prints a run's propers. */
export type Print = (run: Run) => Promise<Printed>;
export type Answers = { la: OrdoAnswer; en: OrdoAnswer };

type Feast = {
	name: string;
	celebration: number;
	source: 'fsspx' | 'civitates-foederatae';
	rank: '1' | '3';
	/** Each date, with the one commemoration the Ordo names on it. */
	dates: Record<string, number>;
} & (
	| {
			from: 'engine';
			/** The engine's printing of the feast's own Mass, and the title it must bear. */
			feast: Run;
			title: string;
			/** Whose order of Mass (Gloria, Creed, preface) is kept: the feast's printing, or the date's own. */
			order: 'feast' | 'day';
			/** The title the date's own Mass must bear, for its first prayers to be the commemoration's. */
			day: RegExp;
			/** Another printing's chants between the readings, where the season changes them. */
			gradual?: Run;
	  }
	| {
			from: 'ordo';
			/** The engine's Mass whose order (Gloria, preface, dismissal) the propers are set into, and its title. */
			order: (date: string) => Run;
			orderTitle: string;
	  }
);

const on = (commemoration: number, dates: string[]) => Object.fromEntries(dates.map((date) => [date, commemoration]));
const yearly = (commemoration: number, day: string, years: number[]) => on(commemoration, years.map((year) => `${year}-${day}`));
const SEVEN_SORROWS = { feast: { date: '2026-09-15', version: RUBRICS_1960 }, title: 'Septem Dolorum Beatæ Mariæ Virginis' };

export const LOCAL_FEASTS: Feast[] = [
	{
		name: 'Our Lady of the Seven Sorrows in Passiontide',
		celebration: 2127,
		source: 'fsspx',
		rank: '1',
		dates: {
			...on(507, ['2026-03-27', '2028-04-07', '2029-03-23', '2030-04-12', '2031-04-04', '2033-04-08', '2034-03-31', '2035-03-16', '2036-04-04', '2037-03-27', '2038-04-16', '2039-04-01', '2040-03-23']),
			...on(508, ['2027-03-20', '2032-03-20'])
		},
		from: 'engine',
		...SEVEN_SORROWS,
		order: 'feast',
		day: /^(Feria Sexta|Sabbato) infra Hebdomadam Passionis$/,
		gradual: { date: '2026-03-27', version: DIVINO_AFFLATU }
	},
	{
		name: 'the Seven Sorrows of the Blessed Virgin Mary on a Sunday',
		celebration: 2126,
		source: 'fsspx',
		rank: '1',
		dates: on(109, ['2030-09-15']),
		from: 'engine',
		...SEVEN_SORROWS,
		order: 'feast',
		day: /^Dominica XIV Post Pentecosten\b/
	},
	{
		name: 'St Pius X on a Sunday',
		celebration: 2124,
		source: 'fsspx',
		rank: '1',
		dates: { ...on(108, ['2028-09-03']), ...on(109, ['2034-09-03']) },
		from: 'engine',
		feast: { date: '2026-09-03', version: RUBRICS_1960 },
		title: 'S. Pii X Papæ Confessoris',
		order: 'day',
		day: /^Dominica XI(II|V) Post Pentecosten\b/
	},
	{
		name: 'St Philip of Jesus',
		celebration: 5170,
		source: 'civitates-foederatae',
		rank: '3',
		dates: yearly(185, '02-05', [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2035, 2036, 2037, 2038, 2039]),
		from: 'ordo',
		order: (date) => ({ date, version: RUBRICS_1960 }),
		orderTitle: 'S. Agathæ Virginis et Martyris'
	},
	{
		name: 'St Turibius of Mogrovejo',
		celebration: 5172,
		source: 'civitates-foederatae',
		rank: '3',
		dates: yearly(230, '04-27', [2026, 2027, 2028, 2029, 2032, 2033, 2034, 2035, 2037, 2039, 2040]),
		from: 'ordo',
		order: (date) => ({ date, version: RUBRICS_1960 }),
		orderTitle: 'S. Petri Canisii Confessoris et Ecclesiæ Doctoris'
	},
	{
		name: 'St Francis Solanus',
		celebration: 5173,
		source: 'civitates-foederatae',
		rank: '3',
		dates: yearly(312, '07-24', [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2034, 2035, 2036, 2037, 2038, 2040]),
		from: 'ordo',
		order: (date) => ({ date, version: RUBRICS_USA }),
		orderTitle: 'S. Sharbel Makhluf, hermit'
	}
];

/** Every date with a Mass of its own, and its feast. */
export const LOCAL_DATES: ReadonlyMap<string, Feast> = new Map(LOCAL_FEASTS.flatMap((feast) => Object.keys(feast.dates).map((date) => [date, feast] as const)));

/** Where the Ordo's own Mass texts for these dates are kept, as it answered: <date>.json in English, <date>-la.json in Latin. */
export const answersFile = (date: string, lang: 'en' | 'la') => join(import.meta.dirname, '../data/ordo/texts', lang === 'en' ? `${date}.json` : `${date}-la.json`);
export function answersFor(date: string): Answers {
	const read = (lang: 'en' | 'la') => JSON.parse(readFileSync(answersFile(date, lang), 'utf8'));
	return { la: read('la'), en: read('en') };
}

type Day = { celebration: { id: number; source: string; rank: string }; commemorations: { id: number }[] };

/** Whether the Ordo still names, on this date, the celebration and the one commemoration its rule was written for. */
export function ordoKeeps(date: string, day: Day): boolean {
	const feast = LOCAL_DATES.get(date);
	return Boolean(feast) && day.celebration.id === feast!.celebration && day.celebration.source === feast!.source && day.celebration.rank === feast!.rank &&
		day.commemorations.length === 1 && day.commemorations[0].id === feast!.dates[date];
}

/** What a reviewer should know of how a Mass was put together. */
export type MassRecord = {
	/** English taken from the engine because the Ordo gives none and the engine's Latin is the same text. */
	borrowed: string[];
	/** Texts the Ordo gives in Latin only, for which no source has the same Latin with an English beside it. */
	latinOnly: string[];
	/** Parts of an engine Mass whose Latin is not, word for word, the Ordo's. */
	differs: string[];
};

export type LocalMass = {
	title: string;
	parts: Part[];
	/** The printing whose order of Mass these propers stand in, and that printing's own propers, part for part. */
	order: Run;
	orderParts: Part[];
	record: MassRecord;
};

/** In the English column where the Ordo has Latin alone; the Latin follows it, so the prayer is never left out. */
export const LATIN_ONLY: Line = ['r', 'The Ordo gives this text in Latin only.'];
/** The Ordo's own English for its rubric on a commemoration at a sung Mass, as it prints it on 5 February and 24 July. */
const SUNG = { la: ' (omittitur in Missa cantata)', en: ' (omitted at a sung Mass)' };

const isAmen = (line: Line) => Array.isArray(line) && line[0] === 'm' && /^amen\.?$/i.test(line[2]);
const isMark = (line: Line): line is ['m', string, string] => Array.isArray(line) && line[0] === 'm';
const isText = (line: Line): line is string => typeof line === 'string';
const stop = (date: string, feast: Feast, what: string): never => {
	throw new Error(`Review the Mass of ${feast.name} on ${date}: ${what}`);
};

/** A part's own prayer: its lines up to the first Amen. Commemorations follow it. */
export function firstPrayer(lines: Line[]): Line[] {
	const end = lines.findIndex(isAmen);
	if (end < 0) throw new Error('A prayer has no Amen');
	return lines.slice(0, end + 1);
}

/** The feast's own prayer, then the day's own as its commemoration under a heading, as the engine sets one out. */
export function commemorated(feast: Line[], day: Line[], heading: string): Line[] {
	const own = firstPrayer(feast);
	const other = firstPrayer(day);
	const led = other.length === 4;
	if (own.length !== other.length || other.length < 3 || other.length > 4 || !other.slice(0, -1).every(isText)) throw new Error('A prayer is not in the form expected');
	return led ? [...own, 0, other[0], ['r', heading], ...other.slice(1)] : [...own, ['r', heading], ...other];
}

/** Whether the Ordo's prayer, which ends its conclusion short ("Per Dóminum."), is this prayer and conclusion written out. */
export function samePrayer(ordo: string, prayer: Line[]): boolean {
	const [text, conclusion, ...more] = prayer.filter(isText).filter((line) => fold(line) !== 'oremus');
	if (!text || !conclusion || more.length) return false;
	const said = fold(ordo);
	return said.startsWith(fold(text)) && said.length > fold(text).length && fold(conclusion).startsWith(said.slice(fold(text).length));
}

const titled = (printed: Printed) => printed.parts.filter((part) => part.title);
const RUBRIC_SPAN = /<span class=["']lit-rubrica["']>[\s\S]*?<\/span>/g;
const PRAYERS = new Set(['Collect', 'Secret', 'Postcommunion']);
const ITEMS: { [title: string]: string } = { Collect: 'oratio', Secret: 'secreta', Postcommunion: 'postcommunio' };
const preface = (part: Part) => part.la.filter(isText).join(' ');
const gospelReference = (lines: Line[]) => lines.findLast((line): line is ['r', string] => Array.isArray(line) && line[0] === 'r' && /\d/.test(line[1]))?.[1] ?? '';

async function fromEngine(feast: Feast & { from: 'engine' }, date: string, print: Print, { la, en }: Answers): Promise<LocalMass> {
	const dayRun = { date, version: RUBRICS_1960 };
	const [day, proper, season] = await Promise.all([print(dayRun), print(feast.feast), feast.gradual && print(feast.gradual)]);
	if (!feast.day.test(day.title)) stop(date, feast, `the engine's Mass of the date is ${day.title}`);
	if (proper.title !== feast.title || (season && season.title !== feast.title)) stop(date, feast, `the engine no longer prints ${feast.title}`);
	const order = feast.order === 'feast' ? proper : day;
	const of = (printed: Printed, title: string) => {
		const found = printed.parts.filter((part) => part.title === title);
		return found.length === 1 ? found[0] : stop(date, feast, `a Mass it is made from has not one ${title}`);
	};
	const differs: string[] = [];
	const parts = order.parts.map((part): Part => {
		if (!part.title || part.title === 'Preface') return part;
		if (PRAYERS.has(part.title)) {
			const ordo = { la: prayers(la.texts.missa.items[ITEMS[part.title]]), en: prayers(en.texts.missa.items[ITEMS[part.title]]) };
			if (ordo.la.length !== 2 || ordo.en.length !== 2) stop(date, feast, `the Ordo's ${part.title} has not one commemoration`);
			const own = of(proper, part.title);
			const other = of(day, part.title);
			if (!samePrayer(ordo.la[0].text, firstPrayer(own.la)) || !samePrayer(ordo.la[1].text, firstPrayer(other.la))) stop(date, feast, `its ${part.title} is not the Ordo's`);
			return { title: part.title, la: commemorated(own.la, other.la, ordo.la[1].heading!), en: commemorated(own.en, other.en, ordo.en[1].heading!) };
		}
		if (part.title === 'Gradual' && season) {
			const chants = of(season, 'Gradual');
			if (!chants.la.some((line) => Array.isArray(line) && line[1] === 'Tractus') || /allel/i.test(words(chants.la))) stop(date, feast, 'its Tract is missing');
			return { ...chants, title: part.title };
		}
		return { ...of(proper, part.title), title: part.title };
	});
	const mass = { title: feast.title, parts };
	const gospel = of(mass, 'Gospel');
	if (verses(gospelReference(gospel.la)) !== verses(reading(la.texts.missa.items.evangelia).reference)) stop(date, feast, "its Gospel is not the Ordo's");
	if (fold(preface(of(mass, 'Preface'))) !== fold(plain(la.texts.missa.items.praefatio.replace(/^<h4>[^<]*<\/h4>/, '')))) stop(date, feast, "its preface is not the Ordo's");
	// The rest is the engine's text of the same Mass. Where it is not the Ordo's word for word, the part is named for review.
	const items = la.texts.missa.items;
	const ordoWords: { [title: string]: () => string } = {
		Introit: () => [introit(items.introit)].map(({ antiphon, verse }) => `${antiphon} ${verse}`)[0],
		Lesson: () => reading(items.epistola).text.join(' '),
		Gradual: () => ['graduale', 'tractus', 'alleluia', 'sequentia'].map((key) => plain((items[key] ?? '').replace(/<h4[^>]*>[^<]*<\/h4>/, '').replace(RUBRIC_SPAN, ' '))).join(' '),
		Gospel: () => reading(items.evangelia).text.join(' '),
		Offertory: () => words(chant(items.offertorium)),
		Communion: () => words(chant(items.communio))
	};
	const engineWords: { [title: string]: (lines: Line[]) => string } = {
		Introit: (lines) => lines.filter(isText).slice(0, 2).join(' '),
		Lesson: (lines) => lines.filter(isText).slice(1).join(' '),
		Gradual: (lines) => words(lines),
		Gospel: (lines) => lines.slice(lines.findLastIndex((line) => Array.isArray(line) && line[0] === 'r')).filter(isText).join(' '),
		Offertory: (lines) => words(lines),
		Communion: (lines) => words(lines)
	};
	for (const part of parts) {
		if (ordoWords[part.title] && fold(ordoWords[part.title]()) !== fold(engineWords[part.title](part.la))) differs.push(part.title);
	}
	return { ...mass, order: feast.order === 'feast' ? feast.feast : dayRun, orderParts: order.parts, record: { borrowed: [], latinOnly: [], differs } };
}

const CHANTS = ['graduale', 'tractus', 'alleluia', 'alleluia-paschale'];
const ORDO_ITEMS = new Set(['introit', 'oratio', 'epistola', ...CHANTS, 'evangelia', 'offertorium', 'secreta', 'praefatio', 'communio', 'postcommunio']);

async function fromOrdo(feast: Feast & { from: 'ordo' }, date: string, print: Print, answers: Answers): Promise<LocalMass> {
	const run = feast.order(date);
	const order = await print(run);
	if (order.title !== feast.orderTitle) stop(date, feast, `the engine's Mass for its order is ${order.title}`);
	const la = answers.la.texts.missa.items;
	const en = answers.en.texts.missa.items;
	const unknown = Object.keys(la).filter((key) => !ORDO_ITEMS.has(key));
	if (unknown.length || Object.keys(en).some((key) => !(key in la))) stop(date, feast, `the Ordo gives parts not expected (${unknown.join(', ')})`);
	const names = titled(order).map((part) => part.title);
	const fixed = ['Introit', 'Collect', undefined, undefined, 'Gospel', 'Offertory', 'Secret', 'Preface', 'Communion', 'Postcommunion'];
	if (names.length !== fixed.length || fixed.some((title, index) => title && title !== names[index])) stop(date, feast, 'the parts of its order are not those expected');
	const record: MassRecord = { borrowed: [], latinOnly: [], differs: [] };

	/** The English of a part the Ordo has in Latin alone: the engine's, where its Latin is the same text; else the Latin. */
	const english = (title: string, latin: Line[], engine: Part): Line[] => {
		if (fold(words(latin)) === fold(words(engine.la))) {
			record.borrowed.push(title);
			return engine.en;
		}
		record.latinOnly.push(title);
		return [LATIN_ONLY, ...latin];
	};
	const marks = (lines: Line[], count: number) => {
		const found = lines.filter(isMark);
		if (found.length !== count) stop(date, feast, 'the answers of its order are not those expected');
		return found;
	};

	const parts = order.parts.map((part): Part => {
		const place = names.indexOf(part.title);
		if (!part.title) return part;
		if (part.title === 'Preface') {
			if (fold(preface(part)) !== fold(plain(la.praefatio.replace(/^<h4>[^<]*<\/h4>/, '')))) stop(date, feast, "its order's preface is not the Ordo's");
			return part;
		}
		if (part.title === 'Introit') {
			const lines = (html: string, frame: Line[]): Line[] => {
				const { reference, antiphon, psalm, verse } = introit(html);
				return [['r', reference], antiphon, ['r', psalm], verse, ...marks(frame, 2), antiphon];
			};
			const latin = lines(la.introit, part.la);
			return { title: part.title, la: latin, en: en.introit ? lines(en.introit, part.en) : english(part.title, latin, part) };
		}
		if (PRAYERS.has(part.title)) {
			const item = ITEMS[part.title];
			const latin = prayers(la[item]);
			const given = en[item] ? prayers(en[item]) : [];
			const led = part.title !== 'Secret';
			// The order's own prayers, Latin beside English, for the English of a prayer the Ordo has in Latin alone.
			const engine: { la: Line[]; en: Line[] }[] = [];
			for (let from = { la: 0, en: 0 }; from.la < part.la.length; ) {
				const next = { la: firstPrayer(part.la.slice(from.la)), en: firstPrayer(part.en.slice(from.en)) };
				engine.push(next);
				from = { la: from.la + next.la.length, en: from.en + next.en.length };
				while (part.la[from.la] === 0) from.la++;
				while (part.en[from.en] === 0) from.en++;
			}
			const frame = { la: { pray: part.la[0], amen: part.la.find(isAmen)! }, en: { pray: part.en[0], amen: part.en.find(isAmen)! } };
			if (led && (!isText(frame.la.pray) || fold(frame.la.pray) !== 'oremus' || !isText(frame.en.pray))) stop(date, feast, `its order's ${part.title} does not open with Oremus`);
			const out: Part = { title: part.title, la: [], en: [] };
			for (const [index, prayer] of latin.entries()) {
				const name = index ? `${part.title} (commemoration)` : part.title;
				let heading: string | undefined;
				if (prayer.heading) {
					heading = given[index]?.heading;
					if (!heading) {
						const [commemoration] = answers.en.day.commemorations;
						const sung = prayer.heading.endsWith(SUNG.la);
						if (!sung && /\(/.test(prayer.heading)) stop(date, feast, 'the heading of its commemoration is not in the form expected');
						heading = `Commemoration ${plain(commemoration.genitive)}${sung ? SUNG.en : ''}`;
					}
				}
				let text: Line[];
				if (given[index]) text = [given[index].text];
				else {
					const same = engine.find((candidate) => samePrayer(prayer.text, candidate.la));
					if (same) {
						record.borrowed.push(name);
						text = same.en.filter(isText).filter((line) => !led || line !== frame.en.pray);
					} else {
						record.latinOnly.push(name);
						text = [LATIN_ONLY, prayer.text];
					}
				}
				const gap: Line[] = index && led ? [0] : [];
				out.la.push(...gap, ...(led ? [frame.la.pray] : []), ...(prayer.heading ? [['r', prayer.heading] as Line] : []), prayer.text, frame.la.amen);
				out.en.push(...gap, ...(led ? [frame.en.pray] : []), ...(heading ? [['r', heading] as Line] : []), ...text, frame.en.amen);
			}
			return out;
		}
		if (part.title === 'Gospel' || place === 2) {
			const gospel = part.title === 'Gospel';
			const lines = (html: string, frame: Line[]): Line[] => {
				const { announce, reference, text } = reading(html);
				const [first, ...rest] = marks(frame, gospel ? 3 : 1);
				return gospel ? [announce, first, ['r', reference], ...text, ...rest] : [announce, ['r', reference], ...text, first];
			};
			const item = gospel ? 'evangelia' : 'epistola';
			const latin = lines(la[item], part.la);
			return { title: part.title, la: latin, en: en[item] ? lines(en[item], part.en) : english(part.title, latin, part) };
		}
		const keys = place === 3 ? CHANTS.filter((key) => la[key]) : [part.title === 'Offertory' ? 'offertorium' : 'communio'];
		const lines = (items: { [key: string]: string }) => keys.flatMap((key, index): Line[] => [...(index ? [0 as const] : []), ...chant(items[key])]);
		const latin = lines(la);
		return { title: part.title, la: latin, en: keys.every((key) => en[key]) ? lines(en) : english(part.title, latin, part) };
	});
	return { title: plain(answers.la.day.celebration.name), parts, order: run, orderParts: order.parts, record };
}

/** The Mass of a date in LOCAL_DATES, from the engine's printings and the Ordo's own answers for that date. */
export async function localMass(date: string, print: Print, answers: Answers): Promise<LocalMass> {
	const feast = LOCAL_DATES.get(date);
	if (!feast) throw new Error(`${date} has no Mass of its own`);
	for (const answer of [answers.la, answers.en]) {
		if (answer.day.date !== date || !ordoKeeps(date, answer.day)) stop(date, feast, 'the Ordo names another celebration or commemoration');
	}
	return feast.from === 'engine' ? fromEngine(feast, date, print, answers) : fromOrdo(feast, date, print, answers);
}

const blockAt = (lines: Line[], block: Line[]) => {
	const [all, wanted] = [lines, block].map((list) => list.map((line) => JSON.stringify(line)));
	for (let at = 0; at + wanted.length <= all.length; at++) if (wanted.every((line, index) => all[at + index] === line)) return at;
	return -1;
};

/**
 * A Mass's propers set into a full printed order of Mass. The order was printed for another Mass: each of that Mass's
 * own propers is found in it, once, and this Mass's part put in its place; everything around them stays the engine's.
 */
export function inOrder(full: Part[], own: Part[], parts: Part[]): Part[] {
	const out = full.map((part) => ({ ...part }));
	if (own.length !== parts.length) throw new Error('A Mass and its order differ in their parts');
	for (const [index, proper] of own.entries()) {
		const next = parts[index];
		if (!proper.title || JSON.stringify(proper) === JSON.stringify(next)) continue;
		const places = out.flatMap((part, at) => {
			const [la, en] = [blockAt(part.la, proper.la), blockAt(part.en, proper.en)];
			return la >= 0 && en >= 0 ? [{ at, la, en }] : [];
		});
		if (places.length !== 1) throw new Error(`The ${proper.title} is not found once in the full order`);
		const [{ at, la, en }] = places;
		out[at] = { title: out[at].title, la: out[at].la.toSpliced(la, proper.la.length, ...next.la), en: out[at].en.toSpliced(en, proper.en.length, ...next.en) };
	}
	return out;
}
