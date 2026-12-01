import { describe, expect, it } from 'vitest';
import { paintingForPart, resolvePart, rosaryParts } from './parts.ts';

describe('Rosary parts', () => {
	it('builds the chapel card sequence with a litany in October and without one in December', () => {
		const dec = rosaryParts(12, false);
		expect(dec.map((p) => p.id)).toEqual([
			'opening',
			'mystery-1',
			'mystery-2',
			'mystery-3',
			'mystery-4',
			'mystery-5',
			'salve',
			'st-michael',
			'st-joseph',
			'priests',
			'angelus',
			'divine-assistance'
		]);

		const oct = rosaryParts(10, false);
		expect(oct.map((p) => p.id)).toEqual([
			'opening',
			'mystery-1',
			'mystery-2',
			'mystery-3',
			'mystery-4',
			'mystery-5',
			'salve',
			'litany',
			'st-michael',
			'st-joseph',
			'priests',
			'angelus',
			'divine-assistance'
		]);
		const litany = oct.find((p) => p.id === 'litany');
		expect(litany && 'note' in litany ? litany.note : undefined).toBe('for October');
	});

	it('switches Angelus to Regina Caeli in Eastertide', () => {
		const easter = rosaryParts(4, true);
		expect(easter.some((p) => p.id === 'regina-caeli')).toBe(true);
		expect(easter.some((p) => p.id === 'angelus')).toBe(false);
	});

	it('falls back safely to opening prayers when a step id is absent on that day', () => {
		const dec = rosaryParts(12, false);
		expect(resolvePart(dec, 'litany').id).toBe('opening');
		expect(resolvePart(dec, 'mystery-3').id).toBe('mystery-3');
		expect(resolvePart(dec, null).id).toBe('opening');
	});

	it('maps each part to the right painting and faded state', () => {
		const dec = rosaryParts(12, false);
		expect(paintingForPart(resolvePart(dec, 'opening'))).toEqual({ mysteryIndex: 0, pastDecades: false });
		expect(paintingForPart(resolvePart(dec, 'mystery-3'))).toEqual({ mysteryIndex: 2, pastDecades: false });
		expect(paintingForPart(resolvePart(dec, 'salve'))).toEqual({ mysteryIndex: 4, pastDecades: true });
		expect(paintingForPart(resolvePart(dec, 'st-michael'))).toEqual({ mysteryIndex: 4, pastDecades: true });
	});
});
