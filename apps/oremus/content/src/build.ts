/**
 * Builds Oremus's content into ../web/public/content, checked against src/schema.ts:
 *
 *   calendar/<year>.json   every day of the year from the SSPX Ordo (US calendar), with its picture and Mass
 *   stories.json           the children's stories, by feast and by season (the build stops if a day would have none)
 *   missal/<id>.json       each distinct Mass, Latin beside English, from Divinum Officium (see src/missal.ts)
 *   pictures.json          the day pictures' titles, artists and notes
 *   ../media/rosary/<file> each mystery's painting, from media/rosary/
 *   ../media/jesse-tree/<file> each Jesse Tree day's painting, from media/jesse-tree/
 *   ../media/<file>        each picture the calendar uses, copied from media/ (the build stops if one is missing or not the size its record gives)
 *
 * The SSPX answers are cached in data/ordo/ so a rebuild needs no network: delete a year's file to fetch it again.
 *   YEARS=2026-2040 pnpm content
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { imageSize } from 'image-size';
import * as v from 'valibot';
import { missal } from './missal.ts';
import { JESSE_TREE } from './jesse-tree.ts';
import { FAMILY_PRAYERS, REGINA_CAELI } from './prayers.ts';
import { ROSARY_SETS } from './rosary/mysteries.ts';
import { gospelOf } from './readings.ts';
import { Pictures, Stories, Year, type Day } from './schema.ts';
import { storyOf } from './stories.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '../web/public/content');
const cache = join(root, 'data/ordo');
const API = 'https://ordo.fsspx.org/api/v1';
const [from, to] = (process.env.YEARS ?? '2026-2040').split('-').map(Number);

type Raw = {
	date: string;
	season: string;
	celebration: { name: string; rank: string; color: string; kind: string; source: string };
	commemorations: { name: string }[];
	/** Church law, and the SSPX's own discipline (Ember days, vigils...) in `fsspx`, which is what the family keeps. */
	observances: { fast: boolean; abstinence: boolean; ofPrecept: boolean; fsspx: { fast: boolean; abstinence: boolean } };
};

/** A year of the Ordo, in English, or in Latin to set beside Divinum Officium's Latin titles. */
async function ordo(year: number, lang: 'en' | 'la' = 'en'): Promise<Raw[]> {
	const file = join(cache, lang === 'en' ? `${year}.json` : `${year}-${lang}.json`);
	if (!existsSync(file)) {
		const res = await fetch(`${API}/calendar/${year}?lang=${lang}&source=civitates-foederatae`, {
			headers: { 'user-agent': 'Oremus/1.0 (family prayer app)', accept: 'application/json' }
		});
		if (!res.ok) throw new Error(`SSPX Ordo ${year}: ${res.status}`);
		mkdirSync(cache, { recursive: true });
		writeFileSync(file, await res.text());
	}
	return JSON.parse(readFileSync(file, 'utf8')).days;
}

/** "St. Hilary <span class="lit-titulus">Bishop…</span>" → the name and its title. */
function split(html: string) {
	const m = /^(.*?)\s*<span class="lit-titulus">(.*?)<\/span>(.*)$/.exec(html);
	const clean = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/ ,/g, ',').trim();
	return m ? { feast: clean(m[1] + ' ' + m[3]), title: clean(m[2]) } : { feast: clean(html), title: undefined };
}

const pictureData = JSON.parse(readFileSync(join(root, 'data/day-pictures.json'), 'utf8'));
const pictures = v.parse(Pictures, pictureData.pictures);
const pictureOf: Record<string, [string, number]> = pictureData.days;
// The children's stories, written for the first Oremus: a feast's own where it has one, otherwise its season's.
const stories = v.parse(Stories, JSON.parse(readFileSync(join(root, 'data/day-stories.json'), 'utf8')));
const years: [number, Raw[]][] = [];
for (let year = from; year <= to; year++) years.push([year, await ordo(year)]);
const masses = await missal(
	years.flatMap(([, days]) => days.map((d) => d.date)),
	join(root, '.cache'),
	join(out, 'missal')
);

// Divinum Officium keeps the general calendar. On a feast of the US or of the Society its Mass may be another day's
// (St Agatha's on St Philip of Jesus's day): when its title does not name the Ordo's feast, the day gets no Mass and is
// listed here to be looked at, not worked around.
const COMMON_WORDS = new Set(['sancti', 'sanctae', 'sanctorum', 'beatae', 'mariae', 'virginis', 'papae', 'confessoris', 'martyris', 'martyrum', 'episcopi', 'ecclesiae', 'doctoris', 'abbatis', 'dominica', 'feria', 'infra', 'hebdomadam', 'post', 'octavam']);
const words = (s: string) =>
	new Set(
		s
			.replace(/<[^>]+>/g, ' ')
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase()
			.replace(/æ/g, 'ae')
			.match(/[a-z]{3,}/g)
			?.filter((w) => !COMMON_WORDS.has(w))
	);
const unlike: string[] = [];
for (const [year, raw] of years) {
	const latin = new Map((await ordo(year, 'la')).map((d) => [d.date, d]));
	for (const d of raw) {
		const ordoName = latin.get(d.date)!.celebration.name;
		const mass = masses.get(d.date)!;
		if (d.celebration.source === 'ecclesia' || [...words(ordoName)].some((w) => words(mass.mass.title).has(w))) continue;
		masses.delete(d.date);
		unlike.push(`${d.date}  ${split(d.celebration.name).feast}  (Divinum Officium: ${mass.mass.title})`);
	}
}
// Every Mass a day keeps must give Today its Gospel, announced and with its text.
const noGospel = [...masses]
	.filter(([, m]) => {
		const g = gospelOf(m.mass);
		return !g?.announce || !g.lines.some((l) => typeof l === 'string');
	})
	.map(([date]) => date);
if (noGospel.length) throw new Error(`no Gospel found in the Mass of ${noGospel.join(', ')}`);
if (unlike.length) console.log(`No Mass from Divinum Officium on ${unlike.length} days, for its feast is another:\n  ${unlike.join('\n  ')}`);

mkdirSync(join(out, 'calendar'), { recursive: true });
const storied = new Set<string>();
for (const [year, raw] of years) {
	const days: Day[] = raw.map((d) => {
		const { feast, title } = split(d.celebration.name);
		if (!storyOf(stories, { feast, season: d.season })) throw new Error(`no story for ${d.date}: data/day-stories.json has none for ${feast} or for the season ${d.season}`);
		storied.add(feast);
		return {
			date: d.date,
			season: d.season,
			feast,
			...(title ? { title } : {}),
			rank: d.celebration.rank as Day['rank'],
			color: d.celebration.color as Day['color'],
			kind: d.celebration.kind,
			commemorations: d.commemorations.map((c) => split(c.name).feast),
			holyDay: d.observances.ofPrecept,
			fast: d.observances.fsspx.fast,
			abstinence: d.observances.fsspx.abstinence,
			...(masses.has(d.date) ? { mass: masses.get(d.date)!.id } : {}),
			...(pictureOf[d.date] ? { picture: pictureOf[d.date][0] } : {})
		};
	});
	const checked = v.parse(Year, { year, source: 'ordo.fsspx.org (civitates-foederatae)', days });
	writeFileSync(join(out, `calendar/${year}.json`), JSON.stringify(checked));
	console.log(year, checked.days.length, 'days');
}
writeFileSync(join(out, 'pictures.json'), JSON.stringify(pictures));
writeFileSync(join(out, 'stories.json'), JSON.stringify(stories));
// A story is found by the Ordo's name for its feast: one whose feast no day bears (a name the Ordo has changed) is never
// read, and is listed here to be looked at.
const unread = Object.keys(stories.feasts).filter((feast) => !storied.has(feast));
if (unread.length) console.log(`Stories no day reads, for no feast bears their name:\n  ${unread.join('\n  ')}`);

// The pictures themselves: only those the calendar uses, and every one of them at the size its record gives, so a
// thumbnail never stands in for the real picture.
const media = join(root, '../web/public/media');
const missing = Object.values(pictures).filter((p) => !existsSync(join(root, 'media', p.file)));
if (missing.length) throw new Error(`pictures missing from content/media: ${missing.map((p) => p.file).join(', ')}`);
const wrong = Object.values(pictures).flatMap((p) => {
	const { width, height } = imageSize(readFileSync(join(root, 'media', p.file)));
	return width === p.w && height === p.h ? [] : [`${p.file} is ${width}×${height}, not ${p.w}×${p.h}`];
});
if (wrong.length) throw new Error(`pictures the wrong size: ${wrong.join(', ')}`);
rmSync(media, { recursive: true, force: true });
for (const p of Object.values(pictures)) {
	mkdirSync(dirname(join(media, p.file)), { recursive: true });
	copyFileSync(join(root, 'media', p.file), join(media, p.file));
}
console.log('pictures', Object.keys(pictures).length);

// The Rosary's paintings, one for each mystery, checked against the sizes the mysteries give.
const paintings = Object.values(ROSARY_SETS).flatMap((set) => set.mysteries);
const unlikePaintings = paintings.flatMap((m) => {
	const file = join(root, 'media/rosary', m.art);
	if (!existsSync(file)) return [`${m.art} is missing from content/media/rosary`];
	const { width, height } = imageSize(readFileSync(file));
	return width === m.w && height === m.h ? [] : [`${m.art} is ${width}×${height}, not ${m.w}×${m.h}`];
});
if (unlikePaintings.length) throw new Error(`Rosary paintings: ${unlikePaintings.join(', ')}`);
mkdirSync(join(media, 'rosary'), { recursive: true });
for (const m of paintings) copyFileSync(join(root, 'media/rosary', m.art), join(media, 'rosary', m.art));
console.log('Rosary paintings', paintings.length);

// The Jesse Tree's paintings, one for each day of December 1 to 25, checked against the sizes the days give.
const unlikeJesse = JESSE_TREE.flatMap((d) => {
	const file = join(root, 'media/jesse-tree', d.art);
	if (!existsSync(file)) return [`${d.art} is missing from content/media/jesse-tree`];
	const { width, height } = imageSize(readFileSync(file));
	return width === d.w && height === d.h ? [] : [`${d.art} is ${width}×${height}, not ${d.w}×${d.h}`];
});
if (unlikeJesse.length) throw new Error(`Jesse Tree paintings: ${unlikeJesse.join(', ')}`);
mkdirSync(join(media, 'jesse-tree'), { recursive: true });
for (const d of JESSE_TREE) copyFileSync(join(root, 'media/jesse-tree', d.art), join(media, 'jesse-tree', d.art));
console.log('Jesse Tree paintings', JESSE_TREE.length);

// The Prayers' paintings: verify every referenced painting's dimensions, and copy unique ones from media/prayers/.
const allPrayers = [...FAMILY_PRAYERS, REGINA_CAELI];
const unlikePrayers = allPrayers.flatMap((p) => {
	const file = join(root, 'media', p.art);
	if (!existsSync(file)) return [`${p.art} is missing from content/media`];
	const { width, height } = imageSize(readFileSync(file));
	return width === p.w && height === p.h ? [] : [`${p.art} is ${width}×${height}, not ${p.w}×${p.h}`];
});
if (unlikePrayers.length) throw new Error(`Prayer paintings: ${unlikePrayers.join(', ')}`);
let copiedPrayerPaintings = 0;
for (const p of allPrayers) {
	if (!p.art.startsWith('prayers/')) continue;
	const dst = join(media, p.art);
	mkdirSync(dirname(dst), { recursive: true });
	copyFileSync(join(root, 'media', p.art), dst);
	copiedPrayerPaintings++;
}
console.log('Prayer paintings', allPrayers.length, `(${copiedPrayerPaintings} unique)`);
