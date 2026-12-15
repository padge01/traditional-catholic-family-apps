import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { describe, expect, it, test } from 'vitest';
import type { Part } from './divinum.ts';
import { loadFullMass } from './full-mass.ts';
import { LATIN_ONLY, LOCAL_DATES, LOCAL_FEASTS, answersFor, commemorated, inOrder, localMass, ordoKeeps, samePrayer, type Print } from './local-masses.ts';
import { fold, prayers, reading, verses } from './ordo-texts.ts';
import { collectOf, gospelOf } from './readings.ts';
import { Mass, Year, type Line } from './schema.ts';

const published = new URL('../../web/public/', import.meta.url);
const read = async (path: string) => JSON.parse(readFileSync(new URL(path, published), 'utf8'));
const years = Array.from({ length: 15 }, (_, index) => 2026 + index);
const days = new Map(
	years.flatMap((year) => v.parse(Year, JSON.parse(readFileSync(new URL(`content/calendar/${year}.json`, published), 'utf8'))).days).map((day) => [day.date, day])
);
type OrdoDay = { date: string; celebration: { id: number; source: string; rank: string }; commemorations: { id: number }[] };
const ordo = (year: number, lang: 'en' | 'la'): OrdoDay[] =>
	JSON.parse(readFileSync(new URL(`../data/ordo/${year}${lang === 'la' ? '-la' : ''}.json`, import.meta.url), 'utf8')).days;
const noPrint: Print = () => Promise.reject(new Error('the engine is not run here'));

describe('the rules for the feasts the engine does not print', () => {
	it('hold on 55 dates, and on each the cached Ordo names their celebration and commemoration in both languages', () => {
		expect(Object.fromEntries(LOCAL_FEASTS.map((feast) => [feast.name, Object.keys(feast.dates).length]))).toEqual({
			'Our Lady of the Seven Sorrows in Passiontide': 15,
			'the Seven Sorrows of the Blessed Virgin Mary on a Sunday': 1,
			'St Pius X on a Sunday': 2,
			'St Philip of Jesus': 13,
			'St Turibius of Mogrovejo': 11,
			'St Francis Solanus': 13
		});
		expect(LOCAL_DATES.size).toBe(55);
		const kept: string[] = [];
		for (const year of years) {
			for (const lang of ['en', 'la'] as const) {
				for (const day of ordo(year, lang)) {
					if (ordoKeeps(day.date, day)) kept.push(`${day.date} ${lang}`);
					else expect(LOCAL_DATES.has(day.date), `${day.date} ${lang}`).toBe(false);
				}
			}
		}
		expect(kept).toHaveLength(110);
	});

	it('cover every day of the three US saints and the Passiontide feast, and St Pius X and the September feast only on a Sunday', () => {
		for (const year of years) {
			for (const day of ordo(year, 'en')) {
				const { id } = day.celebration;
				const sunday = new Date(`${day.date}T12:00:00Z`).getUTCDay() === 0;
				if ([5170, 5172, 5173, 2127].includes(id) || ([2124, 2126].includes(id) && sunday)) expect(LOCAL_DATES.has(day.date), day.date).toBe(true);
				else expect(LOCAL_DATES.has(day.date), day.date).toBe(false);
			}
		}
	});

	it('are keyed to the celebration, its source and rank, and the one commemoration the Ordo names', () => {
		const day = ordo(2026, 'la').find((entry) => entry.date === '2026-02-05')!;
		expect(ordoKeeps(day.date, day)).toBe(true);
		const changed = [
			{ ...day, celebration: { ...day.celebration, id: 185 } },
			{ ...day, celebration: { ...day.celebration, source: 'ecclesia' } },
			{ ...day, celebration: { ...day.celebration, rank: '2' } },
			{ ...day, commemorations: [{ id: 186 }] },
			{ ...day, commemorations: [...day.commemorations, { id: 186 }] },
			{ ...day, commemorations: [] }
		];
		for (const other of changed) expect(ordoKeeps(day.date, other)).toBe(false);
		expect(ordoKeeps('2034-02-05', day)).toBe(false);
	});

	it('refuse to put a Mass together when the Ordo names another celebration, or on a date not listed', async () => {
		const answers = answersFor('2026-02-05');
		const other = structuredClone(answers);
		other.la.day.celebration.id = 185;
		await expect(localMass('2026-02-05', noPrint, other)).rejects.toThrow('Review the Mass of St Philip of Jesus on 2026-02-05');
		await expect(localMass('2026-02-06', noPrint, answers)).rejects.toThrow('2026-02-06 has no Mass of its own');
	});
});

describe('putting a Mass together', () => {
	const conclusion = 'Per Dóminum nostrum Iesum Christum, Fílium tuum: qui tecum vivit et regnat in unitáte Spíritus Sancti Deus, per ómnia sǽcula sæculórum.';
	const amen: Line = ['m', '℟.', 'Amen.'];

	it("finds the Ordo's prayer, its conclusion cut short, in the engine's, written out", () => {
		const engine: Line[] = ['Orémus.', 'Deus, qui nos beáti Philíppi Mártyris tui ánnua solemnitáte lætíficas:', conclusion, amen];
		expect(samePrayer('Deus, qui nos beati Philippi Martyris tui annua solemnitate lætificas: Per Dóminum.', engine)).toBe(true);
		expect(samePrayer('Deus, qui nos beáti Agathæ Mártyris tuæ ánnua solemnitáte lætíficas: Per Dóminum.', engine)).toBe(false);
		expect(samePrayer('Deus, qui nos beáti Philíppi Mártyris tui ánnua solemnitáte lætíficas: Per Dóminum.', engine.slice(0, 2))).toBe(false);
	});

	it("sets the day's own prayer after the feast's, under the Ordo's heading, as the engine sets out a commemoration", () => {
		const feast: Line[] = ['Orémus.', 'The feast.', conclusion, amen, 0, 'Orémus.', ['r', 'Commemoratio S. Nicomedis'], 'Another.', conclusion, amen];
		const day: Line[] = ['Orémus.', 'The feria.', conclusion, amen];
		expect(commemorated(feast, day, 'Commemoratio Feriæ')).toEqual(['Orémus.', 'The feast.', conclusion, amen, 0, 'Orémus.', ['r', 'Commemoratio Feriæ'], 'The feria.', conclusion, amen]);
		expect(commemorated(['A secret.', conclusion, amen], ['The feria.', conclusion, amen], 'Commemoratio Feriæ')).toEqual(['A secret.', conclusion, amen, ['r', 'Commemoratio Feriæ'], 'The feria.', conclusion, amen]);
		expect(() => commemorated(['A secret.', amen], ['The feria.', conclusion, amen], 'Commemoratio Feriæ')).toThrow('not in the form expected');
	});

	it("puts each proper in its place in the engine's full order, and stops where a proper is not found once", () => {
		const part = (title: string, la: Line[]): Part => ({ title, la, en: la.map((line) => (typeof line === 'string' ? line.toUpperCase() : line)) });
		const full = [part('Beginning', ['In nómine Patris.']), part('Collect', ['Orémus.', 'Agatha.', amen, 'Kyrie.']), part('Canon', ['Te ígitur.'])];
		const own = [part('Collect', ['Orémus.', 'Agatha.', amen]), part('', ['Communicántes.'])];
		const next = [part('Collect', ['Orémus.', 'Philippus.', 0, 'Agatha.', amen]), part('', ['Communicántes.'])];
		expect(inOrder(full, own, next)).toEqual([full[0], part('Collect', ['Orémus.', 'Philippus.', 0, 'Agatha.', amen, 'Kyrie.']), full[2]]);
		expect(() => inOrder(full, [part('Collect', ['Felícitas.'])], [next[0]])).toThrow('The Collect is not found once in the full order');
		expect(() => inOrder(full, own, [next[0]])).toThrow('A Mass and its order differ in their parts');
	});
});

// One date of each feast: its Mass is linked, the Gospel is the one the Ordo gives, and the commemoration the Ordo names
// is in the Collect, the Secret and the Postcommunion, under the Ordo's heading.
test.each([
	['2026-03-27', 'Our Lady of the Seven Sorrows', 'Septem Dolorum Beatæ Mariæ Virginis', 'John 19:25-27', 'Commemoration of the Feria VI of Passion Week'],
	['2027-03-20', 'Our Lady of the Seven Sorrows', 'Septem Dolorum Beatæ Mariæ Virginis', 'John 19:25-27', 'Commemoration of the Saturday of Passion Week'],
	['2030-09-15', 'Seven Sorrows of the Blessed Virgin Mary', 'Septem Dolorum Beatæ Mariæ Virginis', 'John 19:25-27', 'Commemoration of the XIV Sunday after Pentecost'],
	['2028-09-03', 'St. Pius X', 'S. Pii X Papæ Confessoris', 'John 21:15-17', 'Commemoration of the XIII Sunday after Pentecost'],
	['2034-09-03', 'St. Pius X', 'S. Pii X Papæ Confessoris', 'John 21:15-17', 'Commemoration of the XIV Sunday after Pentecost'],
	['2026-02-05', 'St. Philip of Jesus', 'Sancti Philippi a Iesu Mart.', 'Matt 16, 24-27', 'Commemoration of St. Agatha Virgin and Martyr (omitted at a sung Mass)'],
	['2026-04-27', 'St. Turibius of Mogrovejo', 'Sancti Turibii de Mogroveio Ep. et Conf.', 'Matt 25, 14-23', 'Commemoration of St. Peter Canisius Confessor and Doctor of the Church (omitted at a sung Mass)'],
	['2026-07-24', 'St. Francis Solanus', 'Sancti Francisci Solani Conf.', 'Mark 16, 15-18', 'Commemoration of St. Christina Virgin and Martyr (omitted at a sung Mass)']
] as const)('%s: %s links its own Mass, with the Ordo’s Gospel and commemoration', async (date, feast, title, reference, heading) => {
	const day = days.get(date)!;
	expect(day.feast).toBe(feast);
	expect(day.mass).toBeDefined();
	const mass = v.parse(Mass, await read(`content/missal/${day.mass}.json`));
	expect(mass.title).toBe(title);
	expect(mass.masses).toHaveLength(1);

	const { la, en } = answersFor(date);
	const gospel = gospelOf(mass);
	expect(gospel?.reference).toBe(reference);
	expect(verses(gospel!.reference)).toBe(verses(reading(la.texts.missa.items.evangelia).reference));
	expect(gospel?.lines.some((line) => typeof line === 'string' && line.length > 40)).toBe(true);
	expect(collectOf(mass)?.length).toBeGreaterThan(2);

	const parts = mass.masses[0].parts;
	for (const [title, item] of [['Collect', 'oratio'], ['Secret', 'secreta'], ['Postcommunion', 'postcommunio']] as const) {
		const part = parts.find((p) => p.title === title)!;
		const [own, commemoration, ...more] = prayers(la.texts.missa.items[item]);
		expect(more).toEqual([]);
		// The Latin is the Ordo's, word for word, the engine writing out the conclusion the Ordo cuts short.
		const latin = part.la.filter((line): line is string => typeof line === 'string' && fold(line) !== 'oremus');
		expect(fold(latin.join(' ')), `${title} of ${date}`).toMatch(new RegExp(`^${fold(own.text)}`));
		const at = part.la.findIndex((line) => JSON.stringify(line) === JSON.stringify(['r', commemoration.heading]));
		expect(at, `${title} of ${date}`).toBeGreaterThan(0);
		const after = part.la.slice(at + 1).filter((line): line is string => typeof line === 'string');
		expect(fold(after.join(' '))).toMatch(new RegExp(`^${fold(commemoration.text)}`));
		expect(part.en, `${title} of ${date}`).toContainEqual(['r', heading]);
	}

	const full = await loadFullMass(date, read);
	expect(full?.title).toBe(title);
	const fullCollect = full!.masses[0].parts.find((part) => part.title === 'Collect')!;
	expect(fullCollect.en).toContainEqual(['r', heading]);
	expect(gospelOf(full!)?.reference).toBe(reference);
	// The three first-class feasts keep the Creed; the US saints' third-class Masses have none.
	expect(full!.masses[0].parts.some((part) => part.title === 'Creed')).toBe(!['St. Philip of Jesus', 'St. Turibius of Mogrovejo', 'St. Francis Solanus'].includes(feast));
	if (en.texts.missa.items.oratio) expect(collectOf(mass)).not.toContainEqual(LATIN_ONLY);
});

test("a prayer the Ordo gives in Latin alone, and no Divinum Officium Mass has with an English beside it, stays in Latin, marked so", async () => {
	const mass = v.parse(Mass, await read(`content/missal/${days.get('2026-04-27')!.mass}.json`));
	const collect = collectOf(mass)!;
	expect(collect).toContainEqual(LATIN_ONLY);
	expect(collect.find((line) => typeof line === 'string' && line.startsWith('Ecclésiam tuam, Dómine, beáti Turíbii'))).toBeDefined();
	const lesson = mass.masses[0].parts.find((part) => part.title === 'Lesson')!;
	expect(lesson.en[0]).toEqual(LATIN_ONLY);
	expect(lesson.en.slice(1)).toEqual(lesson.la);
});
