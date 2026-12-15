/**
 * Pure TV pagination helpers: keeps every prayer, Gospel reading, and Litany fitting cleanly
 * on a 16:9 television screen with zero vertical scrolling traps.
 */
import type { Litany } from '@oremus/content/rosary';
import type { Line } from '@oremus/content/schema';

export type LitanyPage =
	| { kind: 'invocations'; includeOpening: boolean; columns: 2 | 3; items: { call: { en: string; la: string }; resp?: { en: string; la: string } }[] }
	| { kind: 'closing' };

/** Splits a month's Litany into 3 crisp TV pages (2 invocation pages in columns, 1 Lamb of God + versicle + collect page). */
export function paginateLitany(litany: Litany): LitanyPage[] {
	const columns: 2 | 3 = litany.id === 'our-lady' ? 3 : 2;
	const calls = litany.calls.map((call, i) => ({
		call,
		resp: i === 0 ? litany.resp : undefined
	}));
	const split = Math.ceil(calls.length / 2);
	return [
		{ kind: 'invocations', includeOpening: true, columns, items: calls.slice(0, split) },
		{ kind: 'invocations', includeOpening: false, columns, items: calls.slice(split) },
		{ kind: 'closing' }
	];
}

function splitMissalLine(line: Exclude<Line, 0>, limit: number): Line[] {
	const text = typeof line === 'string' ? line : line[0] === 'm' ? line[2] : line[1];
	if (text.length <= limit) return [line];
	const chunks: string[] = [];
	let chunk = '';
	for (const word of text.match(/(?:\{\{.*?\}\}|\S)+/g) ?? []) {
		if (chunk && (chunk.length + word.length + 1 > limit || (chunk.length >= limit * 0.75 && /[.!?]$/.test(chunk)))) {
			chunks.push(chunk);
			chunk = '';
		}
		chunk += chunk ? ` ${word}` : word;
	}
	if (chunk) chunks.push(chunk);
	return chunks.map((body, index): Line => {
		if (typeof line === 'string') return body;
		if (line[0] === 'm') return index === 0 ? ['m', line[1], body] : body;
		if (line[0] === 'h' && line[2] && index === 0) return ['h', body, line[2]];
		return [line[0], body];
	});
}

/**
 * Splits Missal lines into comfortable TV-sized reading pages without leaving an orphaned heading alone on a page.
 * With `rowChars` (about how many characters fill one printed row), each line costs the whole rows it takes plus the gap
 * after it, so short verse lines and rubrics are measured as the space they really use on screen.
 */
export function paginateMissalLines(lines: Line[], maxChars = 480, rowChars?: number): Line[][] {
	// Measured in rows, a split paragraph also pays for its last part-row and gap, so it splits a little earlier.
	const splitAt = rowChars ? Math.max(rowChars, maxChars - rowChars - Math.round(rowChars / 3)) : maxChars;
	const expanded: Line[] = [];
	for (const l of lines) {
		if (l === 0) continue;
		expanded.push(...splitMissalLine(l, splitAt));
	}
	if (!expanded.length) return [];

	const pages: Line[][] = [];
	let current: Line[] = [];
	let count = 0;

	const textLen = (l: Line): number => {
		if (typeof l === 'string') return l.length;
		if (Array.isArray(l)) return l.slice(1).join(' ').length;
		return 0;
	};
	const len = (l: Line): number => {
		const n = textLen(l);
		if (!rowChars) return n;
		return Math.max(1, Math.ceil(n / rowChars)) * rowChars + Math.round(rowChars / 3);
	};
	const isHeading = (l: Line) => Array.isArray(l) && l[0] === 'h';

	for (const [index, line] of expanded.entries()) {
		const n = len(line);
		const next = expanded[index + 1];
		const needed = isHeading(line) && next ? n + len(next) : n;
		if (current.length > 0 && !isHeading(current[current.length - 1]) && count + needed > maxChars) {
			pages.push(current);
			current = [];
			count = 0;
		}
		current.push(line);
		count += n;
	}
	if (current.length) pages.push(current);
	return pages;
}

/**
 * Splits a multi-stanza prayer into comfortable 16:9 TV pages measured in printed rows, accounting for inter-line
 * gaps and optional reserved header rows (`seasonNote`, two-line family note) so nothing clips in `overflow-hidden`.
 */
export function paginatePrayerText(
	text: string,
	{ reservedRows = 0, maxRows = 10, rowChars = 50, stanzaGap = 0.7 }: { reservedRows?: number; maxRows?: number; rowChars?: number; stanzaGap?: number } = {}
): string[][] {
	const budget = Math.max(4, maxRows - reservedRows);
	const lineRows = (line: string) => Math.max(1, Math.ceil(line.length / rowChars)) * 1.12;
	const rawStanzas = text
		.trim()
		.split(/\n{2,}/)
		.map((s) => s.trim())
		.filter(Boolean);

	// Break any single stanza that is itself taller than budget along its line breaks.
	const stanzas: string[] = [];
	for (const stanza of rawStanzas) {
		const lines = stanza.split('\n');
		const total = lines.reduce((sum, l) => sum + lineRows(l), 0);
		if (total <= budget || lines.length === 1) {
			stanzas.push(stanza);
			continue;
		}
		let chunk: string[] = [];
		let rows = 0;
		for (const line of lines) {
			const r = lineRows(line);
			if (chunk.length > 0 && rows + r > budget) {
				stanzas.push(chunk.join('\n'));
				chunk = [line];
				rows = r;
			} else {
				chunk.push(line);
				rows += r;
			}
		}
		if (chunk.length) stanzas.push(chunk.join('\n'));
	}

	const pages: string[][] = [];
	let current: string[] = [];
	let rows = 0;

	for (const stanza of stanzas) {
		const stanzaRows = stanza.split('\n').reduce((sum, l) => sum + lineRows(l), 0);
		const gap = current.length > 0 ? stanzaGap : 0;
		if (current.length > 0 && rows + gap + stanzaRows > budget) {
			pages.push(current);
			current = [stanza];
			rows = stanzaRows;
		} else {
			current.push(stanza);
			rows += gap + stanzaRows;
		}
	}
	if (current.length) pages.push(current);
	return pages.length ? pages : [['']];
}
