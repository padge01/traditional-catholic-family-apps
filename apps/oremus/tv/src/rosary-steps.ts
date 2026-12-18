/**
 * Pure bead-by-bead step sequence for the TV Rosary prayer room, built directly from `@oremus/content/rosary`.
 * One thumb on OK walks the whole Rosary in exact SSPX chapel-card order; Skip jumps straight to the next part/decade.
 * Each bead step carries the content script's id as its `cueId`, so recordings with timestamp cues auto-advance and
 * seek cleanly. The script decides the beads and their order; this file decides only how the TV shows them.
 */
import { buildScript, ROSARY_SETS, rosaryParts, type AfterPrayer, type RosaryPart, type Stage } from '@oremus/content/rosary';
import { paginateLitany } from './pagination.ts';

export type RosaryStep =
	| { kind: 'opening-creed'; partId: 'opening'; partIndex: number; label: string; cueId: string }
	| { kind: 'opening-our-father'; partId: 'opening'; partIndex: number; label: string; cueId: string }
	| { kind: 'opening-hail-mary'; partId: 'opening'; partIndex: number; bead: number; label: string; cueId: string }
	| { kind: 'opening-glory-be'; partId: 'opening'; partIndex: number; label: string; cueId: string }
	| { kind: 'decade-our-father'; partId: string; partIndex: number; mysteryIndex: number; label: string; cueId: string }
	| { kind: 'decade-hail-mary'; partId: string; partIndex: number; mysteryIndex: number; bead: number; label: string; cueId: string }
	| { kind: 'decade-glory-fatima'; partId: string; partIndex: number; mysteryIndex: number; label: string; cueId: string }
	| { kind: 'salve-page'; partId: 'salve'; partIndex: number; pageIndex: number; label: string; cueId: string }
	| {
			kind: 'after-page';
			partId: string;
			partIndex: number;
			prayer: AfterPrayer;
			note?: string;
			pageIndex: number;
			totalPages: number;
			label: string;
			cueId?: undefined;
	  };

export interface RosaryPlan {
	parts: RosaryPart[];
	steps: RosaryStep[];
	/** Maps each `RosaryPart.id` to its first step index in `steps` (for Order jumps and Skip-to-next-part). */
	partStartIndex: Record<string, number>;
}

/** The script's beads for one stage, with the part of the id after the colon: sign, creed, of, hm1…, gb, salve, prayer. */
const SCRIPT = buildScript(ROSARY_SETS.joyful);
const beadsOf = (stage: Stage, mystery = -1) =>
	SCRIPT.filter((step) => step.stage === stage && step.mystery === mystery).map(({ id }) => ({ id, key: id.split(':')[1] }));
const hailMary = (key: string) => (/^hm\d+$/.test(key) ? Number(key.slice(2)) : 0);

export function buildRosaryPlan(month: number, eastertide: boolean): RosaryPlan {
	const parts = rosaryParts(month, eastertide);
	const steps: RosaryStep[] = [];
	const partStartIndex: Record<string, number> = {};

	parts.forEach((part, partIndex) => {
		partStartIndex[part.id] = steps.length;

		if (part.id === 'opening') {
			const beads = beadsOf('opening');
			const total = beads.filter(({ key }) => hailMary(key)).length;
			for (const { id: cueId, key } of beads) {
				const bead = hailMary(key);
				// The TV says the Creed on the Sign of the Cross's page.
				if (key === 'creed') continue;
				if (key === 'sign') steps.push({ kind: 'opening-creed', partId: 'opening', partIndex, label: 'Sign of the Cross & Creed', cueId });
				else if (key === 'of') steps.push({ kind: 'opening-our-father', partId: 'opening', partIndex, label: 'Our Father', cueId });
				else if (bead) steps.push({ kind: 'opening-hail-mary', partId: 'opening', partIndex, bead, label: `Hail Mary ${bead} of ${total}`, cueId });
				else steps.push({ kind: 'opening-glory-be', partId: 'opening', partIndex, label: 'Glory Be', cueId });
			}
			return;
		}

		if ('mysteryIndex' in part) {
			const mysteryIndex = part.mysteryIndex;
			const beads = beadsOf('mystery', mysteryIndex);
			const total = beads.filter(({ key }) => hailMary(key)).length;
			for (const { id: cueId, key } of beads) {
				const bead = hailMary(key);
				const at = { partId: part.id, partIndex, mysteryIndex, cueId };
				if (key === 'of') steps.push({ kind: 'decade-our-father', ...at, label: 'Our Father' });
				else if (bead) steps.push({ kind: 'decade-hail-mary', ...at, bead, label: `Hail Mary ${bead} of ${total}` });
				else steps.push({ kind: 'decade-glory-fatima', ...at, label: 'Glory Be & Fatima' });
			}
			return;
		}

		if (part.id === 'salve') {
			const labels = ['Hail Holy Queen', 'Closing Prayer'];
			const beads = beadsOf('closing');
			beads.forEach(({ id: cueId }, pageIndex) => {
				steps.push({ kind: 'salve-page', partId: 'salve', partIndex, pageIndex, label: `${labels[pageIndex]} (${pageIndex + 1}/${beads.length})`, cueId });
			});
			return;
		}

		if ('prayer' in part) {
			const totalPages = part.prayer.litany ? paginateLitany(part.prayer.litany).length : Math.max(1, part.prayer.pages.length);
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
