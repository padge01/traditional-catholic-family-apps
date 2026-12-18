import { View } from 'react-native';
import {
	LAMB_OF_GOD,
	LET_US_PRAY,
	LITANY_OPENING,
	rosaryPrayer,
	type RosaryPrayerLine,
	type RosaryLanguage,
	ROSARY_SETS,
	buildScript,
	childLineFor,
	meditationFor,
	type Bi,
	type Block,
	type Litany,
	type RosarySetId
} from '@oremus/content/rosary';
import { inLanguage } from '../lib/language';
import { cn } from '../lib/utils';
import { LITANY_TYPE, closingType, litanyColumns, paginateLitany } from '../pagination';
import type { RosaryStep } from '../rosary-steps';
import { DropCapText } from './DropCapText';
import { Separator } from './ui/separator';
import { Text } from './ui/text';

type Lang = keyof Bi;
const ORDINALS = ['First', 'Second', 'Third', 'Fourth', 'Fifth'] as const;
const MARK = { V: '℣.', R: '℟.', all: '' } as const;

function PrayerParagraphs({
	lines,
	dropCap = false,
	sizeClass = 'text-[22px] leading-[32px]'
}: {
	lines: RosaryPrayerLine[];
	dropCap?: boolean;
	sizeClass?: string;
}) {
	const paras: { role: 'V' | 'R' | 'all'; text: string }[] = [];
	for (const { role, text } of lines) {
		const last = paras.at(-1);
		if (last && last.role === role) last.text += ` ${text}`;
		else paras.push({ role, text });
	}

	return (
		<View className="gap-2.5" {...inLanguage(lines[0]?.language ?? 'en')}>
			{paras.map((p, i) => {
				if (dropCap && i === 0) {
					if (p.role === 'all') return <DropCapText key={i} text={p.text} className={sizeClass} size={48} />;
					return (
						<View key={i} className="flex-row gap-1">
							<Text className={cn('text-rubric', sizeClass)}>{MARK[p.role]}</Text>
							<View className="flex-1"><DropCapText text={p.text} className={sizeClass} size={48} /></View>
						</View>
					);
				}
				return (
					<Text key={i} className={cn('text-foreground', sizeClass)}>
						{p.role !== 'all' && <Text className="text-rubric">{MARK[p.role]} </Text>}
						{p.text}
					</Text>
				);
			})}
		</View>
	);
}

function AfterPageView({ blocks, lang, text: size }: { blocks: Block[]; lang: Lang; text: string }) {
	return (
		<View className="gap-3" {...inLanguage(lang)}>
			{blocks.map((block, idx) => {
				if (block.kind === 'lines') {
					return (
						<View key={idx} className="gap-2">
							{block.lines.map((l, j) => (
								<Text key={j} className={cn(size, 'text-foreground', l.gap && j > 0 && 'mt-1.5')}>
									{l.role !== 'all' && <Text className="text-rubric">{MARK[l.role]} </Text>}
									{l.text[lang]}
								</Text>
							))}
						</View>
					);
				}
				const lead = block.lead?.[lang];
				const text = block.text[lang];
				if (lead && text.startsWith(lead)) {
					return (
						<Text key={idx} className={cn(size, 'text-foreground')}>
							<Text className="text-rubric">{lead}</Text>
							{text.slice(lead.length)}
						</Text>
					);
				}
				return (
					<Text key={idx} className={cn(size, 'text-foreground')}>
						{lead ? <Text className="text-rubric">{lead} </Text> : null}
						{text}
					</Text>
				);
			})}
		</View>
	);
}

function LitanyPageView({ litany, pageIndex, lang, text }: { /** The phone and web size; the TV's fits its page. */ text?: string; litany: Litany; pageIndex: number; lang: Lang }) {
	const pages = paginateLitany(litany);
	const page = pages[Math.min(pageIndex, pages.length - 1)];

	if (page.kind === 'closing') {
		const type = text ?? closingType(litany, lang).text;
		return (
			<View className="gap-3.5" {...inLanguage(lang)}>
				<View className="gap-1.5">
					{LAMB_OF_GOD.resps.map((resp, i) => (
						<Text key={i} className={cn('text-foreground', type)}>
							{LAMB_OF_GOD.call[lang]} <Text className="text-rubric">{resp[lang]}</Text>
						</Text>
					))}
				</View>
				<Separator />
				<View className="gap-1.5">
					<Text className={cn('text-foreground', type)}>
						<Text className="text-rubric">℣. </Text>
						{litany.versicle.v[lang]}
					</Text>
					<Text className={cn('text-foreground', type)}>
						<Text className="text-rubric">℟. </Text>
						{litany.versicle.r[lang]}
					</Text>
				</View>
				<Text className={cn('text-foreground', type)}>
					<Text className="text-rubric">{LET_US_PRAY[lang]} </Text>
					{litany.collect[lang]}
				</Text>
			</View>
		);
	}

	const rows: { call: Bi; resp?: Bi }[] = page.includeOpening ? [...LITANY_OPENING, ...page.items] : page.items;
	const cols = text ? [rows] : litanyColumns(rows, page.columns, lang);

	return (
		<View className="flex-row gap-4" {...inLanguage(lang)}>
			{cols.map((col, ci) => (
				<View key={ci} className="flex-1 gap-1">
					{col.map((r, ri) => (
						<Text
							key={ri}
							className={cn(
								'text-foreground',
								text ?? LITANY_TYPE[page.columns].text
							)}
						>
							{r.call[lang]}
							{r.resp ? <Text className="text-rubric"> {r.resp[lang]}</Text> : null}
						</Text>
					))}
				</View>
			))}
		</View>
	);
}

/** A bead: the open one ringed with a light centre, those said filled, those to come empty, so colour is never the only sign. */
function Bead({ state, big }: { state: 'open' | 'said' | 'to come'; big?: boolean }) {
	return (
		<View className={cn('items-center justify-center rounded-full border-2', big && state === 'open' ? 'h-6 w-6' : 'h-[18px] w-[18px]',
			state === 'open' ? 'border-foreground bg-primary' : state === 'said' ? 'border-rubric bg-rubric' : 'border-rubric bg-transparent opacity-60')}>
			{state === 'open' && <View className="h-2 w-2 rounded-full bg-primary-foreground" />}
		</View>
	);
}

/** The Our Father bead, the ten Hail Marys and the Glory Be's diamond; or the opening's three Hail Marys. */
export function BeadStrand({ step, responsive }: { responsive: boolean; step: RosaryStep }) {
	if (!beadName(step)) return null;
	if (step.kind === 'opening-hail-mary') {
		return (
			<View className="flex-row items-center gap-3">
				{[1, 2, 3].map((n) => <Bead key={n} big state={n === step.bead ? 'open' : n < step.bead ? 'said' : 'to come'} />)}
			</View>
		);
	}
	const isOF = step.kind === 'decade-our-father';
	const isGB = step.kind === 'decade-glory-fatima';
	const bead = step.kind === 'decade-hail-mary' ? step.bead : isGB ? 11 : 0;
	const cord = <View className={cn('h-[1px] bg-gold opacity-55', responsive ? 'w-1.5' : 'w-3.5')} />;
	return (
		<View className="flex-row items-center">
			<View className={cn('h-6 w-6 items-center justify-center rounded-full border-2', isOF ? 'border-foreground bg-gold' : 'border-gold bg-gold opacity-80')}>
				{isOF && <View className="h-2 w-2 rounded-full bg-background" />}
			</View>
			{cord}
			<View className={cn('flex-row items-center', responsive ? 'gap-1' : 'gap-2')}>
				{Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
					<Bead key={n} big={!responsive} state={n === bead ? 'open' : n < bead ? 'said' : 'to come'} />
				))}
			</View>
			{cord}
			<View className={cn('h-5 w-5 rotate-45 items-center justify-center border-2', isGB ? 'border-foreground bg-gold' : 'border-gold bg-transparent opacity-70')}>
				{isGB && <View className="h-1.5 w-1.5 bg-background" />}
			</View>
		</View>
	);
}

/** The TV's strand, between rules with the bead named beside it. The phone and web name it under the title instead. */
function TVStrand({ step }: { step: RosaryStep }) {
	return (
		<View className="flex-row items-center justify-between border-y border-border py-3">
			<BeadStrand step={step} responsive={false} />
			<Text className="shrink text-right text-[19px] text-rubric">{beadName(step)}</Text>
		</View>
	);
}

const VIRTUES = ['Faith', 'Hope', 'Charity'] as const;

/** The open bead, in words; nothing where no bead is told. */
export function beadName(step: RosaryStep): string | undefined {
	if (step.kind === 'opening-hail-mary') return `Hail Mary ${step.bead} of 3 · for ${VIRTUES[step.bead - 1]}`;
	return 'mysteryIndex' in step ? step.label : undefined;
}

/** What a step is called, and the line under it. */
export function rosaryHeading(step: RosaryStep, language: RosaryLanguage, setId: RosarySetId): { title: string; line?: string } {
	switch (step.kind) {
		case 'opening-creed': return { title: 'The opening prayers', line: 'Sign of the Cross & Apostles’ Creed' };
		case 'opening-our-father': return { title: 'Our Father', line: 'Opening prayers · for the intentions of the Sovereign Pontiff' };
		case 'opening-hail-mary': return { title: 'Three Hail Marys', line: 'For an increase of Faith, Hope, and Charity' };
		case 'opening-glory-be': return { title: 'Glory Be', line: 'Concluding the opening prayers' };
		case 'salve-page': return { title: 'Hail Holy Queen', line: step.pageIndex === 0 ? 'Salve Regina (1 of 2)' : 'Versicle & Closing Prayer (2 of 2)' };
		case 'after-page': return { title: step.prayer.litany ? step.prayer.litany.title[language] : step.prayer.title, line: step.note };
		default: {
			const i = step.mysteryIndex;
			if (language === 'en') return { title: ROSARY_SETS[setId].mysteries[i].title };
			return { title: buildScript(ROSARY_SETS[setId]).find((s) => s.id === `m${i + 1}:of`)!.lines[0][language] };
		}
	}
}

/**
 * The words of one step of the Rosary. The TV fits each step to one screen without scrolling, with sizes of its own. With
 * `text`, the phone and web set every prayer in that size, under the heading and beads their page has already given.
 */
export function RosaryReading({ date, step, language, setId, text }: {
	date: string;
	step: RosaryStep;
	language: RosaryLanguage;
	setId: RosarySetId;
	text?: string;
}) {
	const set = ROSARY_SETS[setId];
	const adjective = setId[0].toUpperCase() + setId.slice(1);
	const heading = rosaryHeading(step, language, setId);
	const prayer = (id: Parameters<typeof rosaryPrayer>[0], tvSize: string, dropCap = !!text) =>
		<PrayerParagraphs dropCap={dropCap} lines={rosaryPrayer(id, language)} sizeClass={text ?? tvSize} />;
	const tvHeading = (rest?: string) => !text && (
		<View className={rest ? 'gap-0.5' : 'gap-1'}>
			<Text className="font-heading text-[34px] text-foreground">{heading.title}</Text>
			{heading.line ? <Text className={cn('text-[18px] text-rubric', rest)}>{heading.line}</Text> : null}
		</View>
	);

	if (step.kind === 'opening-creed') return (
		<View className="gap-3">
			{tvHeading()}
			{prayer('sign', 'text-[19px] leading-[27px]')}
			<Separator />
			{prayer('creed', 'text-[18px] leading-[26px]', false)}
		</View>
	);
	if (step.kind === 'opening-our-father') return <View className="gap-4">{tvHeading()}{prayer('ourFather', 'text-[22px] leading-[33px]')}</View>;
	if (step.kind === 'opening-glory-be') return <View className="gap-4">{tvHeading()}{prayer('gloryBe', 'text-[23px] leading-[35px]')}</View>;
	if (step.kind === 'opening-hail-mary') {
		return (
			<View className="gap-4">
				{tvHeading()}
				{!text && <TVStrand step={step} />}
				{prayer('hailMary', 'text-[22px] leading-[33px]')}
			</View>
		);
	}
	if (step.kind === 'salve-page') return (
		<View className="gap-4">
			{tvHeading()}
			{step.pageIndex === 0 ? prayer('salveRegina', 'text-[22px] leading-[32px]', true) : prayer('closing', 'text-[22px] leading-[32px]', false)}
		</View>
	);
	if (step.kind === 'after-page') return (
		<View className="gap-3">
			{tvHeading('text-[17px]')}
			{step.prayer.litany
				? <LitanyPageView text={text} litany={step.prayer.litany} pageIndex={step.pageIndex} lang={language} />
				: <AfterPageView text={text ?? 'text-[21px] leading-[30px]'} blocks={step.prayer.pages[step.pageIndex] ?? []} lang={language} />}
		</View>
	);

	const i = step.mysteryIndex;
	const m = set.mysteries[i];
	const meditation = meditationFor(setId, i, date);
	const note = text ? 'text-lead' : undefined;
	const fruit = (
		<Text className={cn('text-[19px] text-foreground', note)}>
			<Text className="text-rubric">Fruit: </Text>
			{m.fruit}
			<Text className="text-muted-foreground"> · {m.verse}</Text>
		</Text>
	);
	return (
		<View className={text ? 'gap-5' : 'gap-3.5'}>
			{!text && <>
				<View className="gap-1">
					<Text className="font-heading text-[33px] leading-[38px] text-foreground">
						{language === 'en' ? `The ${ORDINALS[i]} ${adjective} Mystery: ${m.title.replace(/^The /, '')}` : heading.title}
					</Text>
					{fruit}
				</View>
				<TVStrand step={step} />
			</>}

			{step.kind === 'decade-our-father' && (
				<View className="gap-3">
					<Text className={cn('text-[17px] leading-[25px] text-foreground', note)}>
						<Text className="text-rubric">Meditation: </Text>
						{meditation.text}
						{meditation.ref && <Text className="text-muted-foreground"> ({meditation.ref})</Text>}
					</Text>
					{prayer('ourFather', 'text-[20px] leading-[28px]')}
				</View>
			)}

			{step.kind === 'decade-hail-mary' && (
				<View className="gap-3.5">
					{prayer('hailMary', 'text-[22px] leading-[33px]')}
					<Separator />
					<Text className={cn('text-[18px] leading-[26px] text-muted-foreground', note)}>
						<Text className="text-rubric">For the children: </Text>
						{childLineFor(setId, i, date)} {m.lookFor}
					</Text>
				</View>
			)}

			{step.kind === 'decade-glory-fatima' && (
				<View className="gap-3">
					<View className="gap-1">
						<Text className={cn('font-heading text-[24px] text-rubric', text && 'text-section')}>Glory Be</Text>
						{prayer('gloryBe', 'text-[21px] leading-[30px]')}
					</View>
					<Separator />
					<View className="gap-1">
						<Text className={cn('font-heading text-[24px] text-rubric', text && 'text-section')}>O my Jesus (Fatima Prayer)</Text>
						{prayer('fatima', 'text-[21px] leading-[30px]')}
					</View>
				</View>
			)}
			{text && fruit}
		</View>
	);
}
