import { existsSync, readdirSync, readFileSync } from 'node:fs';
import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { Mass, type Line } from '@oremus/content/schema';
import {
	MASS_PAGE_CHARS,
	MASS_ROW_CHARS,
	buildMassPlan,
	defaultMassIndex,
	massNameLabel,
	massPartLabel,
	massStepIndex,
	nextMassStepLabel
} from './mass-steps';

const long = (sentence: string, times: number) => Array.from({ length: times }, () => sentence).join(' ');

const part = (title: string, en: Line[], la: Line[] = en) => ({ title, en, la });

const PROPERS = (n: number) => [
	part('Introit', [['r', 'Ps 79:2'], 'People of Sion, behold the Lord shall come to save the nations.'], [['r', 'Ps 79:2'], 'Pópulus Sion, ecce, Dóminus véniet.']),
	part('Collect', ['Let us pray.', `Stir up our hearts, O Lord (${n}).`, ['m', '℟.', 'Amen']]),
	part('Lesson', ['Lesson from the letter of St. Paul the Apostle to the Romans', ['r', 'Rom 15:4-13'], long('Brethren: Whatever things have been written have been written for our instruction.', 14)], [
		'Lectio Epístolæ beáti Pauli Apostoli ad Romános',
		['r', 'Rom 15:4-13'],
		'Fratres: Quæcúmque scripta sunt, ad nostram doctrínam scripta sunt.'
	]),
	part('Gradual', [['r', 'Ps 49:2-3'], 'Out of Sion, the perfection of beauty.', ['m', '℣.', 'Gather His saints together to Him. Alleluia, alleluia.']], [
		['r', 'Ps 49:2-3'],
		'Ex Sion spécies decóris eius.',
		['m', '℣.', 'Congregáte illi sanctos eius. Allelúia, allelúia.']
	]),
	part('Gospel', ['Continuation of the Holy Gospel according to Luke', ['r', 'Luke 21:25-33'], long('At that time Jesus said to His disciples: There shall be signs in the sun and in the moon and in the stars.', 12)]),
	part('Offertory', ['Wilt Thou not turn again, O God, and quicken us?']),
	part('Secret', ['Be appeased, O Lord, by our humble prayers and offerings.']),
	part('Preface', ['It is truly meet and just, right and helpful to salvation.']),
	part('', ['Communicating, and keeping this most holy day.'], ['Communicántes, et diem sacratíssimum celebrántes.']),
	part('Communion', ['Jerusalem, arise and stand on high.']),
	part('Postcommunion', ['Let us pray.', 'May we receive Thy mercy, O Lord, in the midst of Thy temple.'])
];

const ONE: Mass = { title: 'Dominica II Adventus', masses: [{ name: 'Missa', parts: PROPERS(0) }] };
const CHRISTMAS: Mass = {
	title: 'In Nativitate Domini in nocte',
	masses: [
		{ name: 'Missa prima', parts: PROPERS(1) },
		{ name: 'Missa secunda', parts: PROPERS(2) },
		{ name: 'Missa tertia', parts: PROPERS(3) }
	]
};

describe('massPartLabel', () => {
	it('names every proper plainly, reading the chants after the Epistle from their Latin', () => {
		const labels = buildMassPlan(ONE, 0, 'en').parts.map((p) => p.label);
		expect(labels).toEqual([
			'Introit',
			'Collect',
			'Epistle',
			'Gradual & Alleluia',
			'Gospel',
			'Offertory',
			'Secret',
			'Preface',
			'Communicantes',
			'Communion',
			'Postcommunion'
		]);
	});

	it('tells a Lesson, a Tract, a Paschaltide Alleluia, and a Sequence apart', () => {
		expect(massPartLabel(part('Lesson', ['Lesson from the Prophet Isaias', 'In those days...'], ['Léctio Isaíæ Prophétæ']))).toBe('Lesson');
		expect(
			massPartLabel(part('Gradual', ['Relieve the troubles of my heart.', 0, ['r', 'Tract'], 'Give thanks to the Lord.'], ['Tribulatiónes cordis mei.', 0, ['r', 'Tractus'], 'Confitémini Dómino.']))
		).toBe('Gradual & Tract');
		expect(massPartLabel(part('Gradual', ['Alleluia, alleluia.', ['m', '℣.', 'Send forth Your Spirit.'], 0, ['h', 'Sequentia'], 'Holy Spirit! Lord of light!'], ['Allelúia, allelúia.', 'Emítte Spíritum tuum.']))).toBe(
			'Alleluia & Sequence'
		);
		expect(massPartLabel(part('Gradual', ['Out of Sion.'], ['Ex Sion.']))).toBe('Gradual');
		expect(massPartLabel(part('Alleluia.', ['Alleluia, alleluia.']))).toBe('Alleluia');
		expect(massPartLabel(part('COLLECT', ['Let us pray.']))).toBe('Collect');
	});

	it('reads an untitled part that only continues the part before it as more pages of that part', () => {
		const mass: Mass = {
			title: 'Sabbato Sancto',
			masses: [{ name: 'Missa', parts: [part('The Readings', ['In the beginning God created heaven and earth.']), part('', [['r', 'THE SECOND READING'], 'In those days, it came to pass.'], ['In diébus illis: Factum est.'])] }]
		};
		const plan = buildMassPlan(mass, 0, 'en');
		expect(plan.parts.map((p) => p.label)).toEqual(['The Readings']);
		expect(plan.steps.flatMap((s) => s.lines)).toContain('In those days, it came to pass.');
	});
});

describe('buildMassPlan', () => {
	it('walks every proper in order with page-sized steps and instant part jumps', () => {
		const plan = buildMassPlan(ONE, 0, 'en');
		expect(plan.massName).toBe('');
		expect(plan.parts).toHaveLength(11);
		expect(plan.steps[0]).toMatchObject({ partId: 'part-0', pageIndex: 0, totalPages: 1 });

		const epistle = plan.partStartIndex['part-2'];
		expect(plan.steps[epistle].totalPages).toBeGreaterThan(1);
		// Steps are in part order with no gaps, and every part starts where partStartIndex says.
		plan.parts.forEach((p, i) => {
			const start = plan.partStartIndex[p.id];
			expect(plan.steps[start]).toMatchObject({ partId: p.id, partIndex: i, pageIndex: 0 });
		});
		const partOrder = plan.steps.map((s) => s.partIndex);
		expect(partOrder).toEqual([...partOrder].sort((a, b) => a - b));
	});

	it('keeps every word of the chosen language and never leaves an empty page', () => {
		for (const lang of ['en', 'la'] as const) {
			const plan = buildMassPlan(ONE, 0, lang);
			const shown = plan.steps.flatMap((s) => s.lines).filter((l) => typeof l === 'string').join(' ');
			for (const p of ONE.masses[0].parts) {
				for (const l of p[lang]) {
					if (typeof l === 'string') {
						for (const sentence of l.match(/[^.!?]+[.!?]*/g) ?? []) expect(shown).toContain(sentence.trim());
					}
				}
			}
			for (const s of plan.steps) expect(s.lines.length).toBeGreaterThan(0);
		}
		expect(buildMassPlan(ONE, 0, 'la').steps[0].lines).toContain('Pópulus Sion, ecce, Dóminus véniet.');
	});

	it('builds the chosen Mass of a three-Mass day with its plain name, defaulting to the day’s own Mass', () => {
		expect(defaultMassIndex(CHRISTMAS)).toBe(2);
		expect(buildMassPlan(CHRISTMAS, 0, 'en').massName).toBe('Midnight Mass');
		expect(buildMassPlan(CHRISTMAS, 1, 'en').massName).toBe('Mass at Dawn');
		const day = buildMassPlan(CHRISTMAS, 2, 'en');
		expect(day.massName).toBe('Mass during the Day');
		expect(day.steps[day.partStartIndex['part-1']].lines).toContain('Stir up our hearts, O Lord (3).');
		// Out-of-range choices clamp to a real Mass.
		expect(buildMassPlan(CHRISTMAS, 9, 'en').massIndex).toBe(2);
	});

	it('names the Masses of All Souls, Ember Saturdays, and Holy Thursday plainly', () => {
		expect(['Missa 1', 'Missa 2', 'Missa 3'].map(massNameLabel)).toEqual(['First Mass', 'Second Mass', 'Third Mass']);
		expect(['forma longior', 'forma brevior'].map(massNameLabel)).toEqual(['Longer form', 'Shorter form']);
		expect(massNameLabel('Missa in coena Domini')).toBe('Mass of the Lord’s Supper');
		expect(massNameLabel('Missa votiva')).toBe('Missa votiva');
	});
});

describe('massStepIndex and nextMassStepLabel', () => {
	it('keeps the place across a language change, clamped to the part’s pages', () => {
		const en = buildMassPlan(ONE, 0, 'en');
		const la = buildMassPlan(ONE, 0, 'la');
		const epistle = en.partStartIndex['part-2'];
		const lastEnPage = en.steps[epistle].totalPages - 1;
		const laIndex = massStepIndex(la, 2, lastEnPage);
		expect(la.steps[laIndex].partId).toBe('part-2');
		expect(la.steps[laIndex].pageIndex).toBe(la.steps[laIndex].totalPages - 1);
		expect(massStepIndex(en, 99, 0)).toBe(en.partStartIndex['part-10']);
	});

	it('says what OK advances to: the next page, the next part, or back to Today', () => {
		const plan = buildMassPlan(ONE, 0, 'en');
		expect(nextMassStepLabel(plan, 0)).toBe('Next: Collect');
		const epistle = plan.partStartIndex['part-2'];
		expect(nextMassStepLabel(plan, epistle)).toBe(`Next: Page 2 of ${plan.steps[epistle].totalPages}`);
		const lastEpistlePage = plan.partStartIndex['part-3'] - 1;
		expect(nextMassStepLabel(plan, lastEpistlePage)).toBe('Next: Gradual & Alleluia');
		expect(nextMassStepLabel(plan, plan.steps.length - 1)).toBe('Finish · Back to Today');
	});
});

// Every Mass the content build bundled (present after `pnpm oremus:content`; the Missal is not kept in git).
const missalDir = new URL('../../web/public/content/missal/', import.meta.url);
describe.skipIf(!existsSync(missalDir))('every bundled Mass', () => {
	it('builds in both languages with no page over the TV reading budget', () => {
		const files = readdirSync(missalDir).filter((f) => f.endsWith('.json'));
		expect(files.length).toBeGreaterThan(0);
		const cost = (l: Line) => {
			const n = typeof l === 'string' ? l.length : Array.isArray(l) ? l.slice(1).join(' ').length : 0;
			return Math.max(1, Math.ceil(n / MASS_ROW_CHARS)) * MASS_ROW_CHARS + Math.round(MASS_ROW_CHARS / 3);
		};
		for (const f of files) {
			const mass = v.parse(Mass, JSON.parse(readFileSync(new URL(f, missalDir), 'utf8')));
			mass.masses.forEach((_, i) => {
				for (const lang of ['en', 'la'] as const) {
					const plan = buildMassPlan(mass, i, lang);
					expect(plan.parts.length, f).toBeGreaterThan(0);
					for (const step of plan.steps) {
						// A page may hold more only when it is a lone line that cannot be split (one sentence).
						const total = step.lines.reduce((sum: number, l) => sum + cost(l), 0);
						if (step.lines.length > 1) expect(total, `${f} ${lang} ${plan.parts[step.partIndex].label}`).toBeLessThanOrEqual(MASS_PAGE_CHARS + MASS_ROW_CHARS * 2);
					}
				}
			});
		}
	});
});
