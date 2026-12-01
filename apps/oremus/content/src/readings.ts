/** What Today reads from the day's Mass (as Divinum Officium prints it): the Gospel and the Collect, in English. */
import type { Line, Mass } from './schema.ts';

/** A scripture reference line: "Luke 21:25-33", "John 18. 1-40; 19. 1-42". */
const isReference = (l: Line): l is ['r', string] => Array.isArray(l) && l[0] === 'r' && /\d/.test(l[1]);

/**
 * The Mass whose readings Today shows. Where a day has more than one, the engine lists the day's own Mass last: the
 * Mass of the Lord's Supper after the Chrism Mass, Christmas's Mass during the Day, the shorter form of an Ember Saturday.
 */
const mainMass = (mass: Mass) => mass.masses[mass.masses.length - 1];

export type Gospel = { announce: string; reference: string; lines: Line[] };

/**
 * The Gospel: how it is announced ("Continuation ✠ of the Holy Gospel according to Luke"), its reference, and its text,
 * without the prayers and answers around it. Palm Sunday's is the last of its two; Good Friday's is the Passion.
 */
export function gospelOf(mass: Mass): Gospel | undefined {
	const part = mainMass(mass).parts.findLast((p) => /^(gospel|passion)$/i.test(p.title));
	if (!part) return undefined;
	const at = part.en.findLastIndex(isReference);
	if (at < 0) return undefined;
	// The announcement is the last plain line before the reference; "Glory be to Thee, O Lord" may come between.
	const before = part.en.slice(0, at).findLast((l) => typeof l === 'string');
	const end = part.en.findIndex((l, i) => i > at && Array.isArray(l) && l[0] === 'm');
	const lines = part.en.slice(at + 1, end < 0 ? undefined : end);
	while (lines.at(-1) === 0) lines.pop();
	return {
		announce: typeof before === 'string' ? before.replace(/\s\+\s/, ' ✠ ').replace(/\.$/, '') : '',
		reference: (part.en[at] as ['r', string])[1].replace(/\.$/, ''),
		lines
	};
}

/** The day's own prayer: the first Collect, from "Let us pray." to its Amen (commemorations' collects follow it). */
export function collectOf(mass: Mass): Line[] | undefined {
	const part = mainMass(mass).parts.find((p) => /^collect$/i.test(p.title));
	if (!part) return undefined;
	const amen = part.en.findIndex((l) => Array.isArray(l) && l[0] === 'm' && /^amen\.?$/i.test(l[2]));
	return part.en.slice(0, amen < 0 ? undefined : amen + 1);
}
