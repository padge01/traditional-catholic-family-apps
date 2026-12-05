/**
 * Pure bead-by-bead step sequence for the TV Rosary prayer room, built directly from `@oremus/content/rosary`.
 * One thumb on OK walks the whole Rosary in exact SSPX chapel-card order; Skip jumps straight to the next part/decade.
 */
import { rosaryParts, type AfterPrayer, type RosaryPart } from '@oremus/content/rosary';

export type RosaryStep =
	| { kind: 'opening-creed'; partId: 'opening'; partIndex: number; label: string }
	| { kind: 'opening-our-father'; partId: 'opening'; partIndex: number; label: string }
	| { kind: 'opening-hail-mary'; partId: 'opening'; partIndex: number; bead: 1 | 2 | 3; label: string }
	| { kind: 'opening-glory-be'; partId: 'opening'; partIndex: number; label: string }
	| { kind: 'decade-our-father'; partId: string; partIndex: number; mysteryIndex: number; label: string }
	| { kind: 'decade-hail-mary'; partId: string; partIndex: number; mysteryIndex: number; bead: number; label: string }
	| { kind: 'decade-glory-fatima'; partId: string; partIndex: number; mysteryIndex: number; label: string }
	| { kind: 'salve-page'; partId: 'salve'; partIndex: number; pageIndex: 0 | 1; label: string }
	| { kind: 'after-page'; partId: string; partIndex: number; prayer: AfterPrayer; note?: string; pageIndex: number; totalPages: number; label: string };

export interface RosaryPlan {
	parts: RosaryPart[];
	steps: RosaryStep[];
	/** Maps each `RosaryPart.id` to its first step index in `steps` (for Order jumps and Skip-to-next-part). */
	partStartIndex: Record<string, number>;
}

export function buildRosaryPlan(month: number, eastertide: boolean): RosaryPlan {
	const parts = rosaryParts(month, eastertide);
	const steps: RosaryStep[] = [];
	const partStartIndex: Record<string, number> = {};

	parts.forEach((part, partIndex) => {
		partStartIndex[part.id] = steps.length;

		if (part.id === 'opening') {
			steps.push({ kind: 'opening-creed', partId: 'opening', partIndex, label: 'Sign of the Cross & Creed' });
			steps.push({ kind: 'opening-our-father', partId: 'opening', partIndex, label: 'Our Father' });
			steps.push({ kind: 'opening-hail-mary', partId: 'opening', partIndex, bead: 1, label: 'Hail Mary 1 of 3' });
			steps.push({ kind: 'opening-hail-mary', partId: 'opening', partIndex, bead: 2, label: 'Hail Mary 2 of 3' });
			steps.push({ kind: 'opening-hail-mary', partId: 'opening', partIndex, bead: 3, label: 'Hail Mary 3 of 3' });
			steps.push({ kind: 'opening-glory-be', partId: 'opening', partIndex, label: 'Glory Be' });
			return;
		}

		if ('mysteryIndex' in part) {
			const m = part.mysteryIndex;
			steps.push({ kind: 'decade-our-father', partId: part.id, partIndex, mysteryIndex: m, label: 'Our Father' });
			for (let bead = 1; bead <= 10; bead++) {
				steps.push({
					kind: 'decade-hail-mary',
					partId: part.id,
					partIndex,
					mysteryIndex: m,
					bead,
					label: `Hail Mary ${bead} of 10`
				});
			}
			steps.push({ kind: 'decade-glory-fatima', partId: part.id, partIndex, mysteryIndex: m, label: 'Glory Be & Fatima' });
			return;
		}

		if (part.id === 'salve') {
			steps.push({ kind: 'salve-page', partId: 'salve', partIndex, pageIndex: 0, label: 'Hail Holy Queen (1/2)' });
			steps.push({ kind: 'salve-page', partId: 'salve', partIndex, pageIndex: 1, label: 'Closing Prayer (2/2)' });
			return;
		}

		if ('prayer' in part) {
			const totalPages = part.prayer.litany ? 3 : Math.max(1, part.prayer.pages.length);
			for (let pageIndex = 0; pageIndex < totalPages; pageIndex++) {
				steps.push({
					kind: 'after-page',
					partId: part.id,
					partIndex,
					prayer: part.prayer,
					note: part.note,
					pageIndex,
					totalPages,
					label: totalPages > 1 ? `${part.label} (${pageIndex + 1}/${totalPages})` : part.label
				});
			}
		}
	});

	return { parts, steps, partStartIndex };
}

/** Label for the primary OK button so the family always knows what pressing Select advances to. */
export function nextStepLabel(plan: RosaryPlan, stepIndex: number): string {
	const next = plan.steps[stepIndex + 1];
	if (!next) return 'Finish · Back to Today';
	const cur = plan.steps[stepIndex];
	if (next.partIndex !== cur.partIndex) {
		return `Next: ${plan.parts[next.partIndex].label}`;
	}
	if (next.kind === 'opening-hail-mary') return `Next: Hail Mary ${next.bead} of 3`;
	if (next.kind === 'decade-hail-mary') return `Next: Hail Mary ${next.bead} of 10`;
	if (next.kind === 'decade-glory-fatima') return 'Next: Glory Be & Fatima';
	if (next.kind === 'opening-glory-be') return 'Next: Glory Be';
	if (next.kind === 'opening-our-father') return 'Next: Our Father';
	if (next.kind === 'salve-page') return 'Next: Closing prayer';
	if (next.kind === 'after-page') return `Next: Page ${next.pageIndex + 1} of ${next.totalPages}`;
	return `Next: ${next.label}`;
}
