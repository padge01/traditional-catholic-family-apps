import { describe, expect, it } from 'vitest';
import { chosen, massName, massParts, partTitle } from './mass';

describe('partTitle', () => {
	it('drops a trailing stop or comma', () => {
		expect(partTitle('Alleluia.')).toBe('Alleluia');
		expect(partTitle('I. Readings from Scripture, Passion,')).toBe('I. Readings from Scripture, Passion');
	});
	it('sets a name printed in capitals in ordinary case', () => {
		expect(partTitle('COLLECT')).toBe('Collect');
		expect(partTitle('HYMN TO CHRIST THE KING')).toBe('Hymn to Christ the King');
	});
	it('leaves an ordinary name alone', () => expect(partTitle('Postcommunion')).toBe('Postcommunion'));
});

describe('massParts', () => {
	it('joins an untitled part to the one before it, after a gap', () => {
		const parts = massParts([
			{ title: 'Preface', la: ['Vere dignum'], en: ['It is truly meet'] },
			{ title: '', la: ['Communicántes'], en: ['Communicating'] },
			{ title: 'Communion', la: ['Commúnio'], en: ['Communion'] }
		]);
		expect(parts.map((p) => p.title)).toEqual(['Preface', 'Communion']);
		expect(parts[0].en).toEqual(['It is truly meet', 0, 'Communicating']);
	});
	it('names an untitled first part', () => {
		expect(massParts([{ title: '', la: ['a'], en: ['b'] }])[0].title).toBe('Beginning');
	});
	it('leaves the parts it was given unchanged', () => {
		const given = [
			{ title: 'Preface', la: ['a'], en: ['b'] },
			{ title: '', la: ['c'], en: ['d'] }
		];
		massParts(given);
		expect(given[0].en).toEqual(['b']);
	});
});

describe('chosen', () => {
	it('counts from 1 in the address', () => expect(chosen('2', 3, 2)).toBe(1));
	it('falls back when missing, out of range, or not a whole number', () => {
		expect(chosen(null, 3, 2)).toBe(2);
		expect(chosen('0', 3, 2)).toBe(2);
		expect(chosen('4', 3, 2)).toBe(2);
		expect(chosen('1.5', 3, 2)).toBe(2);
		expect(chosen('x', 3, 2)).toBe(2);
	});
});

describe('massName', () => {
	it('names the three Masses of Christmas plainly', () => {
		expect(['Missa prima', 'Missa secunda', 'Missa tertia'].map(massName)).toEqual(['At Midnight', 'At Dawn', 'During the Day']);
	});
	it('keeps a name it does not know', () => expect(massName('Missa')).toBe('Missa'));
});
