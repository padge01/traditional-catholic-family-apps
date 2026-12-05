import { useIsFocused } from '@react-navigation/native';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { SpatialNavigationRoot, SpatialNavigationView } from 'react-tv-space-navigation';
import { COLORS, RANKS, feastName } from '@oremus/content/liturgy';
import type { Day, Mass, Picture } from '@oremus/content/schema';
import { Frame } from '../components/Frame';
import { MissalBlock } from '../components/MissalBlock';
import { PaperBackground } from '../components/Paper';
import { PixelIcon } from '../components/PixelIcon';
import { Ribbon } from '../components/Ribbon';
import { Button } from '../components/ui/button';
import { TVDialog } from '../components/ui/dialog';
import { GoldRule } from '../components/ui/separator';
import { Text } from '../components/ui/text';
import { ToggleGroup } from '../components/ui/toggle-group';
import { dayMediaUri, loadDay, loadMass, loadPicture } from '../content';
import { subscribeBack } from '../lib/remote';
import { cn } from '../lib/utils';
import {
	buildMassPlan,
	defaultMassIndex,
	massNameLabel,
	massStepIndex,
	nextMassStepLabel,
	type MassLang,
	type MassPart
} from '../mass-steps';
import type { Mode } from '../theme';

const LANG_OPTIONS: { value: MassLang; label: string }[] = [
	{ value: 'en', label: 'English' },
	{ value: 'la', label: 'Latin' }
];

const MODE_OPTIONS: { value: Mode; label: string }[] = [
	{ value: 'dark', label: 'Evening' },
	{ value: 'light', label: 'Day' }
];

/** Most parts the Parts list stacks in one column before it adds another (keeps the dialog inside 720px). */
const PARTS_PER_COLUMN = 8;

/** Splits the Parts list at the Offertory (the Mass of the Catechumens, then of the Faithful) when both halves fit. */
function partColumns(parts: MassPart[]): { title: string; items: MassPart[] }[] {
	const offertory = parts.findIndex((p) => /^offertor/i.test(p.label));
	if (offertory > 0 && offertory <= PARTS_PER_COLUMN && parts.length - offertory <= PARTS_PER_COLUMN) {
		return [
			{ title: 'Mass of the Catechumens', items: parts.slice(0, offertory) },
			{ title: 'Mass of the Faithful', items: parts.slice(offertory) }
		];
	}
	const columns = Math.max(1, Math.ceil(parts.length / PARTS_PER_COLUMN));
	const per = Math.ceil(parts.length / columns);
	return Array.from({ length: columns }, (_, c) => ({ title: '', items: parts.slice(c * per, (c + 1) * per) }));
}

interface Loaded {
	date: string;
	day: Day | null;
	mass: Mass | null;
	art: Picture | null;
}

export interface MassScreenProps {
	date: string;
	onBackToToday: () => void;
	mode: Mode;
	onSetMode: (next: Mode) => void;
}

export function MassScreen({ date, onBackToToday, mode, onSetMode }: MassScreenProps) {
	const isScreenFocused = useIsFocused();
	const [loaded, setLoaded] = useState<Loaded | null>(null);
	const [lang, setLang] = useState<MassLang>('en');
	const [massChoice, setMassChoice] = useState<number | null>(null);
	// The place is kept as part + page (not a flat step index) so a language change never loses it.
	const [pos, setPos] = useState({ partIndex: 0, pageIndex: 0 });
	const [menuOpen, setMenuOpen] = useState(false);

	useEffect(() => {
		let cancelled = false;
		setMassChoice(null);
		setPos({ partIndex: 0, pageIndex: 0 });
		setMenuOpen(false);
		(async () => {
			const day = (await loadDay(date)) ?? null;
			const [mass, art] = await Promise.all([
				loadMass(day?.mass).catch(() => undefined),
				loadPicture(day?.picture).catch(() => undefined)
			]);
			if (!cancelled) setLoaded({ date, day, mass: mass ?? null, art: art ?? null });
		})();
		return () => {
			cancelled = true;
		};
	}, [date]);

	const mass = loaded?.mass ?? null;
	const plan = useMemo(
		() => (mass ? buildMassPlan(mass, massChoice ?? defaultMassIndex(mass), lang) : null),
		[mass, massChoice, lang]
	);

	// Back returns to Today when no dialog is open (TVDialog claims Back while open).
	useEffect(() => {
		if (!isScreenFocused) return;
		return subscribeBack(() => {
			if (menuOpen) return false;
			onBackToToday();
			return true;
		});
	}, [isScreenFocused, menuOpen, onBackToToday]);

	if (!loaded || loaded.date !== date) {
		return (
			<PaperBackground className="items-center justify-center">
				<Text className="font-heading text-[34px] text-muted-foreground">Oremus…</Text>
			</PaperBackground>
		);
	}

	const { day, art } = loaded;
	const title = day ? feastName(day) : 'Mass of the Day';
	const stepIndex = plan ? massStepIndex(plan, pos.partIndex, pos.pageIndex) : 0;
	const step = plan?.steps[stepIndex];
	const part = plan && step ? plan.parts[step.partIndex] : undefined;

	const jumpToStep = (target: number) => {
		if (!plan) return;
		const next = plan.steps[Math.max(0, Math.min(target, plan.steps.length - 1))];
		setPos({ partIndex: next.partIndex, pageIndex: next.pageIndex });
	};

	const goNext = () => {
		if (plan && stepIndex < plan.steps.length - 1) jumpToStep(stepIndex + 1);
		else onBackToToday();
	};
	const goPrev = () => {
		if (stepIndex > 0) jumpToStep(stepIndex - 1);
		else onBackToToday();
	};

	const nextPart = plan && step && step.partIndex < plan.parts.length - 1 ? plan.parts[step.partIndex + 1] : null;
	const canSkipPart = Boolean(plan && nextPart && plan.partStartIndex[nextPart.id] > stepIndex + 1);
	const primaryLabel = plan ? nextMassStepLabel(plan, stepIndex) : 'Back to Today';

	const massOptions = mass && mass.masses.length > 1
		? mass.masses.map((m, i) => ({ value: String(i), label: massNameLabel(m.name) }))
		: null;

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

							<View className="max-w-[640px] shrink items-center">
								<Text numberOfLines={1} className="font-heading text-[32px] leading-[36px] text-foreground">
									{title}
								</Text>
							</View>

							<View className="flex-1 items-end">
								{plan ? (
									<Button variant="ghost" size="sm" onPress={() => setMenuOpen(true)} accessibilityLabel="Parts and Options">
										<Text className="text-[18px] text-foreground">Parts & Options · {lang === 'la' ? 'LA' : 'EN'}</Text>
									</Button>
								) : null}
							</View>
						</View>
					</SpatialNavigationView>

					<GoldRule />

					{/* Main 2-column stage — the right column is top-aligned so headings never jump between pages */}
					<View className="min-h-0 flex-1 flex-row gap-11 px-11 py-4">
						{/* Left column: the day's painting under its liturgical-colour ribbon, with quiet progress beneath */}
						<View className="h-full w-[40%] justify-between gap-2">
							<View className="min-h-0 flex-1">
								{art ? (
									<Frame uri={dayMediaUri(art.file)} width={art.w} height={art.h} title={art.title} subtitle={art.by} />
								) : (
									<View className="flex-1 items-center justify-center border border-gold bg-card px-6">
										<Text className="text-center font-heading text-[30px] text-muted-foreground">{title}</Text>
									</View>
								)}
								{day ? <Ribbon color={day.color} /> : null}
							</View>

							{plan && step ? (
								<View className="gap-1.5 border-t border-border pt-2">
									{/* Done parts are filled, the current one is tall and outlined, upcoming ones are hollow */}
									<View className="h-3.5 flex-row items-center justify-center gap-1">
										{plan.parts.map((p, idx) => (
											<View
												key={p.id}
												className={cn(
													'max-w-[26px] flex-1 border',
													idx === step.partIndex
														? 'h-3.5 border-foreground bg-primary'
														: idx < step.partIndex
															? 'h-2 border-rubric bg-rubric'
															: 'h-2 border-rubric bg-transparent opacity-60'
												)}
											/>
										))}
									</View>
									<Text numberOfLines={1} className="text-center text-[16px] text-muted-foreground">
										Part {step.partIndex + 1} of {plan.parts.length}
										{day ? ` · ${COLORS[day.color]} · ${RANKS[day.rank]}` : ''}
									</Text>
								</View>
							) : null}
						</View>

						{/* Right column: part title, Mass name and page, then the text itself */}
						<View className="min-h-0 flex-1 justify-start gap-3 overflow-hidden pr-2 pt-3">
							{plan && step && part ? (
								<>
									<View className="gap-1">
										<Text numberOfLines={1} className="font-heading text-[36px] leading-[40px] text-foreground">
											{part.label}
										</Text>
										<View className="h-[24px] flex-row items-center gap-2">
											{plan.massName ? <Text className="text-[18px] text-rubric">{plan.massName}</Text> : null}
											{plan.massName && step.totalPages > 1 ? (
												<Text className="text-[18px] text-muted-foreground">·</Text>
											) : null}
											{step.totalPages > 1 ? (
												<Text className="text-[18px] text-muted-foreground">
													Page {step.pageIndex + 1} of {step.totalPages}
												</Text>
											) : null}
										</View>
									</View>
									{step.lines.length > 0 ? (
										<MissalBlock lines={step.lines} withInitial={step.pageIndex === 0} />
									) : (
										<Text className="text-[21px] text-muted-foreground">
											This part is not printed in {lang === 'la' ? 'Latin' : 'English'}.
										</Text>
									)}
								</>
							) : (
								<View className="gap-3">
									<Text className="font-heading text-[36px] leading-[40px] text-foreground">Mass of the Day</Text>
									<Text className="text-[21px] leading-[31px] text-foreground">
										The Missal texts for this day are not bundled in Oremus yet.
									</Text>
									<Text className="text-[18px] leading-[26px] text-muted-foreground">
										Where Divinum Officium gives another feast’s Mass than the Ordo’s, Oremus leaves it out rather than
										show the wrong one.
									</Text>
								</View>
							)}
						</View>
					</View>

					<GoldRule />

					{/* One-thumb TV remote rail with overscan safe margin */}
					<SpatialNavigationView direction="horizontal">
						<View className="w-full flex-row items-center px-9 py-3">
							<View className="flex-1 items-start">
								{plan ? (
									<Button variant="ghost" onPress={goPrev} accessibilityLabel={stepIndex === 0 ? 'Back to Today' : 'Previous page'}>
										<PixelIcon name="left" className="bg-muted-foreground" scale={2} />
										<Text className="text-[18px] text-muted-foreground">{stepIndex === 0 ? 'Today' : 'Previous'}</Text>
									</Button>
								) : null}
							</View>

							<View className="shrink-0">
								<Button variant="default" defaultFocus onPress={plan ? goNext : onBackToToday} accessibilityLabel={primaryLabel}>
									{plan ? null : <PixelIcon name="left" className="bg-primary-foreground" scale={2} />}
									<Text className="text-[20px] text-primary-foreground">{primaryLabel}</Text>
									{plan ? <PixelIcon name="right" className="bg-primary-foreground" scale={2} /> : null}
								</Button>
							</View>

							<View className="flex-1 items-end">
								{canSkipPart && nextPart ? (
									<Button
										variant="ghost"
										onPress={() => plan && jumpToStep(plan.partStartIndex[nextPart.id])}
										accessibilityLabel={`Skip to ${nextPart.label}`}
									>
										<Text className="text-[18px] text-muted-foreground">Skip: {nextPart.label}</Text>
										<PixelIcon name="right" className="bg-muted-foreground" scale={2} />
									</Button>
								) : null}
							</View>
						</View>
					</SpatialNavigationView>
				</SpatialNavigationView>

				{/* Parts & Options, inheriting Evening/Day paper tokens, with full LRUD spatial navigation */}
				{plan && step ? (
					<TVDialog open={menuOpen} onOpenChange={setMenuOpen} backdrop="paper">
						<SpatialNavigationView direction="vertical" style={{ flex: 1, justifyContent: 'space-between' }}>
							<SpatialNavigationView direction="horizontal">
								<View className="w-full flex-row items-center justify-between gap-4">
									<Text className="font-heading text-[34px] text-foreground">Parts of the Mass & Options</Text>
									<Button variant="outline" size="sm" label="Close" onPress={() => setMenuOpen(false)} />
								</View>
							</SpatialNavigationView>

							<View className="w-full gap-3 border-y border-border py-3.5">
								<SpatialNavigationView direction="horizontal">
									<View className="w-full flex-row items-center gap-12">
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

								{massOptions ? (
									<SpatialNavigationView direction="horizontal">
										<View className="w-full flex-row items-center gap-3 border-t border-border pt-3">
											<Text className="text-[17px] text-muted-foreground">Mass</Text>
											<ToggleGroup
												options={massOptions}
												value={String(plan.massIndex)}
												onValueChange={(next) => {
													setMassChoice(Number(next));
													setPos({ partIndex: 0, pageIndex: 0 });
												}}
												compact
												accessibilityLabel="Which Mass of the day"
											/>
										</View>
									</SpatialNavigationView>
								) : null}
							</View>

							{/* Every part of the Mass; Select jumps straight to it */}
							<SpatialNavigationView direction="horizontal" style={{ flex: 1, paddingTop: 12 }}>
								<View className="flex-1 flex-row gap-9">
									{partColumns(plan.parts).map((group, gi) => (
										<SpatialNavigationView key={gi} direction="vertical" style={{ flex: 1 }}>
											<View className="flex-1 gap-1">
												<Text className="mb-1 h-[24px] pl-3.5 text-[18px] text-rubric">{group.title}</Text>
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
															accessibilityLabel={`${item.label}${here ? ', current part' : done ? ', done' : ''}`}
														>
															<View className="flex-row items-center gap-2">
																{here && <PixelIcon name="right" className="bg-primary-foreground" scale={1} />}
																<Text
																	numberOfLines={1}
																	className={cn('text-[19px]', here ? 'text-primary-foreground' : 'text-foreground')}
																>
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
				) : null}
			</PaperBackground>
		</SpatialNavigationRoot>
	);
}
