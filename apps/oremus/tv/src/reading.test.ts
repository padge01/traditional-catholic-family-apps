import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadFullMass } from '@oremus/content/full-mass';
import { HOURS, loadOffice } from '@oremus/content/office';
import type { Line, Mass, Year } from '@oremus/content/schema';
import { describe, expect, it } from 'vitest';
import { liftHeading, massForm, readingPages, samePart, turnPage } from './reading';

const content = join(import.meta.dirname, '../../web/public/content');
const read = async (path: string) => JSON.parse(readFileSync(join(content, '..', path), 'utf8'));
const calendar: Year = JSON.parse(readFileSync(join(content, 'calendar/2026.json'), 'utf8'));

function propers(date: string): Mass {
	const day = calendar.days.find((entry) => entry.date === date);
	return JSON.parse(readFileSync(join(content, `missal/${day?.mass}.json`), 'utf8'));
}

function words(lines: Line[]) {
	return lines.map((line) => Array.isArray(line) ? line.slice(1).join(' ') : line || '').join(' ').replace(/\s+/g, ' ').trim();
}

describe('TV Mass and Office reader', () => {
	it('includes the ordinary in the full Mass but not the propers', async () => {
		const date = '2026-12-25';
		const full = await loadFullMass(date, read);
		expect(full?.masses).toHaveLength(3);
		const { parts } = massForm(full!, '2');
		const canon = parts.find((part) => part.title === 'Canon');
		expect(massForm(propers(date), '2').parts.some((part) => part.title === 'Canon')).toBe(false);
		for (const language of ['en', 'la'] as const) {
			const [section] = readingPages([canon!], language);
			expect(section.pages.length).toBeGreaterThan(1);
			expect(words(section.pages.flat())).toBe(words(canon![language]));
		}
	});

	it('reads each hour in both languages, lifting its opening heading only once', async () => {
		for (const { id } of HOURS) {
			const office = await loadOffice('2026-12-25', id, read);
			expect(office?.parts.length).toBeGreaterThan(1);
			for (const language of ['en', 'la'] as const) {
				const [opening] = readingPages(office!.parts, language);
				expect(`${opening.title} ${words(opening.pages.flat())}`).toBe(words(office!.parts[0][language]));
			}
		}
	});

	it('opens the requested Christmas Mass or defaults to the same Mass as Today', () => {
		const mass = propers('2026-12-25');
		for (const raw of [null, '0', '-1', '1.5', '4']) expect(massForm(mass, raw).index).toBe(2);
		for (const [index, form] of mass.masses.entries()) {
			const selected = massForm(mass, String(index + 1));
			expect(selected.index).toBe(index);
			expect(selected.parts.every((part) => part.title)).toBe(true);
			expect(words(selected.parts.flatMap((part) => part.en))).toBe(words(form.parts.flatMap((part) => part.en)));
		}
	});

	it.each(['en', 'la'] as const)('keeps every word, rubric and response in %s through long Holy Week sections', (language) => {
		for (const date of ['2026-03-29', '2026-04-03', '2026-04-04']) {
			const { parts } = massForm(propers(date), null);
			const sections = readingPages(parts, language);
			expect(sections.some(({ pages }) => pages.length > 5)).toBe(true);
			for (const [index, { pages }] of sections.entries()) {
				expect(words(pages.flat())).toBe(words(parts[index][language]));
				for (const page of pages) {
					expect(words(page).length).toBeLessThanOrEqual(528 + 48);
					expect(words(page).replace(/\{\{.*?\}\}/g, '')).not.toMatch(/\{\{|\}\}/);
				}
			}
		}
	});

	it('turns forward and back across section boundaries, stopping at both ends', () => {
		const { parts } = massForm(propers('2026-12-25'), '1');
		const sections = readingPages(parts, 'en');
		const positions = sections.flatMap(({ pages }, section) => pages.map((_, page) => ({ section, page })));
		expect(positions.length).toBeGreaterThan(parts.length);
		for (const [index, position] of positions.entries()) {
			expect(turnPage(sections, position, -1)).toEqual(positions[index - 1]);
			expect(turnPage(sections, position, 1)).toEqual(positions[index + 1]);
		}
		expect(turnPage([], { section: 0, page: 0 }, 1)).toBeUndefined();
	});

	it('keeps the reader on the same part when switching Mass or between propers and the full Mass', async () => {
		const date = '2026-12-25';
		const propersOnly = massForm(propers(date), '1').parts;
		const full = massForm((await loadFullMass(date, read))!, '1').parts;
		const gospel = propersOnly.findIndex((part) => part.title === 'Gospel');
		expect(gospel).toBeGreaterThan(0);
		expect(full[samePart(propersOnly, gospel, full)].title).toBe('Gospel');
		expect(propersOnly[samePart(full, samePart(propersOnly, gospel, full), propersOnly)].title).toBe('Gospel');
		const dawn = massForm(propers(date), '2').parts;
		expect(dawn[samePart(propersOnly, gospel, dawn)].title).toBe('Gospel');
		const canon = full.findIndex((part) => part.title === 'Canon');
		expect(samePart(full, canon, propersOnly)).toBe(0);
		expect(samePart([], 0, propersOnly)).toBe(0);
	});

	it('prefers the part in the same place when a title repeats', () => {
		const part = (title: string) => ({ title, en: [], la: [] }) as unknown as Parameters<typeof liftHeading>[0];
		const from = [part('Prayer'), part('Lesson'), part('Prayer')];
		expect(samePart(from, 2, [part('Lesson'), part('Prayer'), part('Prayer')])).toBe(2);
		expect(samePart(from, 2, [part('Prayer'), part('Lesson')])).toBe(0);
	});

	it('lifts the opening heading the same way for the phone text and the TV pages', async () => {
		const office = await loadOffice('2026-12-25', 'vespers', read);
		for (const language of ['en', 'la'] as const) {
			const [opening] = readingPages(office!.parts, language);
			const lifted = liftHeading(office!.parts[0], language);
			expect(opening.title).toBe(lifted.title);
			expect(words(opening.pages.flat())).toBe(words(lifted.lines));
		}
	});
});
