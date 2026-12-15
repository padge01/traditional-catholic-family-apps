/**
 * Pure TV pagination helpers: keeps every prayer, Gospel reading, and Litany fitting cleanly
 * on a 16:9 television screen with zero vertical scrolling traps.
 */
import { LAMB_OF_GOD, LET_US_PRAY, LITANY_OPENING, type Bi, type Litany } from '@oremus/content/rosary';
import type { Line } from '@oremus/content/schema';

type LitanyRow = { call: Bi; resp?: Bi };
export type LitanyPage =
	| { kind: 'invocations'; includeOpening: boolean; columns: 2 | 3; items: LitanyRow[] }
	| { kind: 'closing' };

/**
 * How a litany page is set: three columns for Our Lady's short calls, two for the others. `rowChars` is about how many
 * characters fill a row of a column, `lead` the row's height and `gap` the space after each call, in points.
 */
export const LITANY_TYPE = {
	2: { text: 'text-[17px] leading-[22px]', rowChars: 38, lead: 22, gap: 4 },
	3: { text: 'text-[16px] leading-[21px]', rowChars: 24, lead: 21, gap: 4 }
} as const;
/** The height a column may fill, in points, between the litany's heading and the player below it. */
const COLUMN_HEIGHT = 370;
const LANGUAGES = ['en', 'la', 'ga'] as const;

const rowHeight = (row: LitanyRow, columns: 2 | 3, lang: keyof Bi) => {
	const { rowChars, lead, gap } = LITANY_TYPE[columns];
	return Math.ceil(`${row.call[lang]}${row.resp ? ` ${row.resp[lang]}` : ''}`.length / rowChars) * lead + gap;
};

/** The height a column of calls takes on the screen, in points. */
export const columnHeight = (rows: LitanyRow[], columns: 2 | 3, lang: keyof Bi) =>
	rows.reduce((sum, row) => sum + rowHeight(row, columns, lang), 0);

/**
 * Splits a month's litany into TV pages: as many pages of calls, in columns, as the longest language needs to keep every
 * column on the screen, then one page for the Lamb of God, the versicle and the prayer.
 */
export function paginateLitany(litany: Litany): LitanyPage[] {
	const columns: 2 | 3 = litany.id === 'our-lady' ? 3 : 2;
	const calls = litany.calls.map((call, i) => ({ call, resp: i === 0 ? litany.resp : undefined }));
	const fits = (rows: LitanyRow[]) =>
		LANGUAGES.every((lang) => litanyColumns(rows, columns, lang).every((col) => columnHeight(col, columns, lang) <= COLUMN_HEIGHT));
	const pages: LitanyPage[] = [];
	for (let start = 0; start < calls.length; ) {
		const opening = pages.length === 0 ? LITANY_OPENING : [];
		let end = start + 1;
		while (end < calls.length && fits([...opening, ...calls.slice(start, end + 1)])) end++;
		pages.push({ kind: 'invocations', includeOpening: pages.length === 0, columns, items: calls.slice(start, end) });
		start = end;
	}
	return [...pages, { kind: 'closing' }];
}

/**
 * How the page after a litany's calls is set: 20 pt, or 18 pt where the Lamb of God, the versicle and the prayer would
 * not fit above the player at 20. `lineChars` is about how many characters fill a line across the page.
 */
export const CLOSING_TYPE = [
	{ text: 'text-[20px] leading-[28px]', lineChars: 66, lead: 28 },
	{ text: 'text-[18px] leading-[25px]', lineChars: 73, lead: 25 }
] as const;
/** The height the closing page may fill, in points, between the litany's heading and the player below it. */
const CLOSING_HEIGHT = 380;

/** The height a litany's closing page takes in one language and type size, in points. */
export function closingHeight(litany: Litany, lang: keyof Bi, type: (typeof CLOSING_TYPE)[number]) {
	const lines = (text: string) => Math.ceil(text.length / type.lineChars) * type.lead;
	const lamb = LAMB_OF_GOD.resps.reduce((sum, resp) => sum + lines(`${LAMB_OF_GOD.call[lang]} ${resp[lang]}`), 0);
	const versicle = lines(`℣. ${litany.versicle.v[lang]}`) + lines(`℟. ${litany.versicle.r[lang]}`);
	const prayer = lines(`${LET_US_PRAY[lang]} ${litany.collect[lang]}`);
	// Gaps of 6 within the Lamb of God and the versicle, 14 between the parts, and the rule after the Lamb of God.
	return lamb + versicle + prayer + 3 * 6 + 3 * 14 + 1;
}

/** The largest closing-page type at which the page fits in that language. */
export const closingType = (litany: Litany, lang: keyof Bi) =>
	CLOSING_TYPE.find((type) => closingHeight(litany, lang, type) <= CLOSING_HEIGHT) ?? CLOSING_TYPE[CLOSING_TYPE.length - 1];

/**
 * Splits a litany page's rows, in order, into columns of as even a height as can be. Long lines (the opening calls, and
 * Irish, which runs longer) then do not push one column off the screen while the others stand short.
 */
export function litanyColumns<T extends LitanyRow>(rows: T[], columns: 2 | 3, lang: keyof Bi): T[][] {
	const heights = rows.map((row) => rowHeight(row, columns, lang));
	const fill = (limit: number) => {
		const cols: T[][] = [[]];
		let height = 0;
		rows.forEach((row, i) => {
			if (height + heights[i] > limit && cols[cols.length - 1].length) {
				cols.push([]);
				height = 0;
			}
			cols[cols.length - 1].push(row);
			height += heights[i];
		});
		return cols;
	};
	let limit = Math.max(0, ...heights);
	while (fill(limit).length > columns) limit++;
	const cols = fill(limit);
	while (cols.length < columns) cols.push([]);
	return cols;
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
	// A paragraph taller than a page (such as the Irish act of faith) is split between words, preferring a sentence's
	// end, into parts that leave a row above them for a heading such as "Gníomh Creidimh:".
	const partChars = Math.max(1, Math.floor((budget - 1.12) / 1.12)) * rowChars;
	const rawStanzas = text
		.trim()
		.split(/\n{2,}/)
		.map((s) => s.trim())
		.filter(Boolean)
		.map((stanza) => stanza.split('\n').flatMap((line) => splitProse(line, partChars)).join('\n'));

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
				// A heading goes over with the words it heads, never alone at the foot of a page.
				const heading = chunk.length > 1 && /:$/.test(chunk[chunk.length - 1]) ? chunk.pop()! : undefined;
				stanzas.push(chunk.join('\n'));
				chunk = heading ? [heading, line] : [line];
				rows = (heading ? lineRows(heading) : 0) + r;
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

/** Splits a line longer than `limit` characters between words, ending a part at a sentence's end once it is well filled. */
function splitProse(line: string, limit: number): string[] {
	if (line.length <= limit) return [line];
	const parts: string[] = [];
	let part = '';
	for (const word of line.split(/\s+/).filter(Boolean)) {
		if (part && (part.length + word.length + 1 > limit || (part.length >= limit * 0.75 && /[.;!?]$/.test(part)))) {
			parts.push(part);
			part = '';
		}
		part += part ? ` ${word}` : word;
	}
	if (part) parts.push(part);
	return parts;
}
