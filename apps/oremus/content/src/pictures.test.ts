import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { DayPictures, pictureOf } from './pictures.ts';
import { Year } from './schema.ts';
import { isSaintsDay, KIND_PICTURES, saintKind, standInFault } from './stand-ins.ts';

const dataDir = join(dirname(fileURLToPath(import.meta.url)), '../data');
const pics = v.parse(DayPictures, JSON.parse(readFileSync(join(dataDir, 'day-pictures.json'), 'utf8')));
const years = Array.from({ length: 15 }, (_, index) => 2026 + index);
const published = years.flatMap((year) => {
	const file = new URL(`../../web/public/content/calendar/${year}.json`, import.meta.url);
	return v.parse(Year, JSON.parse(readFileSync(file, 'utf8'))).days;
});
const originals = published.filter((day) => pics.days[day.date]);
const byDate = new Map(published.map((day) => [day.date, day.picture]));

/** Named-saint pictures that must never stand in for an unrelated saint or seasonal feria. */
const NEVER_STAND_IN = new Set(['538', '302', '154', '139', '170', '260']);

describe('day picture choices', () => {
	it('repeats only pictures selected for the same Ordo occasion in 2026–2028', () => {
		for (const [group, choices] of Object.entries(pics.repeats)) {
			for (const [name, ids] of Object.entries(choices)) {
				const matches = originals.filter((day) => {
					const label = day.title ? `${day.feast} — ${day.title}` : day.feast;
					const sameGroup = group === day.kind || group === `${day.kind}:${day.season}`;
					return name === label && (sameGroup || (name === 'Saturday of Our Lady' && day.kind === 'feria'));
				});
				expect(matches.map((day) => pics.days[day.date][0]), `${group} ${name}`).toEqual(expect.arrayContaining(ids));
			}
		}
	});

	it('uses only previously selected group pictures appropriate to each saint or vigil', () => {
		const used = new Set(Object.values(pics.days).map(([id]) => id));
		for (const choices of Object.values(pics.standIns)) {
			for (const [name, ids] of Object.entries(choices)) {
				for (const id of ids) {
					expect(used.has(id) && KIND_PICTURES[id]?.(saintKind(name)), `${name}: ${id}`).toBe(true);
				}
			}
		}
	});

	it('uses seasonal exceptions only from that season, never a named saint or an unlisted occasion', () => {
		for (const [group, choices] of Object.entries(pics.seasonal)) {
			const [kind, season] = group.split(':');
			const sameSeason = originals.filter((day) => day.season === season && (day.kind === kind || kind === 'festum'));
			const used = new Set(sameSeason.map((day) => pics.days[day.date][0]));
			for (const [name, ids] of Object.entries(choices)) {
				for (const id of ids) {
					expect(used.has(id), `${group} ${name}: ${id}`).toBe(true);
					expect(pics.pictures[id].title).not.toMatch(/\bSaints? [A-Z]/);
				}
			}
			expect(pictureOf(pics, { date: '2030-01-01', kind, season, feast: 'Unknown occasion' })).toBeUndefined();
		}
	});

	it('never stands one named saint in for another feast', () => {
		const bad: string[] = [];

		for (const year of years) {
			const cal = JSON.parse(readFileSync(join(dataDir, `ordo/${year}.json`), 'utf8')).days;
			for (const day of cal) {
				const id = byDate.get(day.date)!;
				if (!NEVER_STAND_IN.has(id)) continue;
				const title: string = pics.pictures[id]?.title ?? '';
				const m = /^(?:Saint|St\.?)\s+([A-Za-z]+)/i.exec(title);
				const feast: string = day.celebration.name.replace(/<[^>]+>/g, '');
				if (m && !feast.toLowerCase().includes(m[1].toLowerCase())) {
					bad.push(`${day.date} ${feast} -> ${title}`);
				}
			}
		}

		expect(bad).toEqual([]);
	});

	it("gives a saint's day only a stand-in of the right kind: never another named saint, nor the betrayal", () => {
		const bad: string[] = [];
		for (const year of years) {
			for (const day of JSON.parse(readFileSync(join(dataDir, `ordo/${year}.json`), 'utf8')).days) {
				const feast: string = day.celebration.name.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\u00a0/g, ' ').trim();
				if (!isSaintsDay(feast, day.celebration.kind)) continue;
				const id = byDate.get(day.date)!;
				const fault = standInFault(id, pics.pictures[id].title, feast);
				if (fault) bad.push(`${day.date} ${feast} -> ${pics.pictures[id].title}: ${fault}`);
			}
		}
		expect(bad).toEqual([]);
	});

	it('tells the kind of saint from the Ordo', () => {
		expect(saintKind('St. Cecilia Virgin and Martyr')).toEqual({ woman: true, man: false, martyr: true, virgin: true });
		expect(saintKind('St. Stanislaus Bishop and Martyr')).toEqual({ woman: false, man: true, martyr: true, virgin: false });
		expect(saintKind('St. Martha Virgin')).toMatchObject({ woman: true, martyr: false });
		expect(saintKind('St. Elizabeth of Hungary Queen and Widow')).toMatchObject({ woman: true, man: false });
		expect(saintKind('Sts. Perpetua and Felicity Martyrs')).toMatchObject({ woman: true, martyr: true });
		expect(saintKind('St. Bartholomew the Apostle')).toMatchObject({ man: true, martyr: true });
		expect(saintKind('St. John Mary Vianney')).toMatchObject({ woman: false, man: true });
		// Our Lady in a saint's title says nothing about the saint.
		expect(saintKind('St. Anne Mother of the Blessed Virgin Mary')).toMatchObject({ woman: true, virgin: false });
		expect(saintKind('St. Joseph Spouse of the Blessed Virgin Mary')).toEqual({ woman: false, man: true, martyr: false, virgin: false });
		expect(saintKind('St. Gabriel of the Sorrowful Virgin')).toEqual({ woman: false, man: true, martyr: false, virgin: false });
		expect(standInFault('389', 'Female Martyrs and Saints Worshipping the Lamb', 'St. Teresa of Avila Virgin')).toBe('a stand-in of the wrong kind');
		expect(standInFault('1', 'The Denial of Saint Peter', 'St. Didacus Confessor')).toBe('names Saint Peter');
		expect(standInFault('501', 'Saint John the Baptist', 'Beheading of St. John the Baptist')).toBeUndefined();
	});
});
