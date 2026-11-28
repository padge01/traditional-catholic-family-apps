/**
 * The day's Mass from the 1962 Missal: the propers and readings (Introit, Collect, Epistle, Gradual,
 * Gospel, Offertory, Secret, Preface, Communion, Postcommunion, and whatever else the day has), as
 * the public SSPX Ordo API gives them (https://ordo.fsspx.org/api/v1, calendar/…/texts).
 *
 * The API answers in HTML. parseMass() reads it into plain OfficeLine text (core/office.ts): tags
 * are understood and then dropped, so no markup from the API reaches the page. It runs on the home
 * server (lib/server/missal.ts, which keeps each day on disk) and, in the builds without a server,
 * in the app itself.
 */
import type { OrdoLang } from './extras.js';
import type { OfficeLine, OfficeRow } from './office.js';

export const ORDO_API = 'https://ordo.fsspx.org/api/v1';
export const ORDO_SOURCE = 'civitates-foederatae';

/** Bump when parseMass() changes what it returns: older copies on disk are then fetched again. */
export const MASS_VERSION = 1;

export interface MassPart {
	/** The API's name for the part: introit, oratio, epistola, lectio2, ritus_ante_missam… */
	key: string;
	/** "Introit", "Epistle"… Empty for a part that needs no heading (the station, a rite). */
	title: string;
	/** The Scripture reference: "Ps 36, 30-31". */
	cite?: string;
	lines: OfficeLine[];
}

export interface MassFormulary {
	/** "Mass", or on a day with several: "At the first Mass, at night". */
	name: string;
	parts: MassPart[];
}

export interface MassDay {
	v: number;
	date: string;
	lang: OrdoLang;
	/** The day's name in this language. */
	title: string;
	masses: MassFormulary[];
}

/** A day's entry in static/missal/<year>.json: content-addressed file ids for Latin and English. */
export interface MissalDayRef {
	la?: string;
	en?: string;
}

/** The deduplicated payload in static/missal/m/<dir>/<id>.json. */
export interface StoredMass {
	title: string;
	masses: MassFormulary[];
}

export function missalYearPath(date: string): string {
	return `/missal/${date.slice(0, 4)}.json`;
}

export function missalItemPath(id: string): string | null {
	return /^[A-Za-z0-9_-]{6,16}$/.test(id) ? `/missal/m/${id.slice(0, 2).toLowerCase()}/${id}.json` : null;
}

export function massApiUrl(date: string, lang: OrdoLang): string {
	const [y, m, d] = date.split('-').map(Number);
	return `${ORDO_API}/calendar/${y}/${m}/${d}/texts?lang=${lang}&source=${ORDO_SOURCE}`;
}

// ---------------------------------------------------------------------------------------------------
// Names of the parts

const TITLES: Record<string, [la: string, en: string]> = {
	introit: ['Introitus', 'Introit'],
	oratio: ['Oratio', 'Collect'],
	epistola: ['Epistola', 'Epistle'],
	lectio: ['Lectio', 'Lesson'],
	graduale: ['Graduale', 'Gradual'],
	alleluia: ['Alleluia', 'Alleluia'],
	'alleluia-paschale': ['Alleluia', 'Alleluia'],
	tractus: ['Tractus', 'Tract'],
	sequentia: ['Sequentia', 'Sequence'],
	hymnus: ['Hymnus', 'Hymn'],
	evangelia: ['Evangelium', 'Gospel'],
	offertorium: ['Offertorium', 'Offertory'],
	secreta: ['Secreta', 'Secret'],
	praefatio: ['Præfatio', 'Preface'],
	communio: ['Communio', 'Communion'],
	postcommunio: ['Postcommunio', 'Postcommunion'],
	superpopulum: ['Oratio super populum', 'Prayer over the People']
};

/** "2introit" and "lectio3" are the introit and a lectio: the name without its numbers. */
function baseKey(key: string): string {
	return key.replace(/^\d+/, '').replace(/\d+$/, '');
}

/** The readings carry no heading of their own in the API, so the other languages name them here. */
const READINGS: Partial<Record<OrdoLang, Record<string, string>>> = {
	es: { epistola: 'Epístola', lectio: 'Lectura', evangelia: 'Evangelio' },
	fr: { epistola: 'Épître', lectio: 'Lecture', evangelia: 'Évangile' },
	it: { epistola: 'Epistola', lectio: 'Lettura', evangelia: 'Vangelo' },
	de: { epistola: 'Epistel', lectio: 'Lesung', evangelia: 'Evangelium' },
	pt: { epistola: 'Epístola', lectio: 'Leitura', evangelia: 'Evangelho' },
	pl: { epistola: 'Lekcja', lectio: 'Czytanie', evangelia: 'Ewangelia' },
	nl: { epistola: 'Epistel', lectio: 'Lezing', evangelia: 'Evangelie' }
};

function titleFor(key: string, lang: OrdoLang, own: string): string {
	const base = baseKey(key);
	const known = TITLES[base];
	if (!known) return '';
	if (lang === 'la') return known[0];
	if (lang === 'en') return known[1];
	// Other languages: the API's own heading for the part when it has one, else the Latin name.
	return READINGS[lang]?.[base] ?? (own || known[0]);
}

// ---------------------------------------------------------------------------------------------------
// HTML to lines

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '’', nbsp: ' ', emsp: ' ', ensp: ' ', thinsp: ' ' };

function decode(s: string): string {
	return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (_all, e: string) => {
		if (e[0] === '#') {
			const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
			return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
		}
		return ENTITIES[e.toLowerCase()] ?? '';
	});
}

/** Text as it is kept: entities read, then nothing that could be markup or our own {{ }}. */
function clean(s: string): string {
	return decode(s).replace(/[<>{}]/g, '').replace(/\s+/g, ' ');
}

/** Plain words from a scrap of the API's HTML (a day's or a Mass's name). */
export function plainWords(html: unknown): string {
	if (typeof html !== 'string') return '';
	return clean(html.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<[^>]*>/g, ' ')).trim();
}

interface Run {
	text: string;
	rubric: boolean;
	italic: boolean;
	ref: boolean;
}

const MARK = /^[℣℟]\.?$/;
const GLYPH = /^[✠✙‡†*+]$/;

function joinRuns(runs: Run[], rubricLine = false): string {
	let out = '';
	for (const r of runs) {
		const other = r.rubric !== rubricLine;
		const word = r.text.trim();
		if (other && word && !GLYPH.test(word)) out += `${/^\s/.test(r.text) ? ' ' : ''}{{${word}}}${/\s$/.test(r.text) ? ' ' : ''}`;
		else out += r.text;
	}
	return out.replace(/\s+/g, ' ').trim();
}

interface ParsedItem {
	/** The part's own heading, in the API's language ("Collect", "Graduel"). */
	label: string;
	cite: string;
	lines: OfficeLine[];
}

/** One item of the API's Mass (a string of HTML) as lines. */
export function parseItem(html: unknown): ParsedItem {
	const out: ParsedItem = { label: '', cite: '', lines: [] };
	if (typeof html !== 'string') return out;
	const source = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ');

	interface Frame {
		tag: string;
		rubric: boolean;
		italic: boolean;
		ref: boolean;
		verse: boolean;
		pars: boolean;
	}
	const stack: Frame[] = [];
	let runs: Run[] = [];
	let heading = false;
	let firstHeading = true;

	const state = () => ({
		rubric: stack.some((f) => f.rubric),
		italic: stack.some((f) => f.italic),
		ref: stack.some((f) => f.ref),
		verse: stack.some((f) => f.verse),
		pars: stack.some((f) => f.pars)
	});

	const gap = () => {
		if (out.lines.length && out.lines.at(-1) !== 0) out.lines.push(0);
	};

	function flush() {
		const line = runs;
		const wasHeading = heading;
		const { pars } = state();
		runs = [];
		if (!line.some((r) => r.text.trim())) return;

		if (wasHeading) {
			const ref = joinRuns(line.filter((r) => r.ref).map((r) => ({ ...r, rubric: false })));
			const rest = joinRuns(line.filter((r) => !r.ref).map((r) => ({ ...r, rubric: false })));
			if (firstHeading && out.lines.length === 0) {
				firstHeading = false;
				// A reading's heading is "<Lesson from the Book of Wisdom> Ecclus 45, 1-6": its opening
				// words, then the reference. Any other is "Introit <Ps 36, 30-31>": the name, then the reference.
				if (ref && rest && !/\d/.test(ref) && /\d/.test(rest)) {
					out.cite = rest;
					out.lines.push(['r', ref]);
				} else {
					out.label = rest || ref;
					if (rest) out.cite = ref;
				}
			} else out.lines.push(['r', [ref, rest].filter(Boolean).join(' ')]);
			return;
		}

		// A red initial runs straight into its word: "G" + "lory be to the Father".
		for (let i = 0; i < line.length - 1; i++) {
			const a = line[i];
			const b = line[i + 1];
			if (a.rubric && !b.rubric && /^\p{Lu}$/u.test(a.text) && /^\p{Ll}/u.test(b.text)) {
				b.text = a.text + b.text;
				line.splice(i, 1);
			}
		}

		// "Gradual. Ps 20, 4-5" in red at the head of a chant: the part's name and its reference.
		const first = line[0];
		if (pars && firstHeading && out.lines.length === 0 && first.rubric && !MARK.test(first.text.trim())) {
			let lead = 0;
			while (lead < line.length && line[lead].rubric && !MARK.test(line[lead].text.trim())) lead++;
			const head = line.slice(0, lead);
			if (lead < line.length && head.some((r) => r.italic)) {
				firstHeading = false;
				out.label = head
					.filter((r) => !r.italic)
					.map((r) => r.text)
					.join(' ')
					.replace(/\s+/g, ' ')
					.replace(/[.:\s]+$/, '')
					.trim();
				out.cite = head
					.filter((r) => r.italic)
					.map((r) => r.text)
					.join(' ')
					.replace(/\s+/g, ' ')
					.trim();
				line.splice(0, lead);
			}
		}
		if (!line.some((r) => r.text.trim())) return;

		const said = line.filter((r) => r.text.trim());
		if (said.every((r) => r.rubric)) {
			out.lines.push(['r', joinRuns(line, true)]);
			return;
		}
		const head = line.findIndex((r) => r.text.trim());
		const mark = line[head].text.trim();
		if (line[head].rubric && MARK.test(mark)) {
			out.lines.push(['m', mark.endsWith('.') ? mark : `${mark}.`, joinRuns(line.slice(head + 1))]);
			return;
		}
		out.lines.push(joinRuns(line));
	}

	for (const m of source.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>|([^<]+)|</g)) {
		if (m[4] !== undefined) {
			const s = state();
			const text = clean(m[4]);
			if (!text) continue;
			const last = runs.at(-1);
			if (last && last.rubric === s.rubric && last.italic === s.italic && last.ref === s.ref) last.text += text;
			else runs.push({ text, ...s });
			continue;
		}
		if (m[2] === undefined) continue; // a stray "<"
		const tag = m[2].toLowerCase();
		const closing = m[1] === '/';
		const attrs = m[3] ?? '';
		const cls = /class\s*=\s*["']([^"']*)["']/i.exec(attrs)?.[1] ?? '';
		const block = /^(p|div|h[1-6]|li|ul|ol|table|tr|blockquote|section)$/.test(tag);

		if (tag === 'br') {
			flush();
			continue;
		}
		if (closing) {
			if (block) {
				const { verse } = state();
				flush();
				if (/^h[1-6]$/.test(tag)) heading = false;
				// The stanzas of a sequence or hymn stand apart.
				if (tag === 'p' && verse) gap();
			}
			for (let i = stack.length - 1; i >= 0; i--) {
				if (stack[i].tag === tag) {
					stack.length = i;
					break;
				}
			}
			continue;
		}
		if (block) flush();
		if (/^h[1-6]$/.test(tag)) heading = true;
		if (/^(img|hr|input|meta|link)$/.test(tag) || attrs.trim().endsWith('/')) continue;
		stack.push({
			tag,
			rubric: /\blit-(rubrica|signum)\b/.test(cls),
			italic: tag === 'i' || tag === 'em',
			ref: /\bref\b/.test(cls),
			verse: /\bsequentia\b/.test(cls),
			pars: /\bpars\b/.test(cls)
		});
	}
	flush();
	while (out.lines.at(-1) === 0) out.lines.pop();
	return out;
}

/** The API's answer for a day (calendar/…/texts) as the Mass, or null when it holds none. */
export function parseMass(api: unknown, date: string, lang: OrdoLang): MassDay | null {
	const root = api as { day?: { celebration?: { name?: unknown } }; texts?: Record<string, unknown> } | null;
	const texts = root?.texts;
	if (!texts || typeof texts !== 'object') return null;
	const masses: MassFormulary[] = [];
	const entries = Object.entries(texts)
		.filter(([key, value]) => /^\d*missa$/.test(key) && value && typeof value === 'object')
		.sort(([, a], [, b]) => (Number((a as { sortOrder?: number }).sortOrder) || 0) - (Number((b as { sortOrder?: number }).sortOrder) || 0));
	for (const [, value] of entries) {
		const mass = value as { html?: unknown; items?: Record<string, unknown> };
		const parts: MassPart[] = [];
		for (const [key, html] of Object.entries(mass.items ?? {})) {
			if (!/^[a-z0-9_-]{1,40}$/i.test(key)) continue;
			const item = parseItem(html);
			if (!item.lines.length) continue;
			const base = baseKey(key);
			if (base === 'statio') {
				// "Station at St. Mary Major": a note above the Mass, not a part of it.
				parts.push({ key, title: '', lines: item.lines.map((l) => (typeof l === 'string' ? ['r', l] : l)) });
				continue;
			}
			const title = titleFor(key, lang, item.label);
			const part: MassPart = { key, title, lines: item.lines };
			if (item.cite) part.cite = item.cite;
			parts.push(part);
		}
		if (parts.length) masses.push({ name: plainWords(mass.html), parts });
	}
	if (!masses.length) return null;
	return { v: MASS_VERSION, date, lang, title: plainWords(root?.day?.celebration?.name), masses };
}

/** A copy from disk or the network is used only if it is a Mass of this version. */
export function validMass(value: unknown, date: string, lang: OrdoLang): value is MassDay {
	const day = value as MassDay | null;
	return !!day && day.v === MASS_VERSION && day.date === date && day.lang === lang && Array.isArray(day.masses) && day.masses.length > 0;
}

// ---------------------------------------------------------------------------------------------------
// For the page

function partLines(part: MassPart | undefined): OfficeLine[] {
	if (!part) return [];
	if (!part.title) return part.lines;
	return [part.cite ? ['h', part.title, part.cite] : ['h', part.title], ...part.lines];
}

/**
 * One Mass as rows, the Latin beside the vernacular, part by part. The parts follow the Latin
 * Missal's order; a part one language lacks leaves that side of its row empty.
 */
export function massRows(latin: MassFormulary | undefined, vernacular: MassFormulary | undefined): OfficeRow[] {
	const lead = latin ?? vernacular;
	if (!lead) return [];
	const other = lead === latin ? vernacular : undefined;
	const keys = lead.parts.map((p) => p.key);
	// Parts only the other language has go after the part they follow there.
	other?.parts.forEach((p, i) => {
		if (keys.includes(p.key)) return;
		const before = other.parts[i - 1]?.key;
		const at = before ? keys.indexOf(before) : -1;
		keys.splice(at + 1, 0, p.key);
	});
	const find = (mass: MassFormulary | undefined, key: string) => mass?.parts.find((p) => p.key === key);
	return keys.map((key) => [partLines(find(latin, key)), partLines(find(vernacular, key))] as OfficeRow).filter(([a, b]) => a.length || b.length);
}
