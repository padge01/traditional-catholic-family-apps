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

/** Splits Missal lines into comfortable TV-sized reading pages without leaving an orphaned heading alone on a page. */
export function paginateMissalLines(lines: Line[], maxChars = 480): Line[][] {
	const expanded: Line[] = [];
	for (const l of lines) {
		if (l === 0) continue;
		if (typeof l === 'string' && l.length > maxChars) {
			expanded.push(...splitLongText(l, maxChars));
		} else {
			expanded.push(l);
		}
	}
	if (!expanded.length) return [];

	const pages: Line[][] = [];
	let current: Line[] = [];
	let count = 0;

	const len = (l: Line): number => {
		if (typeof l === 'string') return l.length;
		if (Array.isArray(l)) return l.slice(1).join(' ').length;
		return 0;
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
