import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { isSaintsDay, saintKind, standInFault } from './stand-ins.ts';

const dataDir = join(dirname(fileURLToPath(import.meta.url)), '../data');

/** Named-saint pictures that must never stand in for an unrelated saint or seasonal feria. */
const NEVER_STAND_IN = new Set(['538', '302', '154', '139', '170', '260']);

describe('day picture choices', () => {
	it('never stands one named saint in for another feast', () => {
		const pics = JSON.parse(readFileSync(join(dataDir, 'day-pictures.json'), 'utf8'));
		const bad: string[] = [];

		for (const year of [2026, 2027, 2028]) {
			const cal = JSON.parse(readFileSync(join(dataDir, `ordo/${year}.json`), 'utf8')).days;
			for (const day of cal) {
				const entry = pics.days[day.date];
				if (!entry) continue;
				const [id] = entry as [string, number];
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
		const pics = JSON.parse(readFileSync(join(dataDir, 'day-pictures.json'), 'utf8'));
		const bad: string[] = [];
		for (const year of [2026, 2027, 2028]) {
			for (const day of JSON.parse(readFileSync(join(dataDir, `ordo/${year}.json`), 'utf8')).days) {
				const feast: string = day.celebration.name.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\u00a0/g, ' ').trim();
				if (!isSaintsDay(feast, day.celebration.kind)) continue;
				const [id] = pics.days[day.date] as [string, number];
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
