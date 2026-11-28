/**
 * Reads one day of the Divine Office as the Divinum Officium engine prints it
 * (officium.pl, command=prayOmnes, Latin beside English) into plain structured lines.
 *
 * Nothing of the engine's HTML survives: every line becomes one of the OfficeLine shapes in
 * src/lib/core/office.ts, text only. A stretch printed in the rubric colour inside a line is
 * wrapped in {{ }}; in a rubric line the same braces mark words printed in ink.
 *
 * @typedef {0 | string | ['h', string] | ['h', string, string] | ['r', string] | ['m', string, string] | ['i', string] | ['v', string]} Line
 * @typedef {{ lines: Line[], psalm: boolean }} Segment
 * @typedef {[Segment[], Segment[]]} Row  Latin, then English.
 */

export const HOURS = /** @type {const} */ ([
	['Matutinum', 'matins'],
	['Laudes', 'lauds'],
	['Prima', 'prime'],
	['Tertia', 'terce'],
	['Sexta', 'sext'],
	['Nona', 'none'],
	['Vespera', 'vespers'],
	['Completorium', 'compline']
]);

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', emsp: ' ', ensp: ' ' };

function decode(s) {
	return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e) => {
		if (e[0] === '#') {
			const code = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
			return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
		}
		return ENTITIES[e.toLowerCase()] ?? '';
	});
}

/** Text as it is stored: no markup characters, no braces of its own, single spaces. */
function clean(s) {
	return decode(s)
		.replace(/[<>{}\uFE0E\uFE0F]/g, '')
		.replace(/\s+/g, ' ');
}

const attr = (tag, name) => new RegExp(`${name}\\s*=\\s*['"]?([^'"\\s>]+)`, 'i').exec(tag)?.[1] ?? '';

/**
 * A line of the engine's HTML as runs of text with their look.
 * @returns {{ text: string, red: boolean, size: string, bold: boolean, ink: boolean }[]}
 */
function runsOf(html) {
	const runs = [];
	/** @type {{ tag: string, red: boolean, size: string, bold: boolean, ink: boolean, skip: boolean }[]} */
	const stack = [];
	const look = () => {
		const s = { red: false, size: '', bold: false, ink: false, skip: false };
		for (const f of stack) {
			if (f.red) s.red = true;
			if (f.size) s.size = f.size;
			if (f.bold) s.bold = true;
			if (f.ink) s.ink = true;
			if (f.skip) s.skip = true;
		}
		return s;
	};
	for (const m of html.matchAll(/<\/?([a-zA-Z0-9]+)[^>]*>|[^<]+/g)) {
		const tok = m[0];
		if (tok[0] !== '<') {
			const s = look();
			if (s.skip) continue;
			const text = clean(tok);
			if (!text) continue;
			const last = runs.at(-1);
			const red = s.red && !s.ink;
			if (last && last.red === red && last.size === s.size && last.bold === s.bold) last.text += text;
			else runs.push({ text, red, size: s.size, bold: s.bold, ink: s.ink });
			continue;
		}
		const name = m[1].toLowerCase();
		if (tok[1] === '/') {
			for (let i = stack.length - 1; i >= 0; i--) {
				if (stack[i].tag === name) {
					stack.length = i;
					break;
				}
			}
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

/** Runs as one string; `red` stretches go in {{ }} (or the ink ones, in a rubric line). */
function join(runs, wrapRed = true) {
	let out = '';
	for (const r of runs) {
		const mark = wrapRed ? r.red : !r.red;
		const text = r.text;
		if (mark && text.trim() && !GLYPH.test(text.trim())) {
			const lead = /^\s*/.exec(text)[0];
			const tail = /\s*$/.exec(text)[0];
			out += `${lead ? ' ' : ''}{{${text.trim()}}}${tail ? ' ' : ''}`;
		} else out += text;
	}
	return out.replace(/\s+/g, ' ').trim();
}

/**
 * One printed line. Returns null for a line to leave out, and marks psalm verses (verse: true) so
 * the caller can find where a psalm runs.
 * @returns {{ line: Line, verse?: boolean, omitted?: boolean } | null}
 */
export function parseLine(html) {
	const runs = runsOf(html).filter((r, i, all) => r.text.trim() || (i > 0 && i < all.length - 1));
	if (!runs.some((r) => r.text.trim())) return { line: 0 };
	const first = runs[0];
	const rest = runs.slice(1);
	const restText = rest.some((r) => r.text.trim());

	// "Preces Feriales{omittitur}": a part that is not said today.
	if (!first.red && first.size === '-1' && !restText) return { line: 0, omitted: true };

	if (first.red && first.bold && (first.size === '+1' || first.size === '+2')) {
		const next = rest[0];
		// A red initial runs straight into its word: "G" + "lória Patri".
		if (next && !next.red && next.size !== '-1' && /^\S/.test(next.text)) return { line: ['i', join(runs.map((r, i) => (i ? r : { ...r, red: false })))] };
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
		if (first.red && /^\d+:\d+[a-z]?$/.test(label) && restText) return { line: ['v', join(rest)], verse: true };
		if (first.red && /^\d+[a-z]?$/.test(label) && restText) return { line: join(rest) };
		// A direction in small red; its quoted words ("Pater Noster") are in ink.
		if (runs.every((r) => r.size === '1' || !r.text.trim())) return { line: ['r', join(runs, false)] };
		return { line: join(runs) };
	}

	if (first.red && !first.size) {
		// "Psalmus 97 [1]": the bracketed number is the engine's own count.
		const words = rest.filter((r) => !(r.size === '-1' && /^\s*\[\d+\]\s*$/.test(r.text)));
		if (!words.some((r) => r.text.trim() && !r.red)) return { line: ['r', join([first, ...words], false)] };
		return { line: ['m', first.text.trim(), join(words)] };
	}

	return { line: join(runs) };
}

/** A table cell as segments: each psalm (its title and verses) apart, the rest in between. */
export function parseCell(html) {
	const body = html.replace(/<DIV\b[^>]*>[\s\S]*?<\/DIV>/gi, '');
	/** @type {{ line: Line, verse?: boolean, omitted?: boolean }[]} */
	const parsed = [];
	for (const raw of body.split(/<br\s*\/?>/i)) {
		const p = parseLine(raw);
		if (p) parsed.push(p);
	}
	const said = parsed.filter((p) => !p.omitted);
	// Gaps: none at either end, never two together.
	const lines = said.filter((p, i) => p.line !== 0 || (i > 0 && said[i - 1].line !== 0));
	while (lines.length && lines[0].line === 0) lines.shift();
	while (lines.length && lines.at(-1).line === 0) lines.pop();
	const omittedOnly = parsed.some((p) => p.omitted) && lines.length === 0;

	/** @type {Segment[]} */
	const segments = [];
	let i = 0;
	let open = [];
	const flush = () => {
		if (open.length) segments.push({ lines: open, psalm: false });
		open = [];
	};
	while (i < lines.length) {
		if (!lines[i].verse) {
			open.push(lines[i++].line);
			continue;
		}
		// The rubric lines just above the first verse are the psalm's title and citation.
		const title = [];
		while (open.length && Array.isArray(open.at(-1)) && open.at(-1)[0] === 'r') title.unshift(open.pop());
		flush();
		const psalm = [...title];
		while (i < lines.length && lines[i].verse) psalm.push(lines[i++].line);
		segments.push({ lines: psalm, psalm: true });
	}
	flush();
	return { segments, omittedOnly };
}

/** The engine's line above an office: its name, its rank, and what is commemorated. */
function headline(p) {
	const [main, ...more] = p.split(/<br\s*\/?>/i).filter((l) => l.replace(/<[^>]+>/g, '').trim());
	if (!main) return null;
	const rank = /color:maroon;?["']?>([^<]*)</i.exec(main)?.[1] ?? '';
	const title = clean(main.replace(/<SPAN\b[\s\S]*$/i, '').replace(/<[^>]+>/g, ' ')).trim();
	const notes = more.map((l) => clean(l.replace(/<[^>]+>/g, ' ')).trim()).filter(Boolean);
	return { title, rank: clean(rank).trim(), notes };
}

/**
 * The whole day: its title and the eight hours, each a list of rows (Latin cell, English cell).
 * `evening` is the office Vespers and Compline belong to when that is the next day's (first Vespers).
 * @returns {{ title: string, rank: string, notes: string[], evening?: { title: string, rank: string, notes: string[] }, hours: Record<string, Row[]> }}
 */
export function parseOffice(html) {
	const parts = html.split(/<H2 ID='([A-Za-z]+)top'>[^<]*<\/H2>/);
	const heads = [...parts[0].matchAll(/<P ALIGN=CENTER>([\s\S]*?)<\/P>/gi)].map((m) => headline(m[1])).filter(Boolean);
	const day = heads.at(-1) ?? { title: '', rank: '', notes: [] };
	const out = { ...day, hours: /** @type {Record<string, Row[]>} */ ({}) };
	for (let i = 1; i < parts.length; i += 2) {
		const key = HOURS.find(([la]) => la === parts[i])?.[1];
		if (!key) continue;
		/** @type {Row[]} */
		const rows = [];
		const [table, after = ''] = parts[i + 1].split(/<\/TABLE>/i);
		for (const tr of table.split(/<TR\b[^>]*>/i).slice(1)) {
			const cells = [...tr.matchAll(/<TD\b[^>]*>([\s\S]*?)(?=<TD\b|<\/TR>|$)/gi)].map((m) => parseCell(m[1].replace(/<\/TD>\s*$/i, '')));
			if (cells.length < 2) continue;
			if (cells.every((c) => c.segments.length === 0)) continue;
			rows.push([cells[0].segments, cells[1].segments]);
		}
		out.hours[key] = rows;
		// A new headline printed before Vespers: from there on it is tomorrow's office.
		const next = /<P ALIGN=CENTER>([\s\S]*?)<\/P>/i.exec(after);
		const evening = next && headline(next[1]);
		if (evening && evening.title && evening.title !== day.title) out.evening = evening;
	}
	return out;
}
