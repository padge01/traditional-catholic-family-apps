import { useMemo } from 'react';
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

function AfterPageView({ blocks, lang }: { blocks: Block[]; lang: Lang }) {
	return (
		<View className="gap-3" {...inLanguage(lang)}>
			{blocks.map((block, idx) => {
				if (block.kind === 'lines') {
					return (
						<View key={idx} className="gap-2">
							{block.lines.map((l, j) => (
								<Text key={j} className={cn('text-[21px] leading-[30px] text-foreground', l.gap && j > 0 && 'mt-1.5')}>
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
						<Text key={idx} className="text-[21px] leading-[30px] text-foreground">
							<Text className="text-rubric">{lead}</Text>
							{text.slice(lead.length)}
						</Text>
					);
				}
				return (
					<Text key={idx} className="text-[21px] leading-[30px] text-foreground">
						{lead ? <Text className="text-rubric">{lead} </Text> : null}
						{text}
					</Text>
				);
			})}
		</View>
	);
}

function LitanyPageView({ litany, pageIndex, lang, responsive }: { responsive: boolean; litany: Litany; pageIndex: number; lang: Lang }) {
	const pages = paginateLitany(litany);
	const page = pages[Math.min(pageIndex, pages.length - 1)];

	if (page.kind === 'closing') {
		const type = closingType(litany, lang).text;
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
	const cols = responsive ? [rows] : litanyColumns(rows, page.columns, lang);

	return (
		<View className="flex-row gap-4" {...inLanguage(lang)}>
			{cols.map((col, ci) => (
				<View key={ci} className="flex-1 gap-1">
					{col.map((r, ri) => (
						<Text
							key={ri}
							className={cn(
								'text-foreground',
								responsive ? 'text-[19px] leading-[28px]' : LITANY_TYPE[page.columns].text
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

/**
 * Visual Rosary decade strand: Our Father bead — 10 Hail Mary beads — Glory Be diamond bead.
 * The active bead is distinguished by shape (double-ringed with contrasting core dot) AND explicit text label,
 * so colour is never the only sign in either Evening or Day mode.
 */
function DecadeBeadStrand({ step, responsive }: { responsive: boolean; step: Extract<RosaryStep, { mysteryIndex: number }> }) {
	const isOF = step.kind === 'decade-our-father';
	const hmBead = step.kind === 'decade-hail-mary' ? step.bead : step.kind === 'decade-glory-fatima' ? 11 : 0;
	const isGB = step.kind === 'decade-glory-fatima';

	const label = isOF ? 'Our Father' : isGB ? 'Glory Be & Fatima' : `Hail Mary ${step.bead} of 10`;

	return (
		<View className="gap-2 border-y border-border py-3">
			<View className={responsive ? 'items-center gap-2' : 'flex-row items-center justify-between'}>
				<View className="flex-row items-center">
					{/* Large Our Father bead */}
					<View
						className={cn(
							'h-6 w-6 items-center justify-center rounded-full border-2',
							isOF ? 'border-foreground bg-gold' : 'border-gold bg-gold opacity-80'
						)}
					>
						{isOF && <View className="h-2 w-2 rounded-full bg-background" />}
					</View>
					<View className={cn('h-[1px] bg-gold opacity-55', responsive ? 'w-1.5' : 'w-3.5')} />

					{/* Ten Hail Mary beads */}
					<View className={responsive ? 'flex-row items-center gap-1' : 'flex-row items-center gap-2'}>
						{Array.from({ length: 10 }, (_, idx) => idx + 1).map((n) => {
							const active = step.kind === 'decade-hail-mary' && n === step.bead;
							const done = hmBead > n;
							return (
								<View
									key={n}
									className={cn(
										'items-center justify-center rounded-full border-2',
										responsive && 'h-[18px] w-[18px]',
										active
											? cn('border-foreground bg-primary', !responsive && 'h-6 w-6')
											: done
												? 'h-[18px] w-[18px] border-rubric bg-rubric'
												: 'h-[18px] w-[18px] border-rubric bg-transparent opacity-60'
									)}
								>
									{active && <View className="h-2 w-2 rounded-full bg-primary-foreground" />}
								</View>
							);
						})}
					</View>

					<View className={cn('h-[1px] bg-gold opacity-55', responsive ? 'w-1.5' : 'w-3.5')} />

					{/* Glory Be & Fatima closing diamond bead */}
					<View
						className={cn(
							'h-5 w-5 rotate-45 items-center justify-center border-2',
							isGB ? 'border-foreground bg-gold' : 'border-gold bg-transparent opacity-70'
						)}
					>
						{isGB && <View className="h-1.5 w-1.5 bg-background" />}
					</View>
				</View>

				<Text className="text-[19px] text-rubric">{label}</Text>
			</View>
		</View>
	);
}

/** Opening three Hail Marys strand (for faith, hope, and charity). */
function OpeningBeadStrand({ bead }: { bead: number }) {
	const virtues = ['Faith', 'Hope', 'Charity'] as const;
	return (
		<View className="flex-row items-center justify-between border-y border-border py-3">
			<View className="flex-row items-center gap-3">
				{([1, 2, 3] as const).map((n) => {
					const active = n === bead;
					return (
						<View
							key={n}
							className={cn(
								'items-center justify-center rounded-full border-2',
								active
									? 'h-6 w-6 border-foreground bg-primary'
									: n < bead
										? 'h-[18px] w-[18px] border-rubric bg-rubric'
										: 'h-[18px] w-[18px] border-rubric bg-transparent opacity-60'
							)}
						>
							{active && <View className="h-2 w-2 rounded-full bg-primary-foreground" />}
						</View>
					);
				})}
			</View>
			<Text className="shrink text-right text-[19px] text-rubric">
				Hail Mary {bead} of 3 · for {virtues[bead - 1]}
			</Text>
		</View>
	);
}

export function RosaryReading({ date, step, language, setId, responsive = false }: {
	date: string;
	step: RosaryStep;
	language: RosaryLanguage;
	setId: RosarySetId;
	responsive?: boolean;
}) {
	const set = ROSARY_SETS[setId];
	const script = useMemo(() => buildScript(set), [set]);
	const adjective = setId[0].toUpperCase() + setId.slice(1);

	return (
		<>
			{/* OPENING PRAYERS */}
			{step.kind === 'opening-creed' && (
				<View className="gap-3">
					<View className="gap-1">
						<Text className="font-heading text-[34px] text-foreground">The opening prayers</Text>
						<Text className="text-[18px] text-rubric">Sign of the Cross & Apostles’ Creed</Text>
					</View>
					<PrayerParagraphs dropCap={responsive} lines={rosaryPrayer('sign', language)} sizeClass="text-[19px] leading-[27px]" />
					<Separator />
					<PrayerParagraphs lines={rosaryPrayer('creed', language)} sizeClass="text-[18px] leading-[26px]" />
				</View>
			)}

			{step.kind === 'opening-our-father' && (
				<View className="gap-4">
					<View className="gap-1">
						<Text className="font-heading text-[34px] text-foreground">Our Father</Text>
						<Text className="text-[18px] text-rubric">Opening prayers · for the intentions of the Sovereign Pontiff</Text>
					</View>
					<PrayerParagraphs dropCap={responsive} lines={rosaryPrayer('ourFather', language)} sizeClass="text-[22px] leading-[33px]" />
				</View>
			)}

			{step.kind === 'opening-hail-mary' && (
				<View className="gap-4">
					<View className="gap-1">
						<Text className="font-heading text-[34px] text-foreground">Three Hail Marys</Text>
						<Text className="text-[18px] text-rubric">For an increase of Faith, Hope, and Charity</Text>
					</View>
					<OpeningBeadStrand bead={step.bead} />
					<PrayerParagraphs dropCap={responsive} lines={rosaryPrayer('hailMary', language)} sizeClass="text-[22px] leading-[33px]" />
				</View>
			)}

			{step.kind === 'opening-glory-be' && (
				<View className="gap-4">
					<View className="gap-1">
						<Text className="font-heading text-[34px] text-foreground">Glory Be</Text>
						<Text className="text-[18px] text-rubric">Concluding the opening prayers</Text>
					</View>
					<PrayerParagraphs dropCap={responsive} lines={rosaryPrayer('gloryBe', language)} sizeClass="text-[23px] leading-[35px]" />
				</View>
			)}

			{'mysteryIndex' in step && (() => {
				const i = step.mysteryIndex;
				const m = set.mysteries[i];
				const meditation = meditationFor(setId, i, date);
				const announce = script.find((s) => s.id === `m${i + 1}:of`)!.lines[0];
				const heading =
					language === 'en' ? `The ${ORDINALS[i]} ${adjective} Mystery: ${m.title.replace(/^The /, '')}` : announce[language];

				return (
					<View className="gap-3.5">
						<View className="gap-1">
							<Text className={cn('font-heading text-foreground', responsive ? 'text-[30px] leading-[33px]' : 'text-[33px] leading-[38px]')}>{heading}</Text>
							<Text className="text-[19px] text-foreground">
								<Text className="text-rubric">Fruit: </Text>
								{m.fruit}
								<Text className="text-muted-foreground"> · {m.verse}</Text>
							</Text>
						</View>

						<DecadeBeadStrand responsive={responsive} step={step} />

						{step.kind === 'decade-our-father' && (
							<View className="gap-3">
								<Text className="text-[17px] leading-[25px] text-foreground">
									<Text className="text-rubric">Meditation: </Text>
									{meditation.text}
									{meditation.ref && <Text className="text-muted-foreground"> ({meditation.ref})</Text>}
								</Text>
								<PrayerParagraphs dropCap={responsive} lines={rosaryPrayer('ourFather', language)} sizeClass="text-[20px] leading-[28px]" />
							</View>
						)}

						{step.kind === 'decade-hail-mary' && (
							<View className="gap-3.5">
								<PrayerParagraphs dropCap={responsive} lines={rosaryPrayer('hailMary', language)} sizeClass="text-[22px] leading-[33px]" />
								<Separator />
								<Text className="text-[18px] leading-[26px] text-muted-foreground">
									<Text className="text-rubric">For the children: </Text>
									{childLineFor(setId, i, date)} {m.lookFor}
								</Text>
							</View>
						)}

						{step.kind === 'decade-glory-fatima' && (
							<View className="gap-3">
								<View className="gap-1">
									<Text className="font-heading text-[24px] text-rubric">Glory Be</Text>
									<PrayerParagraphs dropCap={responsive} lines={rosaryPrayer('gloryBe', language)} sizeClass="text-[21px] leading-[30px]" />
								</View>
								<Separator />
								<View className="gap-1">
									<Text className="font-heading text-[24px] text-rubric">O my Jesus (Fatima Prayer)</Text>
									<PrayerParagraphs dropCap={responsive} lines={rosaryPrayer('fatima', language)} sizeClass="text-[21px] leading-[30px]" />
								</View>
							</View>
						)}
					</View>
				);
			})()}

			{/* HAIL HOLY QUEEN */}
			{step.kind === 'salve-page' && (
				<View className="gap-4">
					<View className="gap-1">
						<Text className="font-heading text-[34px] text-foreground">Hail Holy Queen</Text>
						<Text className="text-[18px] text-rubric">
							{step.pageIndex === 0 ? 'Salve Regina (1 of 2)' : 'Versicle & Closing Prayer (2 of 2)'}
						</Text>
					</View>
					{step.pageIndex === 0 ? (
						<PrayerParagraphs lines={rosaryPrayer('salveRegina', language)} dropCap sizeClass="text-[22px] leading-[32px]" />
					) : (
						<PrayerParagraphs lines={rosaryPrayer('closing', language)} sizeClass="text-[22px] leading-[32px]" />
					)}
				</View>
			)}

			{/* AFTER THE ROSARY */}
			{step.kind === 'after-page' && (
				<View className="gap-3">
					<View className="gap-0.5">
						<Text className="font-heading text-[34px] text-foreground">
							{step.prayer.litany ? step.prayer.litany.title[language] : step.prayer.title}
						</Text>
						{step.note ? <Text className="text-[17px] text-rubric">{step.note}</Text> : null}
					</View>

					{step.prayer.litany ? (
						<LitanyPageView responsive={responsive} litany={step.prayer.litany} pageIndex={step.pageIndex} lang={language} />
					) : (
						<View className="gap-3">
							<AfterPageView blocks={step.prayer.pages[step.pageIndex] ?? []} lang={language} />
						</View>
					)}
				</View>
			)}
		</>
	);
}
