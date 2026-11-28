/**
 * Aligns what Whisper heard in a Rosary recording with the Rosary's script, to find when each line
 * of each prayer starts. Used by scripts/rosary-align.ts to write the cue files; the app itself only
 * reads the cues (rosaryCues.ts).
 *
 * The script is known in advance, so this is a global alignment of two word sequences (the expected
 * words and the heard words). Words a recording adds (a title, a meditation before each decade) are
 * skipped cheaply; words Whisper missed or misheard cost a little. Each line then starts at its first
 * heard word.
 */
import type { StepCues } from './rosaryCues.js';
import type { Lang, ScriptStep } from './rosaryScript.js';

export interface HeardWord {
	w: string;
	/** Start and end, in seconds. */
	s: number;
	e: number;
}

/** A word reduced to what can be compared: lower case, no accents or punctuation; Latin spelling evened out. */
export function normalizeWord(word: string, lang: Lang): string {
	let w = word
		.toLowerCase()
		.replace(/æ/g, 'ae')
		.replace(/œ/g, 'oe')
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9]/g, '');
	if (lang === 'la') w = w.replace(/ae|oe/g, 'e').replace(/j/g, 'i').replace(/y/g, 'i').replace(/ph/g, 'f').replace(/(.)\1/g, '$1');
	return w;
}

export function splitWords(text: string, lang: Lang): string[] {
	return text
		.split(/[\s\-–—]+/)
		.map((w) => normalizeWord(w, lang))
		.filter(Boolean);
}

/** 1 for the same word, 0 for nothing in common (1 − edit distance / length). */
export function similarity(a: string, b: string): number {
	if (a === b) return 1;
	const n = a.length;
	const m = b.length;
	if (!n || !m) return 0;
	let prev = Array.from({ length: m + 1 }, (_, j) => j);
	for (let i = 1; i <= n; i++) {
		const cur = [i];
		for (let j = 1; j <= m; j++) {
			cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
		}
		prev = cur;
	}
	return 1 - prev[m] / Math.max(n, m);
}

interface Expected {
	word: string;
	step: number;
	line: number;
	/** The word's place in its line. */
	at: number;
}

/** Something the recording says that is not in the script (a meditation, an added prayer). */
export type Extra = [t: number, label: string];

export interface AlignReport {
	/** Share of the script's words that were heard. */
	matched: number;
	/** Steps with no cue at all (the recording does not say them, or they could not be found). */
	missing: string[];
	/** Hail Marys placed evenly between their neighbours because they were not heard clearly. */
	interpolated: string[];
	/** Seconds from one Hail Mary to the next: the shortest, the middle and the longest. */
	hailMary: { min: number; median: number; max: number };
	/** With `steady`: how far the Hail Marys were moved to a steady pace, in seconds (the middle and the most). */
	steadied?: { median: number; max: number };
}

export interface AlignOptions {
	/**
	 * Set the Hail Marys of each decade at a steady pace. For a recording where Whisper loses the
	 * quiet responses and so times the next "Hail Mary" seconds early or late: a decade is said at an
	 * even pace, so a steady beat through the times that were heard is closer than the times themselves.
	 */
	steady?: boolean;
}

/** How alike two words must be to count as the same word; Whisper's Latin is rougher than its English. */
const STRONG: Record<Lang, number> = { en: 0.67, la: 0.55 };
/** Seconds between a line's first heard word and its next before the first is taken for a stray. */
const STRAY_GAP = 3;
/** The longest an announcement (with any meditation) runs before its Our Father. */
const TITLE_SECONDS = 90;
/** Without an "Amen" before it, an announcement is only looked for this close to its Our Father. */
const TITLE_ALONE_SECONDS = 25;
/** A line needs this share of its words heard before its time is trusted. */
const LINE_TRUST = 0.4;

export function alignScript(
	script: ScriptStep[],
	lang: Lang,
	heard: HeardWord[],
	options: AlignOptions = {}
): { steps: StepCues; extras: Extra[]; report: AlignReport } {
	const expected: Expected[] = [];
	script.forEach((s, step) =>
		s.lines.forEach((l, line) => splitWords(l[lang], lang).forEach((word, at) => expected.push({ word, step, line, at })))
	);
	const H = heard.map((h) => normalizeWord(h.w, lang));
	const n = expected.length;
	const m = H.length;

	const strong = STRONG[lang];
	const simCache = new Map<string, number>();
	const sim = (a: string, b: string) => {
		const key = `${a}|${b}`;
		let v = simCache.get(key);
		if (v === undefined) simCache.set(key, (v = similarity(a, b)));
		return v;
	};
	const pair = (a: string, b: string) => {
		if (!b) return -1;
		const v = sim(a, b);
		return v >= strong ? 2 * v : -1;
	};
	const SKIP_EXPECTED = -0.7;
	const SKIP_HEARD = -0.25;

	// trace: 0 pair, 1 skip expected, 2 skip heard
	const trace = new Uint8Array((n + 1) * (m + 1));
	let prev = new Float32Array(m + 1);
	let cur = new Float32Array(m + 1);
	for (let j = 1; j <= m; j++) {
		prev[j] = prev[j - 1] + SKIP_HEARD;
		trace[j] = 2;
	}
	for (let i = 1; i <= n; i++) {
		cur[0] = prev[0] + SKIP_EXPECTED;
		trace[i * (m + 1)] = 1;
		const word = expected[i - 1].word;
		for (let j = 1; j <= m; j++) {
			const a = prev[j - 1] + pair(word, H[j - 1]);
			const b = prev[j] + SKIP_EXPECTED;
			const c = cur[j - 1] + SKIP_HEARD;
			if (a >= b && a >= c) {
				cur[j] = a;
				trace[i * (m + 1) + j] = 0;
			} else if (b >= c) {
				cur[j] = b;
				trace[i * (m + 1) + j] = 1;
			} else {
				cur[j] = c;
				trace[i * (m + 1) + j] = 2;
			}
		}
		[prev, cur] = [cur, prev];
	}

	/** For each expected word, the heard word it is (or -1); and for each heard word, whether it is in the script. */
	const heardAt = new Int32Array(n).fill(-1);
	const inScript = new Uint8Array(m);
	for (let i = n, j = m; i > 0 || j > 0; ) {
		const t = trace[i * (m + 1) + j];
		if (t === 0) {
			if (sim(expected[i - 1].word, H[j - 1]) >= strong) {
				heardAt[i - 1] = j - 1;
				inScript[j - 1] = 1;
			}
			i--;
			j--;
		} else if (t === 1) i--;
		else j--;
	}

	const steps: StepCues = {};
	script.forEach((s) => (steps[s.id] = s.lines.map(() => null)));
	let matchedWords = 0;
	/** The end of the last heard word of the script so far: no line starts before it. */
	let floor = 0;
	/** For each step, where `floor` stood when it began. */
	const floorAt: number[] = [];
	for (let i = 0; i < n; ) {
		const { step, line } = expected[i];
		if (floorAt[step] === undefined) floorAt[step] = floor;
		let end = i;
		while (end < n && expected[end].step === step && expected[end].line === line) end++;
		let found: number[] = [];
		for (let k = i; k < end; k++) if (heardAt[k] >= 0) found.push(k);
		// Matches far from the rest of their line are chance words from another prayer: keep the line's
		// largest run of matches (the later one when they tie).
		let best: number[] = [];
		for (let a = 0; a < found.length; ) {
			let b = a + 1;
			while (b < found.length && heard[heardAt[found[b]]].s - heard[heardAt[found[b - 1]]].e <= STRAY_GAP) b++;
			if (b - a >= best.length) best = found.slice(a, b);
			a = b;
		}
		for (const k of found) {
			if (best.includes(k)) continue;
			inScript[heardAt[k]] = 0;
			heardAt[k] = -1;
		}
		found = best;
		if (found.length / (end - i) >= LINE_TRUST) {
			matchedWords += found.length;
			const first = found[0];
			// The line's first words were not heard: step back about a word's length for each.
			const start = Math.max(floor, heard[heardAt[first]].s - 0.32 * expected[first].at);
			steps[script[step].id][line] = round(start);
			floor = Math.max(floor, heard[heardAt[found[found.length - 1]]].e);
		} else {
			for (const k of found) {
				inScript[heardAt[k]] = 0;
				heardAt[k] = -1;
			}
		}
		i = end;
	}

	// A mystery announced in other words (or another language) than the script's: it begins after the
	// "Amen" that ends the prayer before it, or straight after the script's last line when that is close.
	script.forEach((s, step) => {
		const times = steps[s.id];
		s.lines.forEach((l, line) => {
			if (l.role !== 'title' || times[line] !== null) return;
			const next = times[line + 1];
			if (typeof next !== 'number') return;
			let j = heard.findIndex((h) => h.s >= next) - 1;
			let start: number | null = null;
			for (; j >= 0 && heard[j].s >= floorAt[step] && next - heard[j].s < TITLE_SECONDS; j--) {
				if (H[j] === 'amen') break;
				start = heard[j].s;
			}
			if (start === null || next - start <= 1) return;
			const afterAmen = j >= 0 && H[j] === 'amen';
			const afterScript = (j < 0 || heard[j].s < floorAt[step]) && next - start <= TITLE_ALONE_SECONDS;
			if (afterAmen || afterScript) times[line] = round(start);
		});
	});

	const interpolated = interpolateHailMarys(script, steps);
	const steadied = options.steady ? steadyHailMarys(script, steps) : undefined;
	const missing = script.filter((s) => steps[s.id].every((t) => t === null)).map((s) => s.id);
	/** While a mystery is announced (and meditated on), its title stays lit: nothing there is an added passage. */
	const titleSpans: [number, number][] = [];
	script.forEach((s) =>
		s.lines.forEach((l, line) => {
			const from = steps[s.id][line];
			const to = steps[s.id][line + 1];
			if (l.role === 'title' && typeof from === 'number' && typeof to === 'number') titleSpans.push([from, to]);
		})
	);
	const lineStarts = Object.values(steps)
		.flat()
		.filter((t): t is number => t !== null);
	return {
		steps,
		extras: findExtras(heard, H, inScript, lineStarts).filter(([t, label]) => label || !titleSpans.some(([a, b]) => t >= a - 0.5 && t < b)),
		report: { matched: matchedWords / Math.max(1, n), missing, interpolated, hailMary: hailMaryStats(script, steps), steadied }
	};
}

/** Added prayers that can be named from a few of their words (English recordings). */
const KNOWN_EXTRAS: [words: RegExp, label: string][] = [
	[/o my jesus forgive/g, 'Fatima Prayer'],
	[/(saint |may |st )?(michael )?the archangel/g, 'Prayer to Saint Michael'],
	[/remember o most gracious/g, 'The Memorare'],
	[/(prayers )?for the intentions of the holy father/g, 'For the Holy Father’s intentions'],
	[/my god i believe i adore/g, 'The Angel’s Prayer of Fatima'],
	[/in the name of the father/g, 'Sign of the Cross']
];
/** A run of unscripted words this long (and lasting this many seconds) is worth telling the listener about. */
const EXTRA_WORDS = 8;
const EXTRA_SECONDS = 4;
/** A named prayer found within this many words of a run's start names the run from its start. */
const NAME_WITHIN = 6;

/**
 * The passages a recording adds to the script: runs of heard words that matched nothing. A stray
 * matched word or two inside a run does not break it.
 */
function findExtras(heard: HeardWord[], H: string[], inScript: Uint8Array, lineStarts: number[]): Extra[] {
	const extras: Extra[] = [];
	const m = heard.length;
	for (let j = 0; j < m; ) {
		if (inScript[j]) {
			j++;
			continue;
		}
		let end = j;
		let k = j;
		while (k < m) {
			if (!inScript[k]) end = k++;
			else if (k + 2 < m && !inScript[k + 1] && !inScript[k + 2] && (k === j || !inScript[k - 1])) k++;
			else break;
		}
		const count = end - j + 1;
		if (count >= EXTRA_WORDS && heard[end].e - heard[j].s >= EXTRA_SECONDS) {
			const text = H.slice(j, end + 1).join(' ');
			const hits: Extra[] = [];
			for (const [words, label] of KNOWN_EXTRAS) {
				for (const found of text.matchAll(words)) {
					const wordIndex = text.slice(0, found.index).split(' ').length - 1;
					const from = wordIndex <= NAME_WITHIN && !hits.length ? j : j + wordIndex;
					if (!hits.some((h) => h[1] === label && Math.abs(h[0] - heard[from].s) < 20)) hits.push([round(heard[from].s), label]);
				}
			}
			hits.sort((a, b) => a[0] - b[0]);
			if (!hits.length || hits[0][0] - heard[j].s > EXTRA_SECONDS) extras.push([round(heard[j].s), '']);
			extras.push(...hits);
		}
		j = end + 1;
	}
	// A nameless run straight after another passage, with no line of the script between them, is the
	// same passage carrying on (a few of its words happened to match the script).
	return extras.filter((x, i) => {
		if (i === 0 || x[1]) return true;
		const before = extras[i - 1][0];
		return lineStarts.some((t) => t > before && t <= x[0]);
	});
}

const round = (t: number) => Math.round(t * 100) / 100;

const isHailMary = (s: ScriptStep) => /:hm\d+$/.test(s.id);

/**
 * Hail Marys that were not heard (mumbled, or run together) still get a place, so the beads never
 * skip. Every Hail Mary reads the same, so the alignment cannot tell which of a decade's ten went
 * unheard; the time between the ones that were heard can: a gap two Hail Marys long hides one. The
 * heard ones are renumbered to fit, and each unheard one is placed evenly in its gap (its first line
 * only). Returns the ids placed this way.
 */
function interpolateHailMarys(script: ScriptStep[], steps: StepCues): string[] {
	const done: string[] = [];
	const startOf = (i: number) => steps[script[i].id]?.find((t): t is number => t !== null) ?? null;
	for (let a = 0; a < script.length; a++) {
		if (!isHailMary(script[a])) continue;
		let b = a;
		while (b < script.length && isHailMary(script[b])) b++;
		// The beads a..b-1 are one run of Hail Marys; the Glory Be follows them.
		const size = b - a;
		const heard = [];
		for (let i = a; i < b; i++) if (startOf(i) !== null) heard.push(steps[script[i].id]);
		const end = b < script.length ? startOf(b) : null;
		if (heard.length < size && heard.length >= 2) {
			const starts = heard.map((times) => times.find((t): t is number => t !== null)!);
			const gaps = starts.slice(1).map((t, i) => t - starts[i]);
			const one = Math.min(...gaps);
			/** How many unheard Hail Marys hide in each gap, and after the last one heard. */
			const hidden = gaps.map((g) => Math.max(0, Math.round(g / one) - 1));
			const after = end === null ? 0 : Math.max(0, Math.round((end - starts[starts.length - 1]) / one) - 1);
			const before = size - heard.length - after - hidden.reduce((x, y) => x + y, 0);
			if (before >= 0) {
				const placed: { times: (number | null)[]; unheard: boolean }[] = [];
				const unheard = (t: number) => placed.push({ times: [round(t), null, null, null], unheard: true });
				for (let k = before; k > 0; k--) unheard(starts[0] - k * one);
				heard.forEach((times, h) => {
					placed.push({ times, unheard: false });
					const last = h === heard.length - 1;
					const gap = last ? after : hidden[h];
					const to = last ? (end ?? starts[h]) : starts[h + 1];
					for (let k = 1; k <= gap; k++) unheard(starts[h] + ((to - starts[h]) * k) / (gap + 1));
				});
				placed.forEach((p, k) => {
					steps[script[a + k].id] = p.times;
					if (p.unheard) done.push(script[a + k].id);
				});
			}
		}
		// Whatever is still without a time (too few were heard to measure by): evenly between its neighbours.
		for (let i = a; i < b; i++) {
			if (startOf(i) !== null) continue;
			let from = i - 1;
			while (from >= a && startOf(from) === null) from--;
			let to = i + 1;
			while (to < script.length && startOf(to) === null) to++;
			// From the last line of the prayer before the run (its Our Father), or from a Hail Mary that was heard.
			const t0 = from < 0 ? null : from >= a ? startOf(from) : (steps[script[from].id].findLast((t): t is number => t !== null) ?? null);
			const t1 = to < script.length ? startOf(to) : null;
			if (t0 === null || t1 === null) continue;
			for (let k = from + 1; k < to && k < b; k++) {
				steps[script[k].id][0] = round(t0 + ((t1 - t0) * (k - from)) / (to - from));
				done.push(script[k].id);
			}
		}
		a = b - 1;
	}
	return done;
}

const median = (xs: number[]) => [...xs].sort((x, y) => x - y)[xs.length >> 1];

/**
 * Sets each run of Hail Marys at a steady pace: the beat that best fits the times heard (the median
 * slope, so a few times that are seconds out do not pull it), with each line at its usual place in
 * the beat. Returns how far the Hail Marys moved.
 */
function steadyHailMarys(script: ScriptStep[], steps: StepCues): AlignReport['steadied'] {
	const first = (i: number) => steps[script[i].id].find((t): t is number => t !== null) ?? null;
	const runs: { a: number; b: number; start: number; beat: number }[] = [];
	for (let a = 0; a < script.length; a++) {
		if (!isHailMary(script[a])) continue;
		let b = a;
		while (b < script.length && isHailMary(script[b])) b++;
		const starts = Array.from({ length: b - a }, (_, k) => first(a + k));
		if (starts.length >= 3 && starts.every((t): t is number => t !== null)) {
			const slopes: number[] = [];
			for (let i = 0; i < starts.length; i++) for (let j = i + 1; j < starts.length; j++) slopes.push((starts[j] - starts[i]) / (j - i));
			const beat = median(slopes);
			runs.push({ a, b, beat, start: median(starts.map((t, k) => t - beat * k)) });
		}
		a = b - 1;
	}
	// Where each line usually falls within a Hail Mary, as a share of the beat.
	const shares: number[][] = [[], [], [], []];
	for (const r of runs) {
		for (let i = r.a; i < r.b; i++) {
			steps[script[i].id].forEach((t, line) => t !== null && line > 0 && shares[line].push((t - (r.start + r.beat * (i - r.a))) / r.beat));
		}
	}
	const share = shares.map((xs, line) => (line === 0 ? 0 : xs.length ? Math.min(0.95, Math.max(0.05, median(xs))) : null));
	const moved: number[] = [];
	for (const r of runs) {
		for (let i = r.a; i < r.b; i++) {
			const at = r.start + r.beat * (i - r.a);
			moved.push(Math.abs(first(i)! - at));
			steps[script[i].id] = share.map((x) => (x === null ? null : round(at + x * r.beat)));
		}
	}
	return moved.length ? { median: round(median(moved)), max: round(Math.max(...moved)) } : { median: 0, max: 0 };
}

function hailMaryStats(script: ScriptStep[], steps: StepCues): AlignReport['hailMary'] {
	const lengths: number[] = [];
	for (let i = 0; i + 1 < script.length; i++) {
		if (!isHailMary(script[i]) || !isHailMary(script[i + 1])) continue;
		const a = steps[script[i].id][0];
		const b = steps[script[i + 1].id][0];
		if (a !== null && b !== null) lengths.push(b - a);
	}
	lengths.sort((x, y) => x - y);
	if (!lengths.length) return { min: 0, median: 0, max: 0 };
	return { min: round(lengths[0]), median: round(lengths[lengths.length >> 1]), max: round(lengths[lengths.length - 1]) };
}
