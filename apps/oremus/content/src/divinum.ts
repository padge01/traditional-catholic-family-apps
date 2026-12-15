/**
 * Reads a Mass as the Divinum Officium engine prints it (missa.pl, Latin beside English) into plain lines.
 * Moved from the first Oremus (apps/oremus/scripts/lib/do-parse.mjs), keeping only what a Mass needs.
 *
 * Nothing of the engine's HTML survives. A stretch printed in red inside a line is wrapped in {{ }}; in a rubric line
 * the same braces mark the words printed in ink.
 */
import type { Line } from './schema.ts';

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', emsp: ' ', ensp: ' ' };

function decode(s: string) {
	return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (_, e: string) => {
		if (e[0] === '#') {
			const code = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
			return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
		}
		return ENTITIES[e.toLowerCase()] ?? '';
	});
}

/** Text as it is stored: no markup characters, no braces of its own, single spaces. */
export const clean = (s: string) => decode(s).replace(/[<>{}︎️]/g, '').replace(/\s+/g, ' ');

const attr = (tag: string, name: string) => new RegExp(`${name}\\s*=\\s*['"]?([^'"\\s>]+)`, 'i').exec(tag)?.[1] ?? '';

type Run = { text: string; red: boolean; size: string; bold: boolean; ink: boolean };
type Look = { tag: string; red: boolean; size: string; bold: boolean; ink: boolean; skip: boolean };

/** A line of the engine's HTML as runs of text with their look. */
function runsOf(html: string): Run[] {
	const runs: Run[] = [];
	const stack: Look[] = [];
	const look = () => ({
		red: stack.some((f) => f.red),
		size: stack.findLast((f) => f.size)?.size ?? '',
		bold: stack.some((f) => f.bold),
		ink: stack.some((f) => f.ink),
		skip: stack.some((f) => f.skip)
	});
	for (const m of html.matchAll(/<\/?([a-zA-Z0-9]+)[^>]*>|[^<]+/g)) {
		const tok = m[0];
		if (tok[0] !== '<') {
			const s = look();
			const text = clean(tok);
			if (s.skip || !text) continue;
			const last = runs.at(-1);
			const red = s.red && !s.ink;
			if (last && last.red === red && last.size === s.size && last.bold === s.bold) last.text += text;
			else runs.push({ text, red, size: s.size, bold: s.bold, ink: s.ink });
			continue;
		}
		const name = m[1].toLowerCase();
		if (tok[1] === '/') {
			const i = stack.findLastIndex((f) => f.tag === name);
			if (i >= 0) stack.length = i;
			continue;
		}
		if (name === 'br') continue;
		const colour = (attr(tok, 'color') || /color\s*:\s*([a-z]+)/i.exec(tok)?.[1] || '').toLowerCase();
		stack.push({
			tag: name,
			red: colour === 'red',
			size: name === 'font' ? attr(tok, 'size') : '',
			bold: name === 'b',
			ink: /class\s*=\s*['"]nigra['"]/i.test(tok),
			skip: colour === 'green' || name === 'script' || name === 'style' || name === 'input'
		});
	}
	return runs;
}

/** Marks that stay as they are in the text; the page colours them itself. */
const GLYPH = /^[✠✙‡†*+]$/;

/** Runs as one string; red stretches go in {{ }} (or the ink ones, in a rubric line). */
function join(runs: Run[], wrapRed = true) {
	let out = '';
	for (const r of runs) {
		const mark = wrapRed ? r.red : !r.red;
		if (mark && r.text.trim() && !GLYPH.test(r.text.trim())) {
			out += `${/^\s/.test(r.text) ? ' ' : ''}{{${r.text.trim()}}}${/\s$/.test(r.text) ? ' ' : ''}`;
		} else out += r.text;
	}
	return out.replace(/\s+/g, ' ').trim();
}

/** One printed line, or `omitted` for a part that is not said today ("Gloria omit."). */
function parseLine(html: string, full: boolean): { line: Line; omitted?: boolean } {
	const runs = runsOf(html).filter((r, i, all) => r.text.trim() || (i > 0 && i < all.length - 1));
	if (!runs.some((r) => r.text.trim())) return { line: 0 };
	const [first, ...rest] = runs;
	const restText = rest.some((r) => r.text.trim());

	if (!first.red && first.size === '-1' && !restText) return { line: 0, omitted: true };

	if (first.red && first.bold && (first.size === '+1' || first.size === '+2')) {
		const next = rest[0];
		// A red initial runs straight into its word: "T" + "o You I lift up my soul".
		if (next && !next.red && next.size !== '-1' && /^\S/.test(next.text)) {
			return { line: join(runs.map((run, index) => (full && index > 0 ? run : { ...run, red: false }))) };
		}
		const title = first.text.trim();
		const note = rest
			.filter((r) => r.size === '-1')
			.map((r) => r.text)
			.join(' ')
			.replace(/\s+/g, ' ')
			.trim();
		const words = join(rest.filter((r) => r.size !== '-1'));
		if (words) return { line: ['i', `${title} ${words}`] };
		return { line: note ? ['h', title, note] : ['h', title] };
	}

	if (first.size === '1' && (first.red || first.ink)) {
		const label = first.text.trim();
		if (first.red && /^\d+(:\d+)?[a-z]?$/.test(label) && restText) return { line: join(rest) };
		if (runs.every((r) => r.size === '1' || !r.text.trim())) return { line: ['r', join(runs, false)] };
		return { line: join(runs) };
	}

	if (first.red && !first.size) {
		if (!rest.some((r) => r.text.trim() && !r.red)) return { line: ['r', join(runs, false)] };
		return { line: ['m', first.text.trim(), join(rest)] };
	}

	return { line: join(runs) };
}

/** A table cell's lines, with no gap at either end and never two together. */
export function parseCell(html: string, full = false): Line[] {
	const said = html
		.replace(/<DIV\b[^>]*>[\s\S]*?<\/DIV>/gi, '')
		.split(/<br\s*\/?>/i)
		.map((line) => parseLine(line, full))
		.filter((p) => !p.omitted)
		.map((p) => p.line);
	const lines = said.filter((l, i) => l !== 0 || (i > 0 && said[i - 1] !== 0));
	while (lines[0] === 0) lines.shift();
	while (lines.at(-1) === 0) lines.pop();
	return lines;
}

/** Latin headings the engine leaves untranslated in the English column. */
const EN_HEADINGS: Record<string, string> = {
	Introitus: 'Introit',
	Oratio: 'Collect',
	Lectio: 'Lesson',
	Epistola: 'Epistle',
	Graduale: 'Gradual',
	Tractus: 'Tract',
	Sequentia: 'Sequence',
	Evangelium: 'Gospel',
	Offertorium: 'Offertory',
	Secreta: 'Secret',
	Praefatio: 'Preface',
	Præfatio: 'Preface',
	Prefatio: 'Preface',
	Communio: 'Communion',
	Postcommunio: 'Postcommunion',
	'Super populum': 'Prayer over the People'
};

export type Part = { title: string; la: Line[]; en: Line[] };

/** A part's heading line, taken off the front: "Evangelium" in Latin, "Gospel" in English. */
function heading(lines: Line[]): [string, Line[]] {
	const h = lines[0];
	return Array.isArray(h) && h[0] === 'h' ? [h[1].trim(), lines.slice(1)] : ['', lines];
}

const omitted = (lines: Line[]) => lines.every((l) => (typeof l === 'string' ? /^omit\.?$/i.test(l.trim()) : Array.isArray(l) && (l[0] === 'h' || (l[0] === 'r' && /^omit\.?$/i.test(l[1].trim())))));

/** The engine's page for one Mass: its Latin title and its parts, Latin beside English. */
export function parseMass(html: string, cell = parseCell): { title: string; parts: Part[] } {
	const title = clean(/<P ALIGN="CENTER">([\s\S]*?)<\/P>/i.exec(html)?.[1].replace(/<(SPAN|BR)\b[\s\S]*$/i, '').replace(/<[^>]+>/g, ' ') ?? '').trim();
	const table = (html.split(/<H2 ID='Missatop'>[^<]*<\/H2>/i)[1] ?? html).split(/<\/TABLE>/i)[0];
	const parts: Part[] = [];
	for (const tr of table.split(/<TR\b[^>]*>/i).slice(1)) {
		const cells = [...tr.matchAll(/<TD\b[^>]*>([\s\S]*?)(?=<TD\b|<\/TR>|$)/gi)].map((m) => cell(m[1].replace(/<\/TD>\s*$/i, '')));
		if (cells.length < 2) continue;
		const [laTitle, la] = heading(cells[0]);
		const [enTitle, en] = heading(cells[1]);
		if ((!la.length && !en.length) || (omitted(cells[0]) && omitted(cells[1]))) continue;
		parts.push({ title: EN_HEADINGS[enTitle] ?? (enTitle || EN_HEADINGS[laTitle] || laTitle), la, en });
	}
	return { title, parts };
}
