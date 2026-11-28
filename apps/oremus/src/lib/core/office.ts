/**
 * The one shape every liturgical text on the Office page has, whether it is a Mass proper from the
 * SSPX Ordo API (core/missal.ts) or an hour of the bundled Breviary (core/breviary.ts): plain lines,
 * never markup. The page writes them with ordinary text interpolation, so nothing a source sends
 * can become HTML.
 *
 *   0                    a gap between stanzas or parts
 *   'text'               a line of text
 *   ['h', title, note?]  a section heading ("Psalmi", "Epistle") and a small note or citation
 *   ['r', text]          a rubric line (a direction, a psalm's title, a citation)
 *   ['m', mark, text]    a marked line: ℣. ℟. Ant. Benedictio.
 *   ['i', text]          a line that opens with a red initial (a prayer, a hymn stanza)
 *   ['v', text]          a psalm verse
 *
 * Inside any text, {{…}} wraps words in the other colour: rubric red in a line of ink, ink in a
 * rubric line.
 */
export type OfficeLine =
	| 0
	| string
	| ['h', string]
	| ['h', string, string]
	| ['r', string]
	| ['m', string, string]
	| ['i', string]
	| ['v', string];

/** One row of the page: the Latin beside the vernacular. Either side may be empty. */
export type OfficeRow = [OfficeLine[], OfficeLine[]];

/** How the two languages are shown. */
export type OfficeMode = 'vernacular' | 'latin' | 'both';

export interface InlinePart {
	text: string;
	rubric: boolean;
}

// {{…}}, the signs of the cross and the dagger, and a lone * or + (the pause in a psalm verse, the
// small cross at "lábia + mea").
const INLINE = /\{\{(.*?)\}\}|([✠✙‡†])|(^|\s)([*+])(?=\s|$)/g;

/**
 * A line's text as stretches of ink and rubric. `rubricLine` turns it round: the line is red and
 * {{…}} marks the words in ink.
 */
export function inlineParts(text: string, rubricLine = false): InlinePart[] {
	const parts: InlinePart[] = [];
	const push = (t: string, rubric: boolean) => {
		if (!t) return;
		const last = parts.at(-1);
		if (last && last.rubric === rubric) last.text += t;
		else parts.push({ text: t, rubric });
	};
	let at = 0;
	for (const m of text.matchAll(INLINE)) {
		push(text.slice(at, m.index), rubricLine);
		if (m[1] !== undefined) push(m[1], !rubricLine);
		else if (m[2]) push(m[2], true);
		else {
			push(m[3], rubricLine);
			push(m[4], true);
		}
		at = m.index + m[0].length;
	}
	push(text.slice(at), rubricLine);
	return parts;
}

/** The words of a line alone, for a title or a test. */
export function lineText(line: OfficeLine): string {
	if (line === 0) return '';
	const text = typeof line === 'string' ? line : line[0] === 'm' ? `${line[1]} ${line[2]}` : line[1];
	return text.replace(/\{\{(.*?)\}\}/g, '$1');
}

/** Whether a line can be stored and shown: the right shape, and text only. */
export function validLine(line: unknown): line is OfficeLine {
	const text = (s: unknown) => typeof s === 'string' && !/[<>]/.test(s);
	if (line === 0) return true;
	if (typeof line === 'string') return text(line);
	if (!Array.isArray(line) || !line.every(text)) return false;
	const [kind] = line as string[];
	if (kind === 'h') return line.length === 2 || line.length === 3;
	if (kind === 'm') return line.length === 3;
	return (kind === 'r' || kind === 'i' || kind === 'v') && line.length === 2;
}
