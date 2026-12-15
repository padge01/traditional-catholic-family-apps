import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { JESSE_TREE, jesseDayForDate } from '../../content/src/jesse-tree.ts';
import { mysteriesFor } from '../../content/src/liturgy.ts';
import { massName, mainMassIndex } from '../../content/src/mass.ts';
import { PAGE_SIZE } from '../../content/src/full-mass.ts';
import { HOURS } from '../../content/src/office.ts';
import { prayerReading, prayersForSeason, isEastertide, PRAYER_LANGUAGES } from '../../content/src/prayers.ts';
import { collectOf, gospelOf } from '../../content/src/readings.ts';
import {
	ROSARY_SETS, buildScript, rosaryPrayer, irishAfterPages, meditationFor, paintingForPart,
	LAMB_OF_GOD, LITANY_OPENING, litanyClose
} from '../../content/src/rosary/index.ts';
import { buildRosaryPlan } from '../../tv/src/rosary-steps.ts';
import { paginateLitany } from '../../tv/src/pagination.ts';
import { PUBLIC_ROSARY_VOICES } from '../../content/src/rosary-voices.ts';
import sungCues from '../../content/src/sung-rosary.json' with { type: 'json' };
import gregorianCues from '../../content/src/gregorian-rosary.json' with { type: 'json' };

/** Each public Rosary voice's timings, as exported beside the recordings and as kept in the repository. */
const CUES = { 'verbum-gloriae': ['sung-rosary.json', sungCues], gregorian: ['gregorian-rosary.json', gregorianCues] };

const languages = (read) => Object.fromEntries(PRAYER_LANGUAGES.map(({ value }) => [value, read(value)]));
const textOf = (lines) => lines.map(line => typeof line === 'string' ? line : line === 0 ? '' : line.slice(1).join(' '))
	.join('\n').replaceAll('{{', '').replaceAll('}}', '');
const marked = (rows) => rows.map(({ role, text, gap }) => `${gap ? '\n' : ''}${role === 'all' ? '' : `${role}. `}${text}`).join('\n');

function prayerText(lines) {
	const paragraphs = [];
	for (const { role, text } of lines) {
		if (paragraphs.at(-1)?.role === role) paragraphs.at(-1).text += ` ${text}`;
		else paragraphs.push({ role, text });
	}
	return marked(paragraphs);
}

function blocksText(blocks, lang) {
	return blocks.map(block => {
		if (block.kind === 'lines') return marked(block.lines.map(line => ({ ...line, text: line.text[lang] })));
		const lead = block.lead?.[lang];
		const text = block.text[lang];
		return lead && !text.startsWith(lead) ? `${lead} ${text}` : text;
	}).join('\n\n');
}

function afterText({ prayer, pageIndex }, lang) {
	if (lang === 'ga') {
		const irish = irishAfterPages(prayer.id)?.[pageIndex];
		return irish ? marked(irish) : undefined;
	}
	const litany = prayer.litany;
	if (!litany) return blocksText(prayer.pages[pageIndex], lang);
	const page = paginateLitany(litany)[pageIndex];
	if (page.kind === 'closing') {
		return [...LAMB_OF_GOD.resps.map(resp => `${LAMB_OF_GOD.call[lang]} ${resp[lang]}`),
			blocksText(litanyClose(litany), lang)].join('\n');
	}
	const rows = page.includeOpening ? [...LITANY_OPENING, ...page.items] : page.items;
	return rows.map(({ call, resp }) => [call[lang], resp?.[lang]].filter(Boolean).join(' ')).join('\n');
}

const stepPrayers = {
	'opening-creed': ['sign', 'creed'], 'opening-our-father': ['ourFather'], 'opening-hail-mary': ['hailMary'],
	'opening-glory-be': ['gloryBe'], 'decade-our-father': ['ourFather'], 'decade-hail-mary': ['hailMary'],
	'decade-glory-fatima': ['gloryBe', 'fatima']
};

/** Every Rosary entry carries one start time per public voice, in the order of the channel's voices. */
function rosary(set, cues) {
	const { parts, steps } = buildRosaryPlan(1, false);
	const script = buildScript(set);
	return steps.filter(step => step.cueId).map(step => {
		const part = parts[step.partIndex];
		const mystery = set.mysteries[paintingForPart(part).mysteryIndex];
		const intro = step.kind === 'decade-our-father';
		const announcement = intro ? script.find(row => row.id === step.cueId).lines[0] : undefined;
		const prayers = step.kind === 'salve-page' ? [step.pageIndex ? 'closing' : 'salveRegina'] : stepPrayers[step.kind];
		const at = cues.length ? cues.map(voice => voice.steps[step.cueId]?.[0]) : undefined;
		if (at?.some(time => !Number.isFinite(time))) throw new Error(`Missing cue for ${step.cueId}`);
		return {
			title: step.label, jump: part.label, group: part.id, at, intro, mystery: step.mysteryIndex,
			art: `rosary/${mystery.art}`, credit: mystery.artCredit, caption: mystery.title,
			family: intro ? [mystery.toddlerLine, mystery.lookFor, `Fruit: ${mystery.fruit}`, mystery.verse].join('\n\n') : undefined,
			...languages(lang => {
				const groups = prayers.map(id => rosaryPrayer(id, lang));
				const mixed = lang === 'ga' && ((intro && !announcement?.ga) || groups.flat().some(row => row.language !== lang));
				return [mixed && 'Irish incomplete. English included.', announcement?.[lang] ?? announcement?.en, ...groups.map(prayerText)].filter(Boolean).join('\n\n');
			})
		};
	});
}

export function library(pub, dir, connected) {
	const read = file => JSON.parse(readFileSync(join(pub, file), 'utf8'));
	const save = (name, value) => writeFileSync(join(dir, 'content', `${name}.json`), JSON.stringify(value));
	const art = new Set();
	const saveBook = (name, entries) => {
		for (const entry of entries) if (entry.art) art.add(entry.art);
		save(name, entries);
	};
	const voices = connected ? PUBLIC_ROSARY_VOICES.map(voice => {
		const [file, canonical] = CUES[voice.id];
		const cues = read(file);
		if (JSON.stringify(cues) !== JSON.stringify(canonical)) throw new Error('Unexpected Rosary cues');
		return { voice, cues };
	}) : [];
	const sets = Object.values(ROSARY_SETS).map(set => {
		saveBook(set.id, rosary(set, voices.map(({ cues }) => cues[set.id])));
		return { id: set.id, name: set.name };
	});
	saveBook('jesse', JESSE_TREE.map(day => ({
		title: `${day.day}. ${day.title}`, art: `jesse-tree/${day.art}`, credit: day.artCredit, caption: day.symbol,
		en: [day.scripture, day.verse, 'Story', day.story, 'Look closely', day.lookFor].join('\n\n')
	})));
	if (connected) {
		const credits = readFileSync(join(pub, 'recordings.md'), 'utf8').split(/^## /m).slice(1).map(section => {
			const [title, ...body] = section.trim().split('\n');
			const en = body.join('\n').split('To reproduce,')[0].trim().replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)');
			return { title, en };
		});
		save('credits', credits);
		const { files } = read('manifest.json');
		const hashes = Object.fromEntries(Object.entries(files).filter(([path]) => /^content\/(missal|office|full-mass)\//.test(path))
			.map(([path, file]) => [path, file.sha256]));
		if (new Set(Object.keys(hashes).map(path => path.toLowerCase())).size !== Object.keys(hashes).length) throw new Error('Ambiguous book paths');
		save('hashes', hashes);
		const index = read('content/full-mass/index.json');
		save('orders', { ...index, pageSize: PAGE_SIZE });
	}
	const prayers = new Set();
	const endings = new Set();
	const meditations = [];
	const readings = new Map();
	const texts = new Map();
	function store(entry) {
		const text = JSON.stringify(entry);
		if (!texts.has(text)) texts.set(text, texts.size);
		return texts.get(text);
	}
	function prepare(day) {
		const { date, season, mass } = day;
		const month = Number(date.slice(5, 7));
		const easter = isEastertide(season);
		const prayerBook = easter ? 'easter' : 'ordinary';
		if (!prayers.has(prayerBook)) {
			prayers.add(prayerBook);
			saveBook(prayerBook, prayersForSeason(season).map(prayer => ({
				title: prayer.title, art: prayer.art, caption: prayer.when, credit: prayer.artCredit,
				bells: connected && !!prayer.sound, family: [prayer.seasonNote, prayer.note, connected && prayer.sound?.credit].filter(Boolean).join('\n\n'),
				...languages(lang => {
					const reading = prayerReading(prayer, lang);
					return reading.language === lang ? reading.text : undefined;
				})
			})));
		}
		const ending = `after-${month}-${prayerBook}`;
		if (!endings.has(ending)) {
			endings.add(ending);
			const { steps } = buildRosaryPlan(month, easter);
			save(ending, steps.filter(step => step.kind === 'after-page').map(step => ({
				title: step.label, jump: step.prayer.title, caption: step.prayer.title, group: step.partId,
				...languages(lang => afterText(step, lang))
			})));
		}
		if (mass && !readings.has(mass)) {
			const source = read(`content/missal/${mass}.json`);
			const gospel = gospelOf(source);
			const collect = collectOf(source);
			readings.set(mass, {
				forms: source.masses.map(form => massName(form.name)), form: mainMassIndex(source),
				gospel: gospel && store({ title: gospel.reference, en: [gospel.announce, textOf(gospel.lines)].filter(Boolean).join('\n\n') }),
				collect: collect && store({ title: 'Collect', en: textOf(collect) })
			});
		}
		const points = sets.map(({ id }) => ROSARY_SETS[id].mysteries.map((_, index) => {
			const point = meditationFor(id, index, date);
			if (!meditations.includes(point)) meditations.push(point);
			return meditations.indexOf(point);
		}));
		return { ...readings.get(mass), prayerBook, ending, points, rosary: mysteriesFor(date, season).id, jesse: jesseDayForDate(date) };
	}
	function finish() {
		save('readings', [...texts.keys()].map(text => JSON.parse(text)));
		const rosaryVoices = voices.map(({ voice }) => ({ label: voice.label, detail: voice.detail, files: voice.files }));
		return { hours: HOURS, sets, voices: rosaryVoices, meditations, languages: PRAYER_LANGUAGES };
	}
	return { prepare, finish, art };
}
