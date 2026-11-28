import type { Page } from './server/books.js';

/** A page's words in reading order, split exactly as tools/build_books.py splits them, so each has its time. */
export type Word = { w: string; i: number };
export type Block = { kind: 'heading' | 'para' | 'moral'; lines: Word[][] };

export function blocks(p: Page): Block[] {
	let i = 0;
	const split = (s: string) => s.split('\n').map((line) => line.split(' ').filter(Boolean).map((w) => ({ w, i: i++ })));
	const out: Block[] = [];
	if (p.heading) out.push({ kind: 'heading', lines: split(p.heading) });
	for (const t of p.text) out.push({ kind: 'para', lines: split(t) });
	if (p.moral) out.push({ kind: 'moral', lines: split(p.moral) });
	return out;
}
