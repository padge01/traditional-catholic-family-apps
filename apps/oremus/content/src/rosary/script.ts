/**
 * The Rosary as a script: every bead in order, each prayer split into the lines a family says it in
 * (leader, then response). The prayer room shows one step at a time and lights the line being said;
 * a recording's cues (rosaryCues.ts) point at these steps and lines by id and index.
 *
 * English and Latin have the same lines in the same order, so one set of cues serves both. The Irish of each line is found
 * by its English in ../irish-texts.ts.
 */
import { irishLine, type IrishKey } from '../irish-prayers.ts';
import type { RosarySet } from './mysteries.ts';

export type Lang = 'en' | 'la';
/** Who says a line: the leader (V), everyone answering (R), all together, or a title that is announced. */
export type Role = 'V' | 'R' | 'all' | 'title';
export interface ScriptLine {
	role: Role;
	en: string;
	la: string;
	ga: string;
}

type L = [role: Role, en: string, la: string];
const lines = (key: IrishKey, rows: L[]): ScriptLine[] => rows.map(([role, en, la]) => ({ role, en, la, ga: irishLine(key, en) }));

export const PRAYER_LINES = {
	sign: lines('sign-of-the-cross-rosary', [['all', 'In the name of the Father, and of the Son, and of the Holy Ghost. Amen.', 'In nómine Patris, et Fílii, et Spíritus Sancti. Amen.']]),
	creed: lines('apostles-creed-rosary', [
		['V', 'I believe in God, the Father Almighty, Creator of heaven and earth,', 'Credo in Deum Patrem omnipoténtem, Creatórem cæli et terræ.'],
		['V', 'and in Jesus Christ, His only Son, our Lord,', 'Et in Jesum Christum, Fílium ejus únicum, Dóminum nostrum,'],
		['V', 'who was conceived by the Holy Ghost, born of the Virgin Mary,', 'qui concéptus est de Spíritu Sancto, natus ex María Vírgine,'],
		['V', 'suffered under Pontius Pilate, was crucified, died and was buried.', 'passus sub Póntio Piláto, crucifíxus, mórtuus, et sepúltus,'],
		['V', 'He descended into hell; the third day He rose again from the dead;', 'descéndit ad ínferos, tértia die resurréxit a mórtuis,'],
		['V', 'He ascended into heaven, and sitteth at the right hand of God the Father Almighty;', 'ascéndit ad cælos, sedet ad déxteram Dei Patris omnipoténtis,'],
		['V', 'from thence He shall come to judge the living and the dead.', 'inde ventúrus est judicáre vivos et mórtuos.'],
		['R', 'I believe in the Holy Ghost, the holy Catholic Church,', 'Credo in Spíritum Sanctum, sanctam Ecclésiam cathólicam,'],
		['R', 'the communion of saints, the forgiveness of sins,', 'sanctórum communiónem, remissiónem peccatórum,'],
		['R', 'the resurrection of the body, and life everlasting. Amen.', 'carnis resurrectiónem, vitam ætérnam. Amen.']
	]),
	ourFather: lines('our-father-rosary', [
		['V', 'Our Father, who art in heaven, hallowed be Thy name;', 'Pater noster, qui es in cælis, sanctificétur nomen tuum.'],
		['V', 'Thy kingdom come; Thy will be done on earth as it is in heaven.', 'Advéniat regnum tuum. Fiat volúntas tua, sicut in cælo et in terra.'],
		['R', 'Give us this day our daily bread;', 'Panem nostrum quotidiánum da nobis hódie,'],
		['R', 'and forgive us our trespasses as we forgive those who trespass against us;', 'et dimítte nobis débita nostra sicut et nos dimíttimus debitóribus nostris.'],
		['R', 'and lead us not into temptation, but deliver us from evil. Amen.', 'Et ne nos indúcas in tentatiónem, sed líbera nos a malo. Amen.']
	]),
	hailMary: lines('hail-mary-rosary', [
		['V', 'Hail Mary, full of grace, the Lord is with thee;', 'Ave María, grátia plena, Dóminus tecum.'],
		['V', 'blessed art thou among women, and blessed is the fruit of thy womb, Jesus.', 'Benedícta tu in muliéribus, et benedíctus fructus ventris tui, Jesus.'],
		['R', 'Holy Mary, Mother of God,', 'Sancta María, Mater Dei,'],
		['R', 'pray for us sinners, now and at the hour of our death. Amen.', 'ora pro nobis peccatóribus, nunc, et in hora mortis nostræ. Amen.']
	]),
	gloryBe: lines('glory-be-rosary', [
		['V', 'Glory be to the Father, and to the Son, and to the Holy Ghost.', 'Glória Patri, et Fílio, et Spirítui Sancto.'],
		['R', 'As it was in the beginning, is now, and ever shall be, world without end. Amen.', 'Sicut erat in princípio, et nunc, et semper, et in sæcula sæculórum. Amen.']
	]),
	fatima: lines('fatima-prayer-rosary', [
		['all', 'O my Jesus, forgive us our sins, save us from the fires of hell,', 'O mi Jesu, dimítte nobis débita nostra, líbera nos ab igne inférni,'],
		['all', 'lead all souls to Heaven, especially those most in need of Thy mercy.', 'conduc in cælum omnes ánimas, præsértim illas quæ máxime índigent misericórdia tua.']
	]),
	salveRegina: lines('hail-holy-queen-rosary', [
		['all', 'Hail, holy Queen, Mother of mercy,', 'Salve, Regína, Mater misericórdiæ,'],
		['all', 'our life, our sweetness, and our hope.', 'vita, dulcédo, et spes nostra, salve.'],
		['all', 'To thee do we cry, poor banished children of Eve.', 'Ad te clamámus, éxsules fílii Hevæ.'],
		['all', 'To thee do we send up our sighs, mourning and weeping in this valley of tears.', 'Ad te suspirámus, geméntes et flentes in hac lacrimárum valle.'],
		['all', 'Turn then, most gracious advocate, thine eyes of mercy toward us,', 'Eia, ergo, advocáta nostra, illos tuos misericórdes óculos ad nos convérte.'],
		['all', 'and after this our exile, show unto us the blessed fruit of thy womb, Jesus.', 'Et Jesum, benedíctum fructum ventris tui, nobis post hoc exsílium osténde.'],
		['all', 'O clement, O loving, O sweet Virgin Mary.', 'O clemens, O pia, O dulcis Virgo María.']
	]),
	closing: lines('closing-prayer-rosary', [
		['V', 'Pray for us, O holy Mother of God.', 'Ora pro nobis, sancta Dei Génitrix.'],
		['R', 'That we may be made worthy of the promises of Christ.', 'Ut digni efficiámur promissiónibus Christi.'],
		[
			'all',
			'Let us pray. O God, whose only begotten Son, by His life, death, and resurrection, has purchased for us the rewards of eternal life,',
			'Orémus. Deus, cujus Unigénitus per vitam, mortem et resurrectiónem suam nobis salútis ætérnæ præmia comparávit:'
		],
		[
			'all',
			'grant, we beseech Thee, that meditating upon these mysteries of the Most Holy Rosary of the Blessed Virgin Mary,',
			'concéde, quæsumus: ut hæc mystéria sacratíssimo beátæ Maríæ Vírginis Rosário recoléntes,'
		],
		[
			'all',
			'we may imitate what they contain and obtain what they promise, through the same Christ our Lord. Amen.',
			'et imitémur quod cóntinent, et quod promíttunt assequámur. Per eúndem Christum Dóminum nostrum. Amen.'
		]
	])
} satisfies Record<string, ScriptLine[]>;

export type PrayerId = keyof typeof PRAYER_LINES;

/** A whole prayer as running text (for anything that wants it unbroken). */
export function prayerText(id: PrayerId, lang: Lang): string {
	return PRAYER_LINES[id].map((l) => l[lang]).join(' ');
}

const ORDINAL = {
	en: ['First', 'Second', 'Third', 'Fourth', 'Fifth'],
	la: ['Primum', 'Secúndum', 'Tértium', 'Quartum', 'Quintum']
};
const SET_ADJECTIVE: Record<RosarySet['id'], { en: string; la: string }> = {
	joyful: { en: 'Joyful', la: 'Gaudiósum' },
	sorrowful: { en: 'Sorrowful', la: 'Dolorósum' },
	glorious: { en: 'Glorious', la: 'Gloriósum' }
};
/** The mysteries' Latin names, in order. */
const LATIN_TITLES: Record<RosarySet['id'], string[]> = {
	joyful: ['Annuntiátio', 'Visitátio', 'Natívitas', 'Præsentátio', 'Invéntio in Templo'],
	sorrowful: ['Agonía in Horto', 'Flagellátio', 'Coronátio Spinis', 'Bajulátio Crucis', 'Crucifíxio'],
	glorious: ['Resurréctio', 'Ascénsio', 'Descénsus Spíritus Sancti', 'Assúmptio', 'Coronátio in Cælo']
};

export type Stage = 'opening' | 'mystery' | 'closing';

export interface ScriptStep {
	/** Stable across sets: o:sign, o:creed, o:of, o:hm1..3, o:gb, m1:of, m1:hm1..10, m1:gb … m5:gb, c:salve, c:prayer. */
	id: string;
	stage: Stage;
	/** 0–4 within the mysteries; -1 in the opening and closing prayers. */
	mystery: number;
	/** The step's place within its stage (in a decade: 0 Our Father, 1–10 Hail Marys, 11 Glory Be). */
	bead: number;
	/** What the bead strip shows: a number for a Hail Mary, letters otherwise. */
	short: string;
	/** The prayer's name, as a heading and for screen readers. */
	name: string;
	/** A large bead (Our Father, Glory Be, and the prayers outside the decades). */
	big: boolean;
	lines: ScriptLine[];
}

const HM_INTENTIONS = ['Faith', 'Hope', 'Charity'];

/** Every step of the five decades of one set of mysteries, in the order they are prayed. */
export function buildScript(set: RosarySet): ScriptStep[] {
	const steps: ScriptStep[] = [];
	const add = (s: Omit<ScriptStep, 'bead'>) => {
		const last = steps[steps.length - 1];
		const bead = last && last.stage === s.stage && last.mystery === s.mystery ? last.bead + 1 : 0;
		steps.push({ ...s, bead });
	};
	const P = PRAYER_LINES;

	add({ id: 'o:sign', stage: 'opening', mystery: -1, short: '✠', name: 'Sign of the Cross', big: true, lines: P.sign });
	add({ id: 'o:creed', stage: 'opening', mystery: -1, short: 'Creed', name: 'Apostles’ Creed', big: true, lines: P.creed });
	add({ id: 'o:of', stage: 'opening', mystery: -1, short: 'OF', name: 'Our Father', big: true, lines: P.ourFather });
	HM_INTENTIONS.forEach((virtue, i) =>
		add({ id: `o:hm${i + 1}`, stage: 'opening', mystery: -1, short: String(i + 1), name: `Hail Mary · for ${virtue}`, big: false, lines: P.hailMary })
	);
	add({ id: 'o:gb', stage: 'opening', mystery: -1, short: 'GB', name: 'Glory Be', big: true, lines: P.gloryBe });

	set.mysteries.forEach((m, mi) => {
		const adj = SET_ADJECTIVE[set.id];
		const en = `The ${ORDINAL.en[mi]} ${adj.en} Mystery: ${m.title}`;
		const announce: ScriptLine = {
			role: 'title',
			en,
			la: `${ORDINAL.la[mi]} Mystérium ${adj.la}: ${LATIN_TITLES[set.id][mi]}`,
			ga: irishLine('the-mysteries-set-names-and-announcements', en)
		};
		add({ id: `m${mi + 1}:of`, stage: 'mystery', mystery: mi, short: 'OF', name: 'Our Father', big: true, lines: [announce, ...P.ourFather] });
		for (let b = 1; b <= 10; b++) {
			add({ id: `m${mi + 1}:hm${b}`, stage: 'mystery', mystery: mi, short: String(b), name: `Hail Mary · ${b} of 10`, big: false, lines: P.hailMary });
		}
		add({ id: `m${mi + 1}:gb`, stage: 'mystery', mystery: mi, short: 'GB', name: 'Glory Be & Fatima Prayer', big: true, lines: [...P.gloryBe, ...P.fatima] });
	});

	add({ id: 'c:salve', stage: 'closing', mystery: -1, short: 'Salve', name: 'Hail, Holy Queen', big: true, lines: P.salveRegina });
	add({ id: 'c:prayer', stage: 'closing', mystery: -1, short: 'Prayer', name: 'Closing Prayer', big: true, lines: P.closing });
	return steps;
}

/** A chapter of the Rosary: the opening prayers, one of the five mysteries, or the closing prayers. */
export interface Chapter {
	stage: Stage;
	mystery: number;
	/** Indexes into the script, in order. */
	steps: number[];
}

export function chapters(script: ScriptStep[]): Chapter[] {
	const out: Chapter[] = [];
	script.forEach((s, i) => {
		const last = out[out.length - 1];
		if (last && last.stage === s.stage && last.mystery === s.mystery) last.steps.push(i);
		else out.push({ stage: s.stage, mystery: s.mystery, steps: [i] });
	});
	return out;
}

/** What is prayed: all five decades, or one decade followed by the closing prayers. */
export type Plan = { kind: 'full' } | { kind: 'decade'; mystery: number };

/** The script steps a plan covers, in order. */
export function planSteps(script: ScriptStep[], plan: Plan): number[] {
	const all = script.map((_, i) => i);
	if (plan.kind === 'full') return all;
	return all.filter((i) => (script[i].stage === 'mystery' && script[i].mystery === plan.mystery) || script[i].stage === 'closing');
}

/** The step after (dir 1) or before (dir -1) `step` within a plan; null at either end. */
export function stepFrom(steps: number[], step: number, dir: 1 | -1): number | null {
	const at = steps.indexOf(step);
	if (at < 0) return dir === 1 ? (steps.find((s) => s > step) ?? null) : (steps.findLast((s) => s < step) ?? null);
	return steps[at + dir] ?? null;
}

/** The first step of a chapter (a mystery's Our Father, the Sign of the Cross, the Salve Regina). */
export function chapterStart(script: ScriptStep[], stage: Stage, mystery = -1): number {
	return script.findIndex((s) => s.stage === stage && (stage !== 'mystery' || s.mystery === mystery));
}
