/** How the Mass page reads a day's Mass: its Masses' plain names, its parts, and the choice in the address. */
import type { Line, Mass } from '@oremus/content/schema';

export type Part = { title: string; la: Line[]; en: Line[] };

/**
 * Plain English names for the Masses of a day that has more than one, as the engine names them. Any other name is shown
 * as the engine gives it.
 */
const MASS_NAMES: Record<string, string> = {
	'Missa prima': 'At Midnight',
	'Missa secunda': 'At Dawn',
	'Missa tertia': 'During the Day',
	'Missa 1': 'First Mass',
	'Missa 2': 'Second Mass',
	'Missa 3': 'Third Mass',
	'forma longior': 'Longer form',
	'forma brevior': 'Shorter form',
	'de Missa chrismatis': 'Chrism Mass',
	'Missa in coena Domini': 'The Lord’s Supper'
};

export const massName = (name: string) => MASS_NAMES[name] ?? name;

const SMALL = new Set(['a', 'an', 'and', 'at', 'for', 'in', 'of', 'on', 'the', 'to']);

/** A part's name as a label: no trailing stop or comma, and a name printed in capitals ("COLLECT") in ordinary case. */
export function partTitle(title: string): string {
	const t = title.trim().replace(/[.,;:]+$/, '');
	if (t !== t.toUpperCase()) return t;
	return t
		.toLowerCase()
		.split(' ')
		.map((w, i) => (i > 0 && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
		.join(' ');
}

/**
 * A Mass's parts as the page steps through them. The engine leaves a part untitled where it carries on the part before
 * (Christmas's Communicantes after its Preface), so such a part joins the one before it, after a gap.
 */
export function massParts(parts: Part[]): Part[] {
	const out: Part[] = [];
	for (const p of parts) {
		const last = out.at(-1);
		if (!p.title.trim() && last) {
			last.la = [...last.la, 0, ...p.la];
			last.en = [...last.en, 0, ...p.en];
		} else out.push({ title: p.title.trim() ? partTitle(p.title) : 'Beginning', la: p.la, en: p.en });
	}
	return out;
}

/**
 * A number from the address (counted from 1) as an index into a list of `count`, or `fallback` when it is missing or
 * out of range.
 */
export function chosen(param: string | null, count: number, fallback: number): number {
	const n = Number(param);
	return param && Number.isInteger(n) && n >= 1 && n <= count ? n - 1 : fallback;
}

/**
 * The day's own Mass where a day has more than one: the engine lists it last (Christmas's Mass during the Day, the
 * Lord's Supper after the Chrism Mass, an Ember Saturday's shorter form), as Today's Gospel is read from it too.
 */
export const mainMassIndex = (mass: Mass) => mass.masses.length - 1;
