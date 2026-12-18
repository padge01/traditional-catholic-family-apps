import { describe, expect, it } from 'vitest';
import { highlights } from './liturgy.ts';
import type { Day } from './schema.ts';

describe('highlights', () => {
	const day = (date: string, marks: Partial<Day>): Day => ({
		date,
		season: 'adventus',
		feast: date,
		rank: '3',
		color: 'violaceus',
		kind: 'feria',
		commemorations: [],
		holyDay: false,
		fast: false,
		abstinence: false,
		...marks
	});

	it('lists holy days once, other first-class days, and fast days, from the marks on each day', () => {
		const days = [
			day('2026-12-06', { rank: '1' }),
			day('2026-12-07', { fast: true, abstinence: true }),
			day('2026-12-08', { rank: '1', holyDay: true }),
			day('2026-12-11', { abstinence: true }),
			day('2026-12-24', { rank: '1', fast: true })
		];
		const { holy, first, fast } = highlights(days);
		expect(holy.map((d) => d.date)).toEqual(['2026-12-08']);
		expect(first.map((d) => d.date)).toEqual(['2026-12-06', '2026-12-24']);
		expect(fast.map((d) => d.date)).toEqual(['2026-12-07', '2026-12-24']);
	});
});
