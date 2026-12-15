import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { HOURS, loadOffice } from './office.ts';

const root = join(import.meta.dirname, '../../web/public');
const read = (path: string) => JSON.parse(readFileSync(join(root, path), 'utf8'));

test('every calendar date has eight complete bilingual hours in the shipped books', async () => {
	let count = 0;
	const common = new Map<string, unknown>();
	let current = '';
	let month: unknown;
	async function book(path: string) {
		if (path.includes('/common-')) {
			if (!common.has(path)) common.set(path, read(path));
			return common.get(path);
		}
		if (current !== path) month = read(current = path);
		return month;
	}
	for (let year = 2026; year <= 2040; year++) {
		for (const { date } of read(`content/calendar/${year}.json`).days) {
			for (const { id } of HOURS) {
				const office = await loadOffice(date, id, book);
				if (!office || office.parts.some(part => !part.la.some(Boolean) || !part.en.some(Boolean))) throw new Error(`${date} ${id}`);
				count++;
			}
		}
	}
	expect(count).toBe(43832);
	expect(common.size).toBe(13);
}, 90000);

test('the hour carries its own feast, including first Vespers and the Triduum', async () => {
	const book = async (path: string) => read(path);
	const vigil = await loadOffice('2026-12-24', 'lauds', book);
	expect(vigil?.title).toBe('In Vigilia Nativitatis Domini');
	expect(vigil?.parts[1].en[1]).toEqual(['r', 'Laudes:1 Psalms & antiphons from the Proper of Saints']);
	expect((await loadOffice('2026-12-24', 'vespers', book))?.title).toBe('In Nativitate Domini');
	expect((await loadOffice('2026-04-03', 'lauds', book))?.parts[0].title).toBe('Psalms');
	expect((await loadOffice('2026-03-27', 'compline', book))?.parts.length).toBeGreaterThan(1);
});

test('invalid dates and broken dictionary references never substitute a different hour', async () => {
	expect(await loadOffice('../', 'none', async () => { throw new Error('unexpected read'); })).toBeUndefined();
	expect(await loadOffice('2026-02-29', 'prime', async path => read(path))).toBeUndefined();
	await expect(loadOffice('2026-12-24', 'lauds', async path => path.includes('common-') ? null : read(path))).rejects.toThrow('Incomplete Office');
});
