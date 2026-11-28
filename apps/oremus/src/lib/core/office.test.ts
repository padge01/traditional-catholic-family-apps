import { describe, expect, it } from 'vitest';
import { inlineParts, lineText, validLine } from './office.js';

describe('Office text: ink and rubric', () => {
	it('colours {{…}}, the crosses and the psalm’s asterisk, and nothing else', () => {
		expect(inlineParts('Deus ✠ in adiutórium meum inténde.')).toEqual([
			{ text: 'Deus ', rubric: false },
			{ text: '✠', rubric: true },
			{ text: ' in adiutórium meum inténde.', rubric: false }
		]);
		expect(inlineParts('Glória Patri, et Fílio, * et Spirítui Sancto.').map((p) => p.rubric)).toEqual([false, true, false]);
		expect(inlineParts('O Lord. {{℣.}} He asked life of You.')).toEqual([
			{ text: 'O Lord. ', rubric: false },
			{ text: '℣.', rubric: true },
			{ text: ' He asked life of You.', rubric: false }
		]);
		// A star inside a word is only a star.
		expect(inlineParts('a*b')).toEqual([{ text: 'a*b', rubric: false }]);
	});

	it('turns round in a rubric line: the braces mark the words in ink', () => {
		expect(inlineParts('{{Pater Noster}} dicitur secreto', true)).toEqual([
			{ text: 'Pater Noster', rubric: false },
			{ text: ' dicitur secreto', rubric: true }
		]);
	});

	it('accepts only the known line shapes, and never markup', () => {
		expect(validLine(0)).toBe(true);
		expect(validLine('Amen.')).toBe(true);
		expect(validLine(['h', 'Psalmi'])).toBe(true);
		expect(validLine(['h', 'Epistle', 'Rom 13, 11-14'])).toBe(true);
		expect(validLine(['m', '℣.', 'Dóminus vobíscum.'])).toBe(true);
		expect(validLine(['v', 'Cantáte Dómino'])).toBe(true);
		expect(validLine('<b>bold</b>')).toBe(false);
		expect(validLine(['r', '<script>alert(1)</script>'])).toBe(false);
		expect(validLine(['x', 'unknown'])).toBe(false);
		expect(validLine(['m', '℣.'])).toBe(false);
		expect(validLine(1)).toBe(false);
	});

	it('reads a line as plain words', () => {
		expect(lineText(['m', '℟.', 'Deo grátias.'])).toBe('℟. Deo grátias.');
		expect(lineText('Te Deum {{(Fit reverentia)}} laudámus')).toBe('Te Deum (Fit reverentia) laudámus');
		expect(lineText(0)).toBe('');
	});
});
