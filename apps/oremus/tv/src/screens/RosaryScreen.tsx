import { useIsFocused } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { SpatialNavigationRoot, SpatialNavigationView } from 'react-tv-space-navigation';
import {
	LAMB_OF_GOD,
	LITANY_OPENING,
	PRAYER_LINES,
	ROSARY_SETS,
	buildScript,
	paintingForPart,
	type Bi,
	type Block,
	type Lang,
	type Litany,
	type RosarySetId
} from '@oremus/content/rosary';
import {
	audioTimeForStep,
	defaultVoiceId,
	extraLabelForAudioTime,
	loadRosaryAudioCatalog,
	loadVoiceCues,
	stepIndexForAudioTime,
	voiceLang,
	type RosaryAudioCatalog,
	type VoiceCues
} from '../audio';
import { DropCapText } from '../components/DropCapText';
import { Frame } from '../components/Frame';
import { PaperBackground } from '../components/Paper';
import { PixelIcon } from '../components/PixelIcon';
import { RosaryAudioBar, type RosaryAudioHandle } from '../components/RosaryAudioBar';
import { Button } from '../components/ui/button';
import { TVDialog } from '../components/ui/dialog';
import { GoldRule, Separator } from '../components/ui/separator';
import { Text } from '../components/ui/text';
import { ToggleGroup } from '../components/ui/toggle-group';
import { rosaryMediaUri } from '../content';
import { subscribeBack } from '../lib/remote';
import { cn } from '../lib/utils';
import { paginateLitany } from '../pagination';
import { buildRosaryPlan, nextStepLabel, type RosaryStep } from '../rosary-steps';
import type { Mode } from '../theme';

const ORDINALS = ['First', 'Second', 'Third', 'Fourth', 'Fifth'] as const;
const MARK = { V: '℣.', R: '℟.', all: '' } as const;

type PrayerLines = { role: string; en: string; la: string }[];

const SET_OPTIONS: { value: RosarySetId; label: string }[] = [
	{ value: 'joyful', label: 'Joyful' },
	{ value: 'sorrowful', label: 'Sorrowful' },
	{ value: 'glorious', label: 'Glorious' }
];

const LANG_OPTIONS: { value: Lang; label: string }[] = [
	{ value: 'en', label: 'English' },
	{ value: 'la', label: 'Latin' }
];

const MODE_OPTIONS: { value: Mode; label: string }[] = [
	{ value: 'dark', label: 'Evening' },
	{ value: 'light', label: 'Day' }
];

function PrayerParagraphs({
	lines,
	lang,
	dropCap = false,
	sizeClass = 'text-[22px] leading-[32px]'
}: {
	lines: PrayerLines;
	lang: Lang;
	dropCap?: boolean;
	sizeClass?: string;
}) {
	const paras: { role: 'V' | 'R' | 'all'; text: string }[] = [];
	for (const l of lines) {
		if (l.role === 'title') continue;
		const role = l.role as 'V' | 'R' | 'all';
		const last = paras.at(-1);
		if (last && last.role === role) last.text += ` ${l[lang]}`;
		else paras.push({ role, text: l[lang] });
	}

	return (
		<View className="gap-2.5">
			{paras.map((p, i) => {
				if (dropCap && i === 0 && p.role === 'all') {
					return <DropCapText key={i} text={p.text} className={sizeClass} size={48} />;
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
		<View className="gap-3">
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

function LitanyPageView({ litany, pageIndex, lang }: { litany: Litany; pageIndex: number; lang: Lang }) {
	const pages = paginateLitany(litany);
	const page = pages[Math.min(pageIndex, pages.length - 1)];

	if (page.kind === 'closing') {
		return (
			<View className="gap-3.5">
				<View className="gap-1.5">
					{LAMB_OF_GOD.resps.map((resp, i) => (
						<Text key={i} className="text-[20px] leading-[28px] text-foreground">
							{LAMB_OF_GOD.call[lang]} <Text className="text-rubric">{resp[lang]}</Text>
						</Text>
					))}
				</View>
				<Separator />
				<View className="gap-1.5">
					<Text className="text-[20px] leading-[28px] text-foreground">
						<Text className="text-rubric">℣. </Text>
						{litany.versicle.v[lang]}
					</Text>
					<Text className="text-[20px] leading-[28px] text-foreground">
						<Text className="text-rubric">℟. </Text>
						{litany.versicle.r[lang]}
					</Text>
				</View>
				<Text className="text-[20px] leading-[29px] text-foreground">
					<Text className="text-rubric">{lang === 'la' ? 'Orémus. ' : 'Let us pray. '}</Text>
					{litany.collect[lang]}
				</Text>
			</View>
		);
	}

	const rows: { call: Bi; resp?: Bi }[] = page.includeOpening ? [...LITANY_OPENING, ...page.items] : page.items;
	const perCol = Math.ceil(rows.length / page.columns);
	const cols = Array.from({ length: page.columns }, (_, c) => rows.slice(c * perCol, (c + 1) * perCol));

	return (
		<View className="flex-row gap-4">
			{cols.map((col, ci) => (
				<View key={ci} className="flex-1 gap-1">
					{col.map((r, ri) => (
						<Text
							key={ri}
							className={cn(
								'text-foreground',
								page.columns === 3 ? 'text-[16px] leading-[21px]' : 'text-[17px] leading-[22px]'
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
function DecadeBeadStrand({ step }: { step: Extract<RosaryStep, { mysteryIndex: number }> }) {
	const isOF = step.kind === 'decade-our-father';
	const hmBead = step.kind === 'decade-hail-mary' ? step.bead : step.kind === 'decade-glory-fatima' ? 11 : 0;
	const isGB = step.kind === 'decade-glory-fatima';

	const label = isOF ? 'Our Father' : isGB ? 'Glory Be & Fatima' : `Hail Mary ${step.bead} of 10`;

	return (
		<View className="gap-2 border-y border-border py-3">
			<View className="flex-row items-center justify-between">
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
					<View className="h-[1px] w-3.5 bg-gold opacity-55" />

					{/* Ten Hail Mary beads */}
					<View className="flex-row items-center gap-2">
						{Array.from({ length: 10 }, (_, idx) => idx + 1).map((n) => {
							const active = step.kind === 'decade-hail-mary' && n === step.bead;
							const done = hmBead > n;
							return (
								<View
									key={n}
									className={cn(
										'items-center justify-center rounded-full border-2',
										active
											? 'h-6 w-6 border-foreground bg-primary'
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

					<View className="h-[1px] w-3.5 bg-gold opacity-55" />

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
function OpeningBeadStrand({ bead }: { bead: 1 | 2 | 3 }) {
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
			<Text className="text-[19px] text-rubric">
				Hail Mary {bead} of 3 · for {virtues[bead - 1]}
			</Text>
		</View>
	);
}

export interface RosaryScreenProps {
	initialSet: RosarySetId;
	month: number;
	eastertide: boolean;
	onBackToToday: () => void;
	mode: Mode;
	onSetMode: (next: Mode) => void;
}

export function RosaryScreen({ initialSet, month, eastertide, onBackToToday, mode, onSetMode }: RosaryScreenProps) {
	const isScreenFocused = useIsFocused();
	const [userSetId, setUserSetId] = useState<RosarySetId | null>(null);
	const setId = userSetId ?? initialSet;
	const [lang, setLang] = useState<Lang>('en');
	const [stepIndex, setStepIndex] = useState(0);
	const [menuOpen, setMenuOpen] = useState(false);
	const [audioCatalog, setAudioCatalog] = useState<RosaryAudioCatalog | null>(null);
	const [voiceId, setVoiceId] = useState<string>('off');
	const [voiceCues, setVoiceCues] = useState<VoiceCues | null>(null);
	const [extraLabel, setExtraLabel] = useState<string | null>(null);
	const audioRef = useRef<RosaryAudioHandle | null>(null);
	// Suppresses audio->screen auto-sync briefly after a manual jump so an in-flight tick never snaps back.
	const seekLockUntilRef = useRef(0);

	useEffect(() => {
		let cancelled = false;
		loadRosaryAudioCatalog().then((cat) => {
			if (cancelled || !cat) return;
			setAudioCatalog(cat);
			const def = defaultVoiceId(cat);
			if (def) setVoiceId(def);
		});
		return () => {
			cancelled = true;
		};
	}, []);

	const activeVoice = useMemo(
		() => (audioCatalog && voiceId !== 'off' ? audioCatalog.voices.find((v) => v.id === voiceId) ?? null : null),
		[audioCatalog, voiceId]
	);

	useEffect(() => {
		let cancelled = false;
		if (!activeVoice) {
			setVoiceCues(null);
			setExtraLabel(null);
			return;
		}
		loadVoiceCues(activeVoice.id).then((cues) => {
			if (!cancelled) setVoiceCues(cues);
		});
		return () => {
			cancelled = true;
		};
	}, [activeVoice]);

	const setCues = voiceCues?.[setId] ?? null;

	const chooseVoice = (next: string) => {
		setVoiceId(next);
		const matchedLang = voiceLang(audioCatalog, next === 'off' ? null : next);
		if (matchedLang) setLang(matchedLang);
	};

	const plan = useMemo(() => buildRosaryPlan(month, eastertide), [month, eastertide]);
	const clampedStepIndex = Math.min(stepIndex, plan.steps.length - 1);
	const step = plan.steps[clampedStepIndex];
	const part = plan.parts[step.partIndex];
	const set = ROSARY_SETS[setId];
	const script = useMemo(() => buildScript(set), [set]);
	const P = PRAYER_LINES;
	const adjective = setId[0].toUpperCase() + setId.slice(1);

	const { mysteryIndex, pastDecades } = paintingForPart(part);
	const painting = set.mysteries[mysteryIndex];

	// Navigate to a specific step AND seek the cued recording straight to that bead/decade (or pause for After prayers).
	const jumpToStep = useCallback(
		(targetIndex: number) => {
			const clamped = Math.max(0, Math.min(targetIndex, plan.steps.length - 1));
			setStepIndex(clamped);
			if (!setCues) return;
			const targetStep = plan.steps[clamped];
			const targetTime = audioTimeForStep(targetStep, setCues);
			seekLockUntilRef.current = Date.now() + 900;
			if (targetTime !== null) {
				audioRef.current?.seekTo(targetTime);
			} else if (targetStep.kind === 'after-page') {
				audioRef.current?.pause();
			}
		},
		[plan.steps, setCues]
	);

	// Auto-advance beads and mystery paintings hands-free while a cued recording plays.
	const handleAudioTimeUpdate = useCallback(
		(currentTime: number, playing: boolean) => {
			if (!setCues) return;
			const nextExtra = playing ? extraLabelForAudioTime(plan.steps, setCues, currentTime) : null;
			setExtraLabel((prev) => (prev === nextExtra ? prev : nextExtra));
			if (!playing || Date.now() < seekLockUntilRef.current) return;
			const syncedIdx = stepIndexForAudioTime(plan.steps, setCues, currentTime);
			if (syncedIdx !== null) {
				setStepIndex((prev) => (prev === syncedIdx ? prev : syncedIdx));
			}
		},
		[plan.steps, setCues]
	);

	// Back button returns to Today when no dialog is open (TVDialog claims Back while open).
	useEffect(() => {
		if (!isScreenFocused) return;
		return subscribeBack(() => {
			if (menuOpen) return false;
			onBackToToday();
			return true;
		});
	}, [isScreenFocused, menuOpen, onBackToToday]);

	const goNextStep = () => {
		if (clampedStepIndex < plan.steps.length - 1) jumpToStep(clampedStepIndex + 1);
		else onBackToToday();
	};

	const goPrevStep = () => {
		if (clampedStepIndex > 0) jumpToStep(clampedStepIndex - 1);
		else onBackToToday();
	};

	const nextPart = step.partIndex < plan.parts.length - 1 ? plan.parts[step.partIndex + 1] : null;
	const skipToNextPart = () => {
		if (nextPart) jumpToStep(plan.partStartIndex[nextPart.id]);
		else onBackToToday();
	};

	const primaryLabel = nextStepLabel(plan, clampedStepIndex);
	const canSkipPart = Boolean(nextPart && plan.partStartIndex[nextPart.id] > clampedStepIndex + 1);
	const skipLabel = nextPart ? nextPart.label : '';

	return (
		<SpatialNavigationRoot isActive={isScreenFocused}>
			<PaperBackground>
				<SpatialNavigationView direction="vertical" style={{ flex: 1 }}>
					{/* Truly centered top bar with TV overscan safe margin */}
					<SpatialNavigationView direction="horizontal">
						<View className="w-full flex-row items-center px-9 py-3">
							<View className="flex-1 items-start">
								<Button variant="ghost" size="sm" onPress={onBackToToday} accessibilityLabel="Back to Today">
									<PixelIcon name="left" className="bg-muted-foreground" scale={2} />
									<Text className="text-[18px] text-muted-foreground">Today</Text>
								</Button>
							</View>

							<View className="shrink-0 items-center">
								<Text className="font-heading text-[32px] leading-[36px] text-foreground">{set.name}</Text>
							</View>

							<View className="flex-1 items-end">
								<Button
									variant="ghost"
									size="sm"
									onPress={() => setMenuOpen(true)}
									accessibilityLabel="Order and Options"
								>
									<Text className="text-[18px] text-foreground">
										Order & Options · {lang === 'la' ? 'LA' : 'EN'}
									</Text>
								</Button>
							</View>
						</View>
					</SpatialNavigationView>

					<GoldRule />

					{/* Main 2-column prayer room — right column is top-aligned so headings never jump between steps */}
					<View className="flex-1 flex-row gap-11 px-11 py-4">
						{/* Left column: Full-height mystery painting + crisp Arabic-numeral chapter bar */}
						<View className="h-full w-[41%] justify-between gap-2">
							<View className="min-h-0 flex-1">
								<Frame
									uri={rosaryMediaUri(painting.art)}
									width={painting.w}
									height={painting.h}
									title={painting.title}
									subtitle={painting.artCredit}
									faded={pastDecades}
								/>
							</View>

							<View className="flex-row items-center justify-center gap-2.5 border-t border-border pt-2">
								{['opening', 'mystery-1', 'mystery-2', 'mystery-3', 'mystery-4', 'mystery-5', 'after'].map((slot, idx) => {
									const isActive = slot === 'after' ? part.group === 'after' : part.id === slot;
									const isDone = slot === 'after' ? false : step.partIndex > idx;
									const tag = slot === 'opening' ? 'Open' : slot === 'after' ? 'After' : String(idx);
									return (
										<View
											key={slot}
											className={cn(
												'flex-row items-center gap-1 rounded-[4px] py-0.5',
												isActive ? 'bg-primary px-2.5' : 'px-1.5'
											)}
										>
											<Text
												className={cn(
													'text-[16px]',
													isActive ? 'text-primary-foreground' : isDone ? 'text-foreground' : 'text-muted-foreground'
												)}
											>
												{tag}
											</Text>
											{isDone && (
												<PixelIcon
													name="check"
													className={isActive ? 'bg-primary-foreground' : 'bg-rubric'}
													scale={1}
												/>
											)}
										</View>
									);
								})}
							</View>
						</View>

						{/* Right column: Top-aligned full guided prayer book page (steady heading Y across every step) */}
						<View className="flex-1 justify-start pr-2 pt-3">
							{/* OPENING PRAYERS */}
							{step.kind === 'opening-creed' && (
								<View className="gap-3">
									<View className="gap-1">
										<Text className="font-heading text-[34px] text-foreground">The opening prayers</Text>
										<Text className="text-[18px] text-rubric">Sign of the Cross & Apostles’ Creed</Text>
									</View>
									<PrayerParagraphs lines={P.sign} lang={lang} sizeClass="text-[19px] leading-[27px]" />
									<Separator />
									<PrayerParagraphs lines={P.creed} lang={lang} sizeClass="text-[18px] leading-[26px]" />
								</View>
							)}

							{step.kind === 'opening-our-father' && (
								<View className="gap-4">
									<View className="gap-1">
										<Text className="font-heading text-[34px] text-foreground">Our Father</Text>
										<Text className="text-[18px] text-rubric">Opening prayers · for the intentions of the Sovereign Pontiff</Text>
									</View>
									<PrayerParagraphs lines={P.ourFather} lang={lang} sizeClass="text-[22px] leading-[33px]" />
								</View>
							)}

							{step.kind === 'opening-hail-mary' && (
								<View className="gap-4">
									<View className="gap-1">
										<Text className="font-heading text-[34px] text-foreground">Three Hail Marys</Text>
										<Text className="text-[18px] text-rubric">For an increase of Faith, Hope, and Charity</Text>
									</View>
									<OpeningBeadStrand bead={step.bead} />
									<PrayerParagraphs lines={P.hailMary} lang={lang} sizeClass="text-[22px] leading-[33px]" />
								</View>
							)}

							{step.kind === 'opening-glory-be' && (
								<View className="gap-4">
									<View className="gap-1">
										<Text className="font-heading text-[34px] text-foreground">Glory Be</Text>
										<Text className="text-[18px] text-rubric">Concluding the opening prayers</Text>
									</View>
									<PrayerParagraphs lines={P.gloryBe} lang={lang} sizeClass="text-[23px] leading-[35px]" />
								</View>
							)}

							{/* FIVE DECADES — full mystery meditation + visual bead strand + actual current prayer */}
							{'mysteryIndex' in step && (() => {
								const i = step.mysteryIndex;
								const m = set.mysteries[i];
								const announce = script.find((s) => s.id === `m${i + 1}:of`)!.lines[0];
								const heading =
									lang === 'la'
										? announce.la
										: `The ${ORDINALS[i]} ${adjective} Mystery: ${m.title.replace(/^The /, '')}`;

								return (
									<View className="gap-3.5">
										<View className="gap-1">
											<Text className="font-heading text-[33px] leading-[38px] text-foreground">{heading}</Text>
											<Text className="text-[19px] text-foreground">
												<Text className="text-rubric">Fruit: </Text>
												{m.fruit}
												<Text className="text-muted-foreground"> · {m.verse}</Text>
											</Text>
										</View>

										<DecadeBeadStrand step={step} />

										{step.kind === 'decade-our-father' && (
											<View className="gap-3">
												<Text className="text-[18px] leading-[26px] text-muted-foreground">
													<Text className="text-rubric">For the children: </Text>
													{m.toddlerLine} {m.lookFor}
												</Text>
												<PrayerParagraphs lines={P.ourFather} lang={lang} sizeClass="text-[21px] leading-[30px]" />
											</View>
										)}

										{step.kind === 'decade-hail-mary' && (
											<View className="gap-3.5">
												<PrayerParagraphs lines={P.hailMary} lang={lang} sizeClass="text-[22px] leading-[33px]" />
												<Separator />
												<Text className="text-[18px] leading-[26px] text-muted-foreground">
													<Text className="text-rubric">For the children: </Text>
													{m.toddlerLine} {m.lookFor}
												</Text>
											</View>
										)}

										{step.kind === 'decade-glory-fatima' && (
											<View className="gap-3">
												<View className="gap-1">
													<Text className="font-heading text-[24px] text-rubric">Glory Be</Text>
													<PrayerParagraphs lines={P.gloryBe} lang={lang} sizeClass="text-[21px] leading-[30px]" />
												</View>
												<Separator />
												<View className="gap-1">
													<Text className="font-heading text-[24px] text-rubric">O my Jesus (Fatima Prayer)</Text>
													<PrayerParagraphs lines={P.fatima} lang={lang} sizeClass="text-[21px] leading-[30px]" />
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
										<PrayerParagraphs lines={P.salveRegina} lang={lang} dropCap sizeClass="text-[22px] leading-[32px]" />
									) : (
										<PrayerParagraphs lines={P.closing} lang={lang} sizeClass="text-[22px] leading-[32px]" />
									)}
								</View>
							)}

							{/* AFTER THE ROSARY */}
							{step.kind === 'after-page' && (
								<View className="gap-3">
									<View className="gap-0.5">
										<Text className="font-heading text-[34px] text-foreground">
											{step.prayer.litany ? step.prayer.litany.title[lang] : step.prayer.title}
										</Text>
										{step.note ? <Text className="text-[17px] text-rubric">{step.note}</Text> : null}
									</View>

									{step.prayer.litany ? (
										<LitanyPageView litany={step.prayer.litany} pageIndex={step.pageIndex} lang={lang} />
									) : (
										<View className="gap-3">
											<AfterPageView blocks={step.prayer.pages[step.pageIndex] ?? []} lang={lang} />
											{step.partId === 'divine-assistance' && step.pageIndex === step.totalPages - 1 && (
												<View className="gap-1.5 border-t border-border pt-3">
													<Text className="font-heading text-[22px] text-rubric">Sign of the Cross</Text>
													<PrayerParagraphs lines={P.sign} lang={lang} sizeClass="text-[21px] leading-[30px]" />
												</View>
											)}
										</View>
									)}
								</View>
							)}
						</View>
					</View>

					{/* Permanently mounted Audio slot BEFORE Bottom Rail so LRUD always orders Up/Down cleanly */}
					<SpatialNavigationView direction="horizontal">
						{activeVoice ? (
							<View className="w-full px-11 pb-2">
								<RosaryAudioBar
									ref={audioRef}
									voice={activeVoice}
									setId={setId}
									isActive={isScreenFocused}
									synced={Boolean(setCues)}
									extraLabel={extraLabel}
									onTimeUpdate={handleAudioTimeUpdate}
									onOpenVoiceMenu={() => setMenuOpen(true)}
								/>
							</View>
						) : (
							<View />
						)}
					</SpatialNavigationView>

					<GoldRule />

					{/* One-thumb TV remote rail with overscan safe margin */}
					<SpatialNavigationView direction="horizontal">
						<View className="w-full flex-row items-center px-9 py-3">
							<View className="flex-1 items-start">
								<Button variant="ghost" onPress={goPrevStep} accessibilityLabel="Previous bead">
									<PixelIcon name="left" className="bg-muted-foreground" scale={2} />
									<Text className="text-[18px] text-muted-foreground">
										{clampedStepIndex === 0 ? 'Today' : 'Previous'}
									</Text>
								</Button>
							</View>

							<View className="shrink-0">
								<Button variant="default" defaultFocus onPress={goNextStep} accessibilityLabel={primaryLabel}>
									<Text className="text-[20px] text-primary-foreground">{primaryLabel}</Text>
									<PixelIcon name="right" className="bg-primary-foreground" scale={2} />
								</Button>
							</View>

							<View className="flex-1 items-end">
								{canSkipPart ? (
									<Button variant="ghost" onPress={skipToNextPart} accessibilityLabel={`Skip to ${skipLabel}`}>
										<Text className="text-[18px] text-muted-foreground">Skip: {skipLabel}</Text>
										<PixelIcon name="right" className="bg-muted-foreground" scale={2} />
									</Button>
								) : null}
							</View>
						</View>
					</SpatialNavigationView>
				</SpatialNavigationView>

				{/* Order & Options Dialog inheriting Evening/Day paper tokens, with full LRUD spatial navigation */}
				<TVDialog open={menuOpen} onOpenChange={setMenuOpen} backdrop="paper">
					<SpatialNavigationView direction="vertical" style={{ flex: 1, justifyContent: 'space-between' }}>
						<SpatialNavigationView direction="horizontal">
							<View className="w-full flex-row items-center justify-between gap-4">
								<Text className="font-heading text-[34px] text-foreground">Order of the Rosary & Options</Text>
								<Button variant="outline" size="sm" label="Close" onPress={() => setMenuOpen(false)} />
							</View>
						</SpatialNavigationView>

						{/* Options rows safely tucked inside the dialog */}
						<View className="w-full gap-3 border-y border-border py-3.5">
							<SpatialNavigationView direction="horizontal">
								<View className="w-full flex-row items-center justify-between gap-4">
									<View className="flex-row items-center gap-3">
										<Text className="text-[17px] text-muted-foreground">Mysteries</Text>
										<ToggleGroup options={SET_OPTIONS} value={setId} onValueChange={setUserSetId} compact />
									</View>

									<View className="flex-row items-center gap-3">
										<Text className="text-[17px] text-muted-foreground">Language</Text>
										<ToggleGroup options={LANG_OPTIONS} value={lang} onValueChange={setLang} compact />
									</View>

									<View className="flex-row items-center gap-3">
										<Text className="text-[17px] text-muted-foreground">Pages</Text>
										<ToggleGroup options={MODE_OPTIONS} value={mode} onValueChange={onSetMode} compact />
									</View>
								</View>
							</SpatialNavigationView>

							{audioCatalog && audioCatalog.voices.length > 0 && (
								<SpatialNavigationView direction="horizontal">
									<View className="w-full flex-row items-center gap-3 border-t border-border pt-3">
										<Text className="text-[17px] text-muted-foreground">Audio</Text>
										<ToggleGroup
											options={[
												{ value: 'off', label: 'Silent' },
												...audioCatalog.voices.map((v) => ({ value: v.id, label: v.label }))
											]}
											value={voiceId}
											onValueChange={chooseVoice}
											compact
											accessibilityLabel="Rosary audio recording"
										/>
									</View>
								</SpatialNavigationView>
							)}
						</View>

						{/* Full chapel-card Order in 2 columns */}
						<SpatialNavigationView direction="horizontal" style={{ flex: 1, paddingTop: 12 }}>
							<View className="flex-1 flex-row gap-9">
								{[
									{ title: 'The Rosary', items: plan.parts.filter((p) => p.group === 'rosary') },
									{ title: 'After the decades', items: plan.parts.filter((p) => p.group === 'after') }
								].map((group) => (
									<SpatialNavigationView key={group.title} direction="vertical" style={{ flex: 1 }}>
										<View className="flex-1 gap-1">
											<Text className="mb-1 pl-3.5 text-[18px] text-rubric">{group.title}</Text>
											{group.items.map((item) => {
												const idx = plan.parts.findIndex((x) => x.id === item.id);
												const here = idx === step.partIndex;
												const done = idx < step.partIndex;
												return (
													<Button
														key={item.id}
														size="sm"
														variant={here ? 'default' : 'ghost'}
														defaultFocus={here}
														onPress={() => {
															jumpToStep(plan.partStartIndex[item.id]);
															setMenuOpen(false);
														}}
														className="w-full justify-between"
													>
														<View className="flex-row items-center gap-2">
															{here && <PixelIcon name="right" className="bg-primary-foreground" scale={1} />}
															<Text className={cn('text-[19px]', here ? 'text-primary-foreground' : 'text-foreground')}>
																{item.label}
															</Text>
														</View>
														{done ? (
															<PixelIcon name="check" className={here ? 'bg-primary-foreground' : 'bg-rubric'} scale={1} />
														) : null}
													</Button>
												);
											})}
										</View>
									</SpatialNavigationView>
								))}
							</View>
						</SpatialNavigationView>
					</SpatialNavigationView>
				</TVDialog>
			</PaperBackground>
		</SpatialNavigationRoot>
	);
}
