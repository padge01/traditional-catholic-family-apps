import { describe, expect, it } from 'vitest';
import { collectOf, gospelOf } from './readings.ts';
import type { Line, Mass } from './schema.ts';

const mass = (...masses: [string, { title: string; en: Line[] }[]][]): Mass => ({
	title: 'Test',
	masses: masses.map(([name, parts]) => ({ name, parts: parts.map((p) => ({ ...p, la: [] })) }))
});

// Shaped as the engine prints the First Sunday of Advent.
const advent = mass([
	'Missa',
	[
		{ title: 'Collect', en: ['Let us pray.', 'Put forth Your power, O Lord.', 'Who livest and reignest.', ['m', '℟.', 'Amen'], 0, 'Let us pray.', ['r', 'Commemoration'], 'Another collect.', ['m', '℟.', 'Amen']] },
		{ title: 'Gospel', en: ['Continuation ✠ of the Holy Gospel according to Luke', ['m', '℟.', 'Glory be to Thee, O Lord.'], ['r', 'Luke 21:25-33'], 'At that time, Jesus said.', ['m', '℟.', 'Praise be to Thee, O Christ.']] }
	]
]);

describe('gospelOf', () => {
	it('gives the announcement, the reference and the text alone', () => {
		expect(gospelOf(advent)).toEqual({ announce: 'Continuation ✠ of the Holy Gospel according to Luke', reference: 'Luke 21:25-33', lines: ['At that time, Jesus said.'] });
	});

	it('reads the Passion, its singers marked inside the text, after the prayers before it', () => {
		const palms = mass(['Missa', [{ title: 'Gospel', en: ['Cleanse my heart.', ['m', 'D.', 'Sir, give me thy blessing.'], 0, 'The Passion of Our Lord Jesus Christ according to Matthew.', ['r', 'Matt 26:36-75; 27:1-60.'], 'Then Jesus came. {{J.}} Sit you here.'] }]]);
		expect(gospelOf(palms)).toEqual({ announce: 'The Passion of Our Lord Jesus Christ according to Matthew', reference: 'Matt 26:36-75; 27:1-60', lines: ['Then Jesus came. {{J.}} Sit you here.'] });
	});

	it("takes the day's own Mass, listed last: the Lord's Supper, not the Chrism Mass", () => {
		const thursday = mass(
			['de Missa chrismatis', [{ title: 'Gospel', en: ['Gospel according to Mark', ['r', 'Mark 14:3-9'], 'The chrism.'] }]],
			['Missa in coena Domini', [{ title: 'Gospel', en: ['Gospel according to John', ['r', 'John 13:1-15'], 'Before the festival day of the pasch.'] }]]
		);
		expect(gospelOf(thursday)?.reference).toBe('John 13:1-15');
	});

	it('changes a plain + in the announcement to the cross', () => {
		const plus = mass(['Missa', [{ title: 'GOSPEL', en: ['Continuation + of the Holy Gospel according to Matthew', ['r', 'Matt 28:1-7'], 'And in the end of the Sabbath.'] }]]);
		expect(gospelOf(plus)?.announce).toBe('Continuation ✠ of the Holy Gospel according to Matthew');
	});

	it('is missing when the Mass has no Gospel', () => {
		expect(gospelOf(mass(['Missa', [{ title: 'Introit', en: ['To You I lift up my soul.'] }]]))).toBeUndefined();
	});
});

describe('collectOf', () => {
	it("gives the day's own Collect to its Amen, without the commemorations' after it", () => {
		expect(collectOf(advent)).toEqual(['Let us pray.', 'Put forth Your power, O Lord.', 'Who livest and reignest.', ['m', '℟.', 'Amen']]);
	});

	it('is missing on Good Friday, which has none', () => {
		expect(collectOf(mass(['Missa', [{ title: 'Passion', en: [] }]]))).toBeUndefined();
	});
});
