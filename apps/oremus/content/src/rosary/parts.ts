/**
 * The parts of the Rosary in the order of the family's chapel card: one shared list for
 * navigation, Previous/Next stepping, bead counts, and the painting shown beside each part.
 */
import { afterRosary, monthName, type AfterPrayer } from './after.ts';

export type RosaryPartGroup = 'rosary' | 'after';

export type RosaryPart =
	| { id: 'opening'; group: 'rosary'; label: string; beads: 3 }
	| { id: `mystery-${1 | 2 | 3 | 4 | 5}`; group: 'rosary'; label: string; beads: 10; mysteryIndex: 0 | 1 | 2 | 3 | 4 }
	| { id: 'salve'; group: 'after'; label: string }
	| { id: string; group: 'after'; label: string; prayer: AfterPrayer; note?: string };

const ORDINALS = ['First', 'Second', 'Third', 'Fourth', 'Fifth'] as const;

/** Every part of the Rosary for a given month and season, in the order prayed. */
export function rosaryParts(month: number, eastertide: boolean): RosaryPart[] {
	const decades: RosaryPart[] = ORDINALS.map((ord, i) => ({
		id: `mystery-${(i + 1) as 1 | 2 | 3 | 4 | 5}` as `mystery-${1 | 2 | 3 | 4 | 5}`,
		group: 'rosary' as const,
		label: `${ord} decade`,
		beads: 10 as const,
		mysteryIndex: i as 0 | 1 | 2 | 3 | 4
	}));

	const after: RosaryPart[] = afterRosary(month, eastertide).map((prayer) => ({
		id: prayer.id,
		group: 'after',
		label: prayer.short,
		prayer,
		note: prayer.litany
			? `for ${monthName(month)}`
			: prayer.id === 'regina-caeli'
				? 'in Eastertide, in place of the Angelus'
				: undefined
	}));

	return [
		{ id: 'opening', group: 'rosary', label: 'Opening prayers', beads: 3 },
		...decades,
		{ id: 'salve', group: 'after', label: 'Hail Holy Queen' },
		...after
	];
}

/** Finds a part by id, falling back to the opening prayers when absent or not part of this day's Rosary. */
export function resolvePart(parts: RosaryPart[], id: string | null | undefined): RosaryPart {
	if (!id) return parts[0];
	return parts.find((p) => p.id === id) ?? parts[0];
}

/** Which mystery's painting accompanies this part, and whether the five decades have already finished. */
export function paintingForPart(part: RosaryPart): { mysteryIndex: number; pastDecades: boolean } {
	if ('mysteryIndex' in part) return { mysteryIndex: part.mysteryIndex, pastDecades: false };
	if (part.id === 'opening') return { mysteryIndex: 0, pastDecades: false };
	return { mysteryIndex: 4, pastDecades: true };
}
