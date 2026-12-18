import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import PAPER from './paper.json';

it('keeps the page head and manifest paper the same as the pages', () => {
	const css = readFileSync(join(import.meta.dirname, '../global.css'), 'utf8');
	const backgrounds = [...css.matchAll(/--background:\s*(#[0-9a-f]{6})/gi)].map(([, colour]) => colour.toLowerCase());
	expect(backgrounds).toEqual([PAPER.day, PAPER.evening]);
});
