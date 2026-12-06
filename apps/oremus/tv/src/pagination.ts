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

/** Splits a long prose paragraph on sentence boundaries so a single-paragraph Gospel fills every TV page evenly. */
function splitLongText(text: string, maxChars: number): string[] {
	if (text.length <= maxChars) return [text];
	const sentences = text.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];
	const chunks: string[] = [];
	let cur = '';
	for (const s of sentences) {
		if (cur && cur.length + 1 + s.length > maxChars) {
			chunks.push(cur);
			cur = s;
		} else {
			cur = cur ? `${cur} ${s}` : s;
		}
	}
	if (cur) chunks.push(cur);
	return chunks;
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
		if (typeof l === 'string' && l.length > splitAt) {
			expanded.push(...splitLongText(l, splitAt));
		} else {
			expanded.push(l);
		}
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

	for (const line of expanded) {
		const n = len(line);
		const onlyHeadingSoFar = current.length === 1 && isHeading(current[0]);
		if (current.length > 0 && !onlyHeadingSoFar && count + n > maxChars) {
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
 * Splits a multi-stanza prayer into comfortable 16:9 TV pages measured in printed rows, keeping stanzas together
 * when they fit and breaking long single-stanza prayers (e.g. Anima Christi) on line boundaries.
 */
export function paginatePrayerText(text: string, maxRows = 11, rowChars = 54): string[][] {
	const lineRows = (line: string) => Math.max(1, Math.ceil(line.length / rowChars));
	const rawStanzas = text
		.trim()
		.split(/\n{2,}/)
		.map((s) => s.trim())
		.filter(Boolean);

	// Break any single stanza that is itself taller than maxRows along its line breaks.
	const stanzas: string[] = [];
	for (const stanza of rawStanzas) {
		const lines = stanza.split('\n');
		const total = lines.reduce((sum, l) => sum + lineRows(l), 0);
		if (total <= maxRows || lines.length === 1) {
			stanzas.push(stanza);
			continue;
		}
		let chunk: string[] = [];
		let rows = 0;
		for (const line of lines) {
			const r = lineRows(line);
			if (chunk.length > 0 && rows + r > maxRows) {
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
		const gap = current.length > 0 ? 0.6 : 0;
		if (current.length > 0 && rows + gap + stanzaRows > maxRows) {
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
