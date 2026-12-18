import { describe, expect, it } from 'vitest';
import { buildRosaryPlan, nextStepLabel } from './rosary-steps';
import { CUE_ORDER, LITANIES } from '@oremus/content/rosary';
import { paginateLitany } from './pagination';

describe('buildRosaryPlan', () => {
	it('builds the complete guided bead sequence in chapel-card order', () => {
		const plan = buildRosaryPlan(12, false);
		// Opening has 6 steps (Sign+Creed, OF, 3x HM, GB)
		expect(plan.partStartIndex['opening']).toBe(0);
		expect(plan.partStartIndex['mystery-1']).toBe(6);
		// Each decade has 12 steps (OF + 10 HM + Glory Be & Fatima)
		expect(plan.partStartIndex['mystery-2']).toBe(18);
		expect(plan.partStartIndex['mystery-5']).toBe(54);
		expect(plan.partStartIndex['salve']).toBe(66);
		// Next label transitions cleanly from bead 10 to Glory Be & Fatima, then to Second decade
		const dec1Bead10 = plan.partStartIndex['mystery-1'] + 10;
		expect(plan.steps[dec1Bead10].kind).toBe('decade-hail-mary');
		expect(nextStepLabel(plan, dec1Bead10)).toBe('Next: Glory Be & Fatima');
		expect(nextStepLabel(plan, dec1Bead10 + 1)).toBe('Next: Second decade');
	});

	it('includes every page of the Litany of Our Lady in October, numbered', () => {
		const oct = buildRosaryPlan(10, false);
		const litanySteps = oct.steps.filter((s) => s.kind === 'after-page' && s.prayer.litany);
		const ourLady = LITANIES.find((l) => l.id === 'our-lady')!;
		expect(litanySteps).toHaveLength(paginateLitany(ourLady).length);
		expect(litanySteps.at(-1)?.label).toBe(`Litany (${litanySteps.length}/${litanySteps.length})`);
	});
});

describe('cues', () => {
	it('gives every bead the content script’s id, in its order, with the Creed said on the first page', () => {
		const ids = buildRosaryPlan(6, false).steps.flatMap(({ cueId }) => (cueId ? [cueId] : []));
		expect(ids).toEqual(CUE_ORDER.filter((id) => id !== 'o:creed'));
	});
});
