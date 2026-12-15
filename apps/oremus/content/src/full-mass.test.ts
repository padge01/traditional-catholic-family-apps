import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import * as v from 'valibot';
import { expect, test } from 'vitest';
import { loadFullMass } from './full-mass.ts';
import { gospelOf } from './readings.ts';
import { Mass, Year } from './schema.ts';

const root = new URL('../../web/public/', import.meta.url);
const json = (path: string) => readFileSync(new URL(path, root), 'utf8');
const read = async (path: string) => JSON.parse(json(path));

test('every linked date has its own bilingual order and the same forms, Gospel and preface as the propers', async () => {
	const reads: string[] = [];
	const reader = async (path: string) => {
		reads.push(path);
		return read(path);
	};
	const propers = new Map<string, Mass>();
	const failures: string[] = [];
	let forms = 0;
	for (const file of readdirSync(new URL('content/calendar/', root))) {
		const { days } = v.parse(Year, await read(`content/calendar/${file}`));
		for (const day of days) {
			const full = await loadFullMass(day.date, reader);
			if (!day.mass || !full) {
				if (day.mass || full) failures.push(day.date);
				continue;
			}
			if (!propers.has(day.mass)) propers.set(day.mass, await read(`content/missal/${day.mass}.json`));
			const proper = propers.get(day.mass)!;
			if (full.title !== proper.title || full.masses.length !== proper.masses.length) failures.push(day.date);
			for (const [index, form] of full.masses.entries()) {
				forms++;
				const expected = proper.masses[index];
				const label = `${day.date} ${form.name}`;
				if (form.name !== expected.name || form.parts.some((part) => !part.la.length || !part.en.length)) failures.push(label);
				const gospel = gospelOf({ title: full.title, masses: [form] });
				if (!gospel?.lines.length || gospel.reference !== gospelOf({ title: proper.title, masses: [expected] })?.reference) failures.push(`${label} Gospel`);
				const preface = expected.parts.find((part) => part.title === 'Preface')?.la[0];
				if (Array.isArray(preface) && !form.parts.find((part) => part.title === 'Preface')?.la.some((line) => Array.isArray(line) && line[1] === preface[1])) failures.push(`${label} Preface`);
				if (form.parts.some((part) => part.title === 'Canon') !== (day.feast !== 'Good Friday')) failures.push(`${label} Canon`);
			}
		}
	}
	expect(failures).toEqual([]);
	expect(forms).toBe(5555);
	const files = readdirSync(new URL('content/full-mass/', root)).map((file) => `content/full-mass/${file}`);
	expect(reads.sort()).toEqual(files.sort());
	for (const file of files.filter((path) => !path.endsWith('/index.json'))) {
		const hash = createHash('sha256').update(json(file)).digest('hex').slice(0, 16);
		expect(file).toBe(`content/full-mass/${hash}.json`);
	}
}, 15000);

test('the full order retains the Ordinary, inline rubrics, Communion and Last Gospel around the daily propers', async () => {
	const { masses: [form] } = v.parse(Mass, await loadFullMass('2026-12-06', read));
	expect(form.parts.map((part) => part.title).filter(Boolean)).toEqual([
		'Beginning', 'Introit', 'Kyrie', 'Collect', 'Lesson', 'Gradual', 'Gospel', 'Creed', 'Offertory', 'Secret', 'Preface', 'Canon',
		'Preparation for Communion', 'Communion of the Faithful', 'Communion', 'Post Communion', 'Conclusion', 'Leonine Prayers'
	]);
	const latin = JSON.stringify(form.parts.flatMap((part) => part.la));
	const english = JSON.stringify(form.parts.flatMap((part) => part.en));
	expect(latin).toContain('Sanctus, Sanctus, Sanctus');
	expect(latin).toContain('Communicántes, et memóriam venerántes');
	expect(latin).toContain('Pater noster, qui es in cælis');
	expect(latin).toContain('Ecce Agnus Dei');
	expect(english).toContain('{{He kisses the altar}}');
	expect(english).toContain('FOR THIS IS MY BODY.');
	expect(english).toContain('Behold the Lamb of God');
	expect(english).toContain('In the beginning was the Word');
	expect(english).not.toContain('mpopup.pl');
});

test('a failed dictionary page is retried, and an unlinked feast never falls back to another Mass', async () => {
	let failed = false;
	const reader = async (path: string) => {
		if (!failed && !path.endsWith('/index.json')) {
			failed = true;
			throw new Error('offline');
		}
		return read(path);
	};
	expect(await loadFullMass('2026-02-05', reader)).toBeUndefined();
	expect(await loadFullMass('2041-01-01', reader)).toBeUndefined();
	await expect(loadFullMass('2026-12-25', reader)).rejects.toThrow('offline');
	expect((await loadFullMass('2026-12-25', reader))?.masses).toHaveLength(3);
});
