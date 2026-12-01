/**
 * A page's words in reading order. The book builder (tools/) splits the text exactly this way when it times the
 * reading, so word i on the page is spoken at `times[i]`.
 */
export type PageText = { heading?: string; text: string[]; moral?: string };
export type Word = { w: string; i: number };
export type Block = { kind: 'heading' | 'para' | 'moral'; lines: Word[][] };

export function blocks(page: PageText): Block[] {
	let i = 0;
	const split = (s: string) =>
		s.split('\n').map((line) =>
			line
				.split(' ')
				.filter(Boolean)
				.map((w) => ({ w, i: i++ }))
		);
	const out: Block[] = [];
	if (page.heading) out.push({ kind: 'heading', lines: split(page.heading) });
	for (const t of page.text) out.push({ kind: 'para', lines: split(t) });
	if (page.moral) out.push({ kind: 'moral', lines: split(page.moral) });
	return out;
}

/** How many words are read aloud on a page: the number of times its reading must have. */
export function wordCount(page: PageText): number {
	return blocks(page).reduce((n, b) => n + b.lines.reduce((m, l) => m + l.length, 0), 0);
}
