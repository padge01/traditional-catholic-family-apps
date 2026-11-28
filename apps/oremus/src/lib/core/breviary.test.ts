import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HOURS, hourForTime, hourPath, officeOf, resolveRows, validHour, yearPath, type BreviaryDay, type StoredRow } from './breviary.js';
import { lineText, validLine, type OfficeLine, type OfficeRow } from './office.js';
import { BUNDLED_YEARS } from './ordo.js';

const ROOT = join(process.cwd(), 'static');
const read = <T>(path: string): T => JSON.parse(readFileSync(join(ROOT, path), 'utf8')) as T;
const common = read<Record<string, OfficeLine[]>>('/breviary/common.json');
const yearOf = (date: string) => read<Record<string, BreviaryDay>>(yearPath(date));

function hourOf(date: string, hour: (typeof HOURS)[number]['id']): OfficeRow[] {
	const day = yearOf(date)[date.slice(5)];
	const path = hourPath(day.h[HOURS.findIndex((h) => h.id === hour)])!;
	return resolveRows(read<StoredRow[]>(path), common);
}
const words = (rows: OfficeRow[], side: 0 | 1) => rows.flatMap((r) => r[side].map(lineText)).join('\n');

describe('The Breviary: hours and offices', () => {
	it('knows the eight hours and the one for the time of day', () => {
		expect(HOURS.map((h) => h.id)).toEqual(['matins', 'lauds', 'prime', 'terce', 'sext', 'none', 'vespers', 'compline']);
		expect([0, 6, 8, 10, 12, 15, 18, 22].map(hourForTime)).toEqual(['matins', 'lauds', 'prime', 'terce', 'sext', 'none', 'vespers', 'compline']);
		expect(validHour('vespers')).toBe('vespers');
		expect(validHour('../../etc')).toBeNull();
	});

	it('finds an hour’s file only for a well-formed name', () => {
		expect(hourPath('aZ4fAOrI_c')).toBe('/breviary/h/az/aZ4fAOrI_c.json');
		expect(hourPath('../secret')).toBeNull();
		expect(hourPath('')).toBeNull();
	});

	it('puts the common texts back in their places', () => {
		const rows: StoredRow[] = [[[[['m', 'Ant.', 'Iubiláte']], 'ps97', [['m', 'Ant.', 'Iubiláte']]], [[['m', 'Ant.', 'Make a joyful noise']], 'missing']]];
		const out = resolveRows(rows, { ps97: [['r', 'Psalmus 97'], ['v', 'Cantáte Dómino']] });
		expect(out).toEqual([
			[
				[['m', 'Ant.', 'Iubiláte'], ['r', 'Psalmus 97'], ['v', 'Cantáte Dómino'], ['m', 'Ant.', 'Iubiláte']],
				[['m', 'Ant.', 'Make a joyful noise']]
			]
		]);
	});

	it('gives Vespers and Compline to the next day’s office at first Vespers', () => {
		const day: BreviaryDay = { t: 'Sanctæ Mariæ Sabbato', r: 'IV. classis', e: { t: 'Dominica I Adventus', r: 'I. classis' }, h: [] };
		expect(officeOf(day, 'none').t).toBe('Sanctæ Mariæ Sabbato');
		expect(officeOf(day, 'vespers').t).toBe('Dominica I Adventus');
		expect(officeOf({ ...day, e: undefined }, 'compline').t).toBe('Sanctæ Mariæ Sabbato');
	});
});

describe('The bundled Breviary (static/breviary)', () => {
	it('has all eight hours for every day the Ordo is bundled for', () => {
		const index = read<{ years: number[]; hours: string[]; languages: string[] }>('/breviary/index.json');
		expect(index.hours).toEqual(HOURS.map((h) => h.id));
		expect(index.languages).toEqual(['la', 'en']);
		for (const y of BUNDLED_YEARS) {
			expect(index.years).toContain(y);
			const table = yearOf(`${y}-01-01`);
			const leap = new Date(Date.UTC(y, 1, 29)).getUTCMonth() === 1;
			expect(Object.keys(table)).toHaveLength(leap ? 366 : 365);
			for (const [md, day] of Object.entries(table)) {
				expect(day.t, `${y}-${md}`).toBeTruthy();
				expect(day.h, `${y}-${md}`).toHaveLength(8);
				for (const id of day.h) expect(existsSync(join(ROOT, hourPath(id)!)), `${y}-${md} ${id}`).toBe(true);
			}
		}
	});

	it('holds only plain, well-formed lines, with every common text it names', () => {
		for (const lines of Object.values(common)) for (const line of lines) expect(validLine(line)).toBe(true);
		// A spread of days through the three years, every hour of each.
		const table = yearOf('2027-01-01');
		const days = Object.values(table).filter((_d, i) => i % 9 === 0);
		for (const day of days) {
			for (const id of day.h) {
				for (const row of read<StoredRow[]>(hourPath(id)!)) {
					expect(row).toHaveLength(2);
					for (const cell of row) {
						for (const part of cell) {
							if (typeof part === 'string') expect(common[part], part).toBeDefined();
							else for (const line of part) expect(validLine(line), JSON.stringify(line)).toBe(true);
						}
					}
				}
			}
		}
	});

	it('prays St. Sylvester’s Lauds on 26 November 2026, in Latin and in English', () => {
		const day = yearOf('2026-11-26')['11-26'];
		expect(day.t).toBe('S. Silvestri Abbatis');
		expect(day.r).toBe('III. classis');
		const lauds = hourOf('2026-11-26', 'lauds');
		const la = words(lauds, 0);
		const en = words(lauds, 1);
		expect(la).toContain('Deus ✠ in adiutórium meum inténde.');
		expect(la).toContain('Psalmus 97');
		expect(la).toContain('Benedíctus ✠ Dóminus, Deus Israël');
		expect(la).toContain('Clementíssime Deus, qui sanctum Silvéstrum Abbátem');
		expect(en).toContain('O God, ✠ come to my assistance;');
		expect(en).toContain('Glory be to the Father, and to the Son, * and to the Holy Ghost.');
		expect(en).toContain('Blessed be the Lord ✠ God of Israel');
		expect(en).toContain('Most merciful God, Who when the holy Abbot Sylvester');
		// Latin and English keep step, row for row.
		expect(lauds.every(([a, b]) => a.length > 0 && b.length > 0)).toBe(true);
	});

	it('has each hour’s own canticle and parts', () => {
		expect(words(hourOf('2026-11-26', 'matins'), 0)).toContain('Te Deum laudámus');
		expect(words(hourOf('2026-11-26', 'matins'), 1)).toContain('Reading 3');
		expect(words(hourOf('2026-11-26', 'prime'), 1)).toContain('Martyrology');
		expect(words(hourOf('2026-11-26', 'terce'), 0)).toContain('Nunc, Sancte, nobis, Spíritus,');
		expect(words(hourOf('2026-11-26', 'terce'), 0)).toContain('Psalmus 72(1-9)');
		expect(words(hourOf('2026-11-26', 'sext'), 0)).toContain('Rector potens, verax Deus,');
		expect(words(hourOf('2026-11-26', 'none'), 0)).toContain('Rerum, Deus, tenax vigor,');
		expect(words(hourOf('2026-11-26', 'vespers'), 0)).toContain('Magníficat ✠ * ánima mea Dóminum.');
		expect(words(hourOf('2026-11-26', 'vespers'), 1)).toContain('My soul ✠ * doth magnify the Lord.');
		const compline = hourOf('2026-11-26', 'compline');
		expect(words(compline, 0)).toContain('Nunc dimíttis ✠ servum tuum, Dómine');
		expect(words(compline, 1)).toContain('Now ✠ thou dost dismiss thy servant, O Lord');
		expect(words(compline, 0)).toContain('Salve, Regína');
	});

	it('keeps first Vespers of Advent on the Saturday before', () => {
		const saturday = yearOf('2026-11-28')['11-28'];
		expect(saturday.e?.t).toBe('Dominica I Adventus');
		expect(words(hourOf('2026-11-28', 'vespers'), 0)).toContain('Creátor alme síderum,');
	});
});
