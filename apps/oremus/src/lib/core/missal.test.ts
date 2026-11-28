import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { massApiUrl, massRows, missalItemPath, missalYearPath, parseItem, parseMass, validMass, type MissalDayRef } from './missal.js';
import { lineText, validLine } from './office.js';

// As the SSPX Ordo API sends them (St. Sylvester, 26 November; Christmas; Pentecost).
const ORATIO =
	"<h4 style=\"text-align: center\">Collect</h4><p class='oratio' data-text=\"6751\" data-lang=\"en\">Most merciful God, Who&nbsp;called the holy Abbot Sylvester. Through our Lord.</p>" +
	"<p class='commemoratio'><span class='lit-rubrica'>Commemoration of St. Peter of Alexandria <span class=\"lit-titulus\">Martyr</span> <i>(omitted at a sung Mass)</i></span></p>" +
	"<p class='oratio' data-text=\"4693\" data-lang=\"en\">Mercifully consider our weakness. Through our Lord.</p>";
const EPISTOLA =
	"<div class='lectio' data-text=\"291\" data-lang=\"en\"><h4><span class='ref'>Lesson from the Book of Wisdom</span> Ecclus 45, 1-6</h4><p>Beloved of God and men, whose memory is held in benediction.</p></div>";
const GRADUALE =
	"<p class='pars' data-text=\"5279\" data-lang=\"en\"><span class='lit-rubrica'>Gradual. <i>Ps 20, 4-5</i></span> O Lord, You welcomed him. <span class=\"lit-rubrica\">℣.</span> He asked life of You.</p>";
const ALLELUIA =
	"<p class='pars' data-text=\"5280\" data-lang=\"en\">Alleluia Alleluia. <span class=\"lit-rubrica\">℣.</span> <span class='lit-rubrica'><i>Ps 91, 13</i></span> The just man shall flourish. Alleluia.</p>";
const INTROIT =
	"<h4>Introit <span class='ref'>Ps 2, 7</span></h4><p class='introit' data-text=\"1079\" data-lang=\"en\">The Lord said to Me, You are My Son. <span class=\"lit-rubrica\">Ibid., 1.</span> Why do the nations rage? <span class=\"lit-rubrica\">G</span>lory be to the Father. <span class=\"lit-rubrica\">T</span>he Lord …</p>";
const SEQUENTIA =
	"<h4 style=\"text-align: center;\">Sequentia</h4><div class='sequentia' data-text=\"889\" data-lang=\"la\"><p>Veni, Sancte Spíritus,<br>et emítte cǽlitus<br>lucis tuæ rádium.</p><p>Veni, pater páuperum,<br>veni, dator múnerum,<br>veni, lumen córdium.</p></div>";

describe('The Mass from the Ordo API: plain lines only', () => {
	it('reads a prayer with its commemoration', () => {
		const item = parseItem(ORATIO);
		expect(item.label).toBe('Collect');
		expect(item.lines).toEqual([
			'Most merciful God, Who called the holy Abbot Sylvester. Through our Lord.',
			['r', 'Commemoration of St. Peter of Alexandria Martyr (omitted at a sung Mass)'],
			'Mercifully consider our weakness. Through our Lord.'
		]);
	});

	it('reads a lesson: its opening words as a rubric, its reference as the citation', () => {
		const item = parseItem(EPISTOLA);
		expect(item.cite).toBe('Ecclus 45, 1-6');
		expect(item.lines).toEqual([['r', 'Lesson from the Book of Wisdom'], 'Beloved of God and men, whose memory is held in benediction.']);
	});

	it('takes a chant’s name and reference from its red opening, and keeps ℣. in place', () => {
		const gradual = parseItem(GRADUALE);
		expect(gradual.label).toBe('Gradual');
		expect(gradual.cite).toBe('Ps 20, 4-5');
		expect(gradual.lines).toEqual(['O Lord, You welcomed him. {{℣.}} He asked life of You.']);
		expect(parseItem(ALLELUIA).lines).toEqual(['Alleluia Alleluia. {{℣.}} {{Ps 91, 13}} The just man shall flourish. Alleluia.']);
	});

	it('joins a red initial to its word', () => {
		const introit = parseItem(INTROIT);
		expect(introit.label).toBe('Introit');
		expect(introit.cite).toBe('Ps 2, 7');
		expect(introit.lines).toEqual(['The Lord said to Me, You are My Son. {{Ibid., 1.}} Why do the nations rage? Glory be to the Father. The Lord …']);
	});

	it('sets a sequence in stanzas', () => {
		expect(parseItem(SEQUENTIA).lines).toEqual([
			'Veni, Sancte Spíritus,',
			'et emítte cǽlitus',
			'lucis tuæ rádium.',
			0,
			'Veni, pater páuperum,',
			'veni, dator múnerum,',
			'veni, lumen córdium.'
		]);
	});

	it('never lets markup through, whatever the API sends', () => {
		const item = parseItem(
			'<p onclick="x()">Hi <script>alert(1)</script><img src=x onerror=alert(1)> there &lt;b&gt;bold&lt;/b&gt; {{x}} <span class="lit-rubrica">&lt;i&gt;</span> a < b</p><iframe src="//evil"></iframe>'
		);
		expect(item.lines.length).toBeGreaterThan(0);
		for (const line of item.lines) {
			expect(validLine(line)).toBe(true);
			expect(JSON.stringify(line)).not.toMatch(/[<>]|script|onerror|iframe/);
		}
		expect(parseItem(undefined).lines).toEqual([]);
		expect(parseItem({ html: '<p>x</p>' }).lines).toEqual([]);
	});

	const api = (lang: string) => ({
		day: { celebration: { name: 'St. Sylvester <span class="lit-titulus">Abbot</span>' } },
		texts: {
			'2missa': { sortOrder: 2, html: 'At the second Mass', items: { '2oratio': ORATIO } },
			missa: {
				sortOrder: 1,
				html: lang === 'la' ? 'Missa' : 'Mass',
				items: {
					statio: "<p class='statio'>Station at St. Mary Major</p>",
					...(lang === 'la' ? { introit: INTROIT } : {}),
					oratio: ORATIO,
					epistola: EPISTOLA,
					graduale: GRADUALE,
					'bad key!': '<p>ignored</p>',
					empty: ''
				}
			}
		}
	});

	it('builds the day: Masses in order, parts named in the reader’s language', () => {
		const day = parseMass(api('en'), '2026-11-26', 'en')!;
		expect(day.title).toBe('St. Sylvester Abbot');
		expect(day.masses.map((m) => m.name)).toEqual(['Mass', 'At the second Mass']);
		expect(day.masses[0].parts.map((p) => [p.key, p.title, p.cite])).toEqual([
			['statio', '', undefined],
			['oratio', 'Collect', undefined],
			['epistola', 'Epistle', 'Ecclus 45, 1-6'],
			['graduale', 'Gradual', 'Ps 20, 4-5']
		]);
		expect(day.masses[0].parts[0].lines).toEqual([['r', 'Station at St. Mary Major']]);
		expect(day.masses[1].parts[0].title).toBe('Collect');
		expect(validMass(day, '2026-11-26', 'en')).toBe(true);
		expect(validMass(day, '2026-11-27', 'en')).toBe(false);
		expect(validMass({ ...day, v: 0 }, '2026-11-26', 'en')).toBe(false);

		const latin = parseMass(api('la'), '2026-11-26', 'la')!;
		expect(latin.masses[0].parts.map((p) => p.title)).toEqual(['', 'Introitus', 'Oratio', 'Epistola', 'Graduale']);
		const french = parseMass(api('fr'), '2026-11-26', 'fr')!;
		expect(french.masses[0].parts.map((p) => p.title)).toEqual(['', 'Collect', 'Épître', 'Gradual']);

		expect(parseMass({ texts: {} }, '2026-11-26', 'en')).toBeNull();
		expect(parseMass(null, '2026-11-26', 'en')).toBeNull();
		expect(parseMass('<html>', '2026-11-26', 'en')).toBeNull();
	});

	it('sets Latin beside the vernacular, part by part, leaving a gap where one lacks a part', () => {
		const latin = parseMass(api('la'), '2026-11-26', 'la')!.masses[0];
		const english = parseMass(api('en'), '2026-11-26', 'en')!.masses[0];
		const rows = massRows(latin, english);
		expect(rows.map(([la, en]) => [la[0] && lineText(la[0]), en[0] && lineText(en[0])])).toEqual([
			['Station at St. Mary Major', 'Station at St. Mary Major'],
			['Introitus', undefined],
			['Oratio', 'Collect'],
			['Epistola', 'Epistle'],
			['Graduale', 'Gradual']
		]);
		// The heading carries the reference.
		expect(rows[3][1][0]).toEqual(['h', 'Epistle', 'Ecclus 45, 1-6']);
		// One language alone still reads.
		expect(massRows(undefined, english).every(([la, en]) => la.length === 0 && en.length > 0)).toBe(true);
		expect(massRows(undefined, undefined)).toEqual([]);
	});

	it('asks the Ordo API for the US calendar', () => {
		expect(massApiUrl('2026-11-06', 'es')).toBe('https://ordo.fsspx.org/api/v1/calendar/2026/11/6/texts?lang=es&source=civitates-foederatae');
	});

	it('maps bundled missal files with lowercase two-char subdirectories', () => {
		expect(missalYearPath('2026-11-27')).toBe('/missal/2026.json');
		expect(missalItemPath('AbCdEf1234')).toBe('/missal/m/ab/AbCdEf1234.json');
		expect(missalItemPath('../escape')).toBeNull();
	});

	it('every bundled year resolves exact-case Latin and English Mass files', () => {
		const root = join(dirname(fileURLToPath(import.meta.url)), '../../../static/missal');
		if (!existsSync(join(root, 'index.json'))) return;
		const index = JSON.parse(readFileSync(join(root, 'index.json'), 'utf8')) as { years: number[] };
		const subdirs = new Set(readdirSync(join(root, 'm')));
		for (const y of index.years) {
			const table = JSON.parse(readFileSync(join(root, `${y}.json`), 'utf8')) as Record<string, MissalDayRef>;
			expect(Object.keys(table).length).toBeGreaterThanOrEqual(365);
			for (const ref of Object.values(table)) {
				for (const id of [ref.la, ref.en]) {
					if (!id) continue;
					const rel = missalItemPath(id)!;
					const dir = id.slice(0, 2).toLowerCase();
					expect(subdirs.has(dir)).toBe(true);
					expect(existsSync(join(root, rel.replace(/^\/missal\//, '')))).toBe(true);
				}
			}
		}
	});
});
