import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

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
});
