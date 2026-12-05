/**
 * Pure page-by-page sequence for the TV Mass of the Day, built from a `Mass` as Divinum Officium prints it.
 * One thumb on OK walks every proper in order (Introit, Collect, Epistle, Gradual, Gospel, Offertory, Secret, Preface,
 * Communion, Postcommunion), each split into pages that fit the 1280×720 screen; Skip and the Parts list jump by part.
 * Only plain labels are ours: the parts, their order, and every word of their text come from the Mass as given.
 */
import type { Line, Mass } from '@oremus/content/schema';
import { paginateMissalLines } from './pagination';

export type MassLang = 'en' | 'la';

/** Reading budget for one Mass page in the TV right column (about 13 rows of 21px Alagard at ~60 characters). */
export const MASS_PAGE_CHARS = 780;
export const MASS_ROW_CHARS = 60;

type SourcePart = Mass['masses'][number]['parts'][number];

export interface MassPart {
	/** Stable within one Mass: `part-<n>`, the part's position in this plan. */
	id: string;
	/** The plain name shown on screen: "Introit", "Epistle", "Gradual & Alleluia". */
	label: string;
}

export interface MassStep {
	partId: string;
	partIndex: number;
	pageIndex: number;
	totalPages: number;
	lines: Line[];
}

export interface MassPlan {
	massIndex: number;
	/** The chosen Mass's plain name ("Midnight Mass", "Shorter form"); empty when the day has only one Mass. */
	massName: string;
	parts: MassPart[];
	steps: MassStep[];
	/** Maps each `MassPart.id` to its first step index in `steps` (for Parts jumps and Skip-to-next-part). */
	partStartIndex: Record<string, number>;
}

const MASS_NAMES: Record<string, string> = {
	'missa prima': 'Midnight Mass',
	'missa secunda': 'Mass at Dawn',
	'missa tertia': 'Mass during the Day',
	'missa 1': 'First Mass',
	'missa 2': 'Second Mass',
	'missa 3': 'Third Mass',
	'forma longior': 'Longer form',
	'forma brevior': 'Shorter form',
	'de missa chrismatis': 'Chrism Mass',
	'missa in coena domini': 'Mass of the Lord’s Supper'
};

/** Plain English name of one of a day's Masses ("Missa prima" → "Midnight Mass"); unknown names are shown as given. */
export function massNameLabel(name: string): string {
	const key = name.trim().toLowerCase();
	return MASS_NAMES[key] ?? (key === 'missa' ? 'Mass' : name.trim());
}

/** The Mass Today reads from: the day's own Mass, which the engine lists last (as `gospelOf` does). */
export const defaultMassIndex = (mass: Mass) => Math.max(0, mass.masses.length - 1);

const textLines = (lines: Line[]) => lines.filter((l): l is string => typeof l === 'string');
const markedLines = (lines: Line[]) =>
	lines.flatMap((l) => (Array.isArray(l) ? [l.slice(1).join(' ')] : typeof l === 'string' ? [l] : []));

const titleCase = (t: string) =>
	t === t.toUpperCase() && /[A-Z]/.test(t) ? t.toLowerCase().replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase()) : t;

/**
 * The name a part is shown under. Divinum Officium's own title is kept, made plain: "Lesson" from an Apostle's letter is
 * the Epistle; the chants after it are named by what they hold (Gradual, Tract, Alleluia, Sequence), read from the Latin.
 * An untitled part is the Communicantes or Hanc igitur of the day, or else `null` (it continues the part before it).
 */
export function massPartLabel(part: SourcePart): string | null {
	const t = titleCase(part.title.trim().replace(/[.,:;]+$/, ''));
	const la = markedLines(part.la);
	const en = markedLines(part.en);
	const all = [...la, ...en];

	if (!t) {
		const first = textLines(part.la)[0] ?? '';
		if (/^Communic/i.test(first)) return 'Communicantes';
		if (/^(Hanc [íi]gitur|quam tibi off[ée]rimus)/i.test(first)) return 'Hanc igitur';
		return null;
	}

	if (/^lesson$/i.test(t)) {
		const opening = [...textLines(part.en).slice(0, 2), ...textLines(part.la).slice(0, 2)].join(' ');
		return /\b(letter|epistle)\b|Ep[íi]stol/i.test(opening) ? 'Epistle' : 'Lesson';
	}

	if (/^gradual$/i.test(t)) {
		const firstLa = textLines(part.la)[0] ?? textLines(part.en)[0] ?? '';
		const tract = part.la.some((l) => Array.isArray(l) && /^tract/i.test(l[1]));
		const sequence = all.some((l) => /^sequen/i.test(l));
		const alleluia = all.some((l) => /allel[uú]/i.test(l));
		const base = /^allel[uú]/i.test(firstLa)
			? 'Alleluia'
			: tract
				? 'Gradual & Tract'
				: alleluia
					? 'Gradual & Alleluia'
					: 'Gradual';
		return sequence ? `${base} & Sequence` : base;
	}

	return t;
}

/**
 * Builds the page sequence of one of the day's Masses in one language. Untitled parts that only continue the part
 * before them are read as more pages of it, so the Parts list stays the Mass's own named parts.
 */
export function buildMassPlan(mass: Mass, massIndex: number, lang: MassLang): MassPlan {
	const index = Math.max(0, Math.min(massIndex, mass.masses.length - 1));
	const chosen = mass.masses[index];
	const merged: { label: string; lines: Line[] }[] = [];

	for (const part of chosen?.parts ?? []) {
		const label = massPartLabel(part);
		const lines = part[lang];
		const prev = merged.at(-1);
		if (label === null && prev) {
			prev.lines = [...prev.lines, 0, ...lines];
		} else {
			merged.push({ label: label ?? 'Mass', lines: [...lines] });
		}
	}

	const parts: MassPart[] = [];
	const steps: MassStep[] = [];
	const partStartIndex: Record<string, number> = {};

	merged.forEach((part, partIndex) => {
		const id = `part-${partIndex}`;
		parts.push({ id, label: part.label });
		partStartIndex[id] = steps.length;
		const pages = paginateMissalLines(part.lines, MASS_PAGE_CHARS, MASS_ROW_CHARS);
		const all = pages.length ? pages : [[]];
		all.forEach((lines, pageIndex) => {
			steps.push({ partId: id, partIndex, pageIndex, totalPages: all.length, lines });
		});
	});

	return {
		massIndex: index,
		massName: mass.masses.length > 1 && chosen ? massNameLabel(chosen.name) : '',
		parts,
		steps,
		partStartIndex
	};
}

/** Step index for a part and page, clamped to that part's pages (keeps the place when the language changes). */
export function massStepIndex(plan: MassPlan, partIndex: number, pageIndex: number): number {
	const part = plan.parts[Math.max(0, Math.min(partIndex, plan.parts.length - 1))];
	if (!part) return 0;
	const start = plan.partStartIndex[part.id];
	const total = plan.steps[start]?.totalPages ?? 1;
	return start + Math.max(0, Math.min(pageIndex, total - 1));
}

/** Label for the primary OK button so the family always knows what pressing Select advances to. */
export function nextMassStepLabel(plan: MassPlan, stepIndex: number): string {
	const cur = plan.steps[stepIndex];
	const next = plan.steps[stepIndex + 1];
	if (!cur || !next) return 'Finish · Back to Today';
	if (next.partIndex !== cur.partIndex) return `Next: ${plan.parts[next.partIndex].label}`;
	return `Next: Page ${next.pageIndex + 1} of ${next.totalPages}`;
}
