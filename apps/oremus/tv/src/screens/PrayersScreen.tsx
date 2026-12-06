import { useIsFocused } from '@react-navigation/native';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { SpatialNavigationRoot, SpatialNavigationView } from 'react-tv-space-navigation';
import {
	PRAYER_CATEGORIES,
	prayerStanzas,
	prayersForSeason,
	prayersInCategory,
	type FamilyPrayer,
	type PrayerCategory
} from '@oremus/content/prayers';
import type { Lang } from '@oremus/content/rosary';
import type { Day } from '@oremus/content/schema';
import { DropCapText } from '../components/DropCapText';
import { Frame } from '../components/Frame';
import { PaperBackground } from '../components/Paper';
import { PixelIcon } from '../components/PixelIcon';
import { TVHeader, type TVSection } from '../components/TVHeader';
import { Button } from '../components/ui/button';
import { TVDialog } from '../components/ui/dialog';
import { GoldRule, Separator } from '../components/ui/separator';
import { Text } from '../components/ui/text';
import { ToggleGroup, type ToggleOption } from '../components/ui/toggle-group';
import { prayerMediaUri } from '../content';
import { subscribeBack } from '../lib/remote';
import { cn } from '../lib/utils';
import { paginatePrayerText } from '../pagination';
import type { Mode } from '../theme';

export interface PrayersScreenProps {
	/** Liturgical season code from Today (replaces The Angelus with Regina Caeli in Eastertide). */
	season: string;
	/** The open day's liturgical colour, for the shared ribbon. */
	dayColor: Day['color'];
	onBack: () => void;
	onNavigate: (section: TVSection) => void;
	mode: Mode;
	onToggleMode: () => void;
}

const LANG_OPTIONS: ToggleOption<Lang>[] = [
	{ value: 'en', label: 'English' },
	{ value: 'la', label: 'Latin' }
];

const CATEGORY_OPTIONS: ToggleOption<'all' | PrayerCategory>[] = PRAYER_CATEGORIES.map((c) => ({
	value: c.id,
	label: c.label
}));

const GRID_COLS = 5;

/** "Artist · Title (where it is kept)" split into its parts for the frame caption and full-screen art view. */
function splitCredit(credit: string): { by: string; work: string; kept?: string } {
	const [by = '', ...rest] = credit.split(' · ');
	const tail = rest.join(' · ');
	const m = /^(.*?)\s*\(([^)]+)\)$/.exec(tail);
	return m ? { by, work: m[1], kept: m[2] } : { by, work: tail || credit };
}

/** Renders one stanza from `@oremus/content/prayers`'s shared parser with ℣./℟. markers and optional gilded initial. */
function PrayerStanza({ stanza, dropCap }: { stanza: string; dropCap: boolean }) {
	const parsed = prayerStanzas(stanza)[0] ?? [];
	const plainOnly = parsed.every((line) => line.kind === 'text');

	if (dropCap && plainOnly) {
		return <DropCapText text={stanza} className="text-[21px] leading-[31px]" />;
	}

	return (
		<View className="gap-1">
			{parsed.map((line, i) => {
				if (line.kind === 'versicle') {
					return (
						<Text key={i} className="text-[21px] leading-[30px] text-foreground">
							<Text className="text-rubric">℣. </Text>
							{line.text}
						</Text>
					);
				}
				if (line.kind === 'response') {
					return (
						<Text key={i} className="text-[21px] leading-[30px] text-foreground">
							<Text className="text-rubric">℟. </Text>
							{line.text}
						</Text>
					);
				}
				if (line.kind === 'label') {
					return (
						<Text key={i} className="text-[19px] leading-[27px] text-rubric">
							{line.text}
						</Text>
					);
				}
				return (
					<Text key={i} className="text-[21px] leading-[30px] text-foreground">
						{line.text}
					</Text>
				);
			})}
		</View>
	);
}

export function PrayersScreen({ season, dayColor, onBack, onNavigate, mode, onToggleMode }: PrayersScreenProps) {
	const isScreenFocused = useIsFocused();
	const seasonPrayers = useMemo(() => prayersForSeason(season), [season]);

	const [category, setCategory] = useState<'all' | PrayerCategory>('all');
	const [prayerId, setPrayerId] = useState<string>(seasonPrayers[0].id);
	const [lang, setLang] = useState<Lang>('en');
	const [page, setPage] = useState(0);
	const [listOpen, setListOpen] = useState(false);
	const [artOpen, setArtOpen] = useState(false);

	const visiblePrayers = useMemo(() => prayersInCategory(seasonPrayers, category), [seasonPrayers, category]);
	const activeIdx = Math.max(
		0,
		visiblePrayers.findIndex((p) => p.id === prayerId)
	);
	const active: FamilyPrayer = visiblePrayers[activeIdx] ?? visiblePrayers[0] ?? seasonPrayers[0];

	const reservedRows = (active.seasonNote ? 1 : 0) + (active.note.length > 56 ? 1 : 0);
	const pages = useMemo(() => paginatePrayerText(active[lang], { reservedRows }), [active, lang, reservedRows]);
	const clampedPage = Math.min(page, Math.max(0, pages.length - 1));
	const currentStanzas = pages[clampedPage] ?? [];

	const prevPrayer = visiblePrayers[(activeIdx - 1 + visiblePrayers.length) % visiblePrayers.length];
	const nextPrayer = visiblePrayers[(activeIdx + 1) % visiblePrayers.length];
	const credit = splitCredit(active.artCredit);
	const filterLabel =
		category === 'all'
			? PRAYER_CATEGORIES.find((c) => c.id === active.category)?.label ?? 'Daily & Family'
			: PRAYER_CATEGORIES.find((c) => c.id === category)?.label ?? 'All';
	const pickerButtonLabel =
		category === 'all' ? `All ${seasonPrayers.length} Prayers` : `${filterLabel} · ${visiblePrayers.length}`;

	// Back steps back a page, otherwise returns to Today (dialogs claim Back themselves while open).
	useEffect(() => {
		if (!isScreenFocused) return;
		return subscribeBack(() => {
			if (artOpen || listOpen) return false;
			if (clampedPage > 0) {
				setPage((p) => Math.max(0, p - 1));
				return true;
			}
			onBack();
			return true;
		});
	}, [isScreenFocused, artOpen, listOpen, clampedPage, onBack]);

	const selectPrayer = (id: string) => {
		setPrayerId(id);
		setPage(0);
	};

	const handlePrev = () => {
		if (clampedPage > 0) setPage(clampedPage - 1);
		else selectPrayer(prevPrayer.id);
	};

	const handleNext = () => {
		if (clampedPage < pages.length - 1) setPage(clampedPage + 1);
		else selectPrayer(nextPrayer.id);
	};

	const handleCategoryChange = (nextCat: 'all' | PrayerCategory) => {
		setCategory(nextCat);
		const filtered = prayersInCategory(seasonPrayers, nextCat);
		if (!filtered.some((p) => p.id === prayerId) && filtered[0]) {
			setPrayerId(filtered[0].id);
			setPage(0);
		}
	};

	const gridRows = Math.ceil(visiblePrayers.length / GRID_COLS);

	return (
		<SpatialNavigationRoot isActive={isScreenFocused}>
			<PaperBackground>
				<SpatialNavigationView direction="vertical" style={{ flex: 1 }}>
					<TVHeader active="Prayers" ribbonColor={dayColor} onNavigate={onNavigate} mode={mode} onToggleMode={onToggleMode} />

					<SpatialNavigationView direction="horizontal" style={{ flex: 1 }}>
						<View className="min-h-0 flex-1 flex-row gap-11 px-11 py-4">
							{/* Left: the prayer's painting in its gilded frame */}
							<View className="h-full w-[42%] gap-2">
								<View className="min-h-0 flex-1">
									<Frame
										uri={prayerMediaUri(active.art)}
										width={active.w}
										height={active.h}
										title={credit.work}
										subtitle={credit.by}
										onPress={() => setArtOpen(true)}
									/>
								</View>
								<View className="items-center pt-0.5">
									<Text className="text-[16px] text-muted-foreground">
										{activeIdx + 1} of {visiblePrayers.length} · {filterLabel}
										{pages.length > 1 ? ` · Page ${clampedPage + 1} of ${pages.length}` : ''}
									</Text>
								</View>
							</View>

							{/* Right: fixed 44px muted first line (matching Today) + 40px title + paginated prayer text */}
							<SpatialNavigationView direction="vertical" style={{ flex: 1 }}>
								<View className="flex-1 justify-start gap-3 overflow-hidden pr-2">
									<SpatialNavigationView direction="horizontal">
										<View className="h-[44px] w-full flex-row items-center justify-between gap-3">
											<Text numberOfLines={1} className="flex-1 text-[18px] text-muted-foreground">
												{active.when}
											</Text>
											<ToggleGroup
												compact
												options={LANG_OPTIONS}
												value={lang}
												onValueChange={(next) => {
													setLang(next);
													setPage(0);
												}}
												accessibilityLabel="Prayer language"
											/>
										</View>
									</SpatialNavigationView>

									<View className="-mt-1.5 gap-1">
										<Text numberOfLines={2} className="font-heading text-[40px] leading-[44px] text-foreground">
											{active.title}
										</Text>
										{active.seasonNote ? (
											<Text className="text-[16px] text-rubric">{active.seasonNote}</Text>
										) : null}
									</View>

									<Text className="text-[18px] leading-[25px] text-muted-foreground">{active.note}</Text>

									<Separator />

									<View className="gap-3 pt-0.5">
										{currentStanzas.map((stanza, idx) => (
											<PrayerStanza
												key={`${active.id}-${lang}-${clampedPage}-${idx}`}
												stanza={stanza}
												dropCap={clampedPage === 0 && idx === 0}
											/>
										))}
									</View>
								</View>
							</SpatialNavigationView>
						</View>
					</SpatialNavigationView>

					<GoldRule />

					{/* Bottom rail: Previous, primary Next (page or prayer), and honest filter/list button */}
					<SpatialNavigationView direction="horizontal">
						<View className="w-full flex-row items-center px-9 py-3">
							<View className="flex-1 items-start">
								<Button
									variant="ghost"
									onPress={handlePrev}
									accessibilityLabel={
										clampedPage > 0
											? `Previous page: Page ${clampedPage} of ${pages.length}`
											: `Previous prayer: ${prevPrayer.title}`
									}
								>
									<PixelIcon name="left" className="bg-muted-foreground" scale={2} />
									<Text numberOfLines={1} className="max-w-[240px] text-[18px] text-muted-foreground">
										{clampedPage > 0 ? `Page ${clampedPage} of ${pages.length}` : prevPrayer.title}
									</Text>
								</Button>
							</View>

							<View className="shrink-0">
								<Button
									variant="default"
									defaultFocus
									onPress={handleNext}
									accessibilityLabel={
										clampedPage < pages.length - 1
											? `Next page: Page ${clampedPage + 2} of ${pages.length}`
											: `Next prayer: ${nextPrayer.title}`
									}
								>
									<Text numberOfLines={1} className="max-w-[460px] text-[20px] text-primary-foreground">
										{clampedPage < pages.length - 1
											? `Page ${clampedPage + 2} of ${pages.length}`
											: `Next: ${nextPrayer.title}`}
									</Text>
									<PixelIcon name="right" className="bg-primary-foreground" scale={2} />
								</Button>
							</View>

							<View className="flex-1 items-end">
								<Button
									variant="ghost"
									onPress={() => setListOpen(true)}
									accessibilityLabel={`Choose from prayers (${pickerButtonLabel})`}
								>
									<PixelIcon name="menu" className="bg-muted-foreground" scale={2} />
									<Text className="text-[18px] text-muted-foreground">{pickerButtonLabel}</Text>
								</Button>
							</View>
						</View>
					</SpatialNavigationView>
				</SpatialNavigationView>

				{/* Prayers picker dialog: accessible TVDialog title + Close, category filter on its own row, 5-column grid */}
				<TVDialog
					open={listOpen}
					onOpenChange={setListOpen}
					backdrop="paper"
					title={`Family Prayers · ${visiblePrayers.length}`}
					headerRight={<Button variant="outline" size="sm" label="Close" onPress={() => setListOpen(false)} />}
				>
					<View className="items-start pb-3">
						<ToggleGroup
							compact
							options={CATEGORY_OPTIONS}
							value={category}
							onValueChange={handleCategoryChange}
							accessibilityLabel="Prayer category"
						/>
					</View>

					<GoldRule />

					<SpatialNavigationView direction="vertical" alignInGrid>
						<View className="gap-2 pt-3.5">
							{Array.from({ length: gridRows }, (_, row) => (
								<SpatialNavigationView key={row} direction="horizontal">
									<View className="w-full flex-row gap-2.5">
										{visiblePrayers.slice(row * GRID_COLS, (row + 1) * GRID_COLS).map((p) => {
											const here = p.id === active.id;
											return (
												<View key={p.id} className="flex-1">
													<Button
														variant={here ? 'default' : 'outline'}
														size="sm"
														defaultFocus={here}
														onPress={() => {
															selectPrayer(p.id);
															setListOpen(false);
														}}
														accessibilityLabel={`${p.title}, ${p.when}${here ? ', open now' : ''}`}
														className="h-[88px] w-full items-start justify-start"
													>
														{here ? (
															<View className="pt-1">
																<PixelIcon name="right" className="bg-primary-foreground" scale={2} />
															</View>
														) : null}
														<View className="flex-1 gap-1">
															<Text
																numberOfLines={2}
																className={cn(
																	'text-[18px] leading-[22px]',
																	here ? 'text-primary-foreground' : 'text-foreground'
																)}
															>
																{p.title}
															</Text>
															<Text
																numberOfLines={1}
																className={cn(
																	'text-[14px]',
																	here ? 'text-primary-foreground/85' : 'text-muted-foreground'
																)}
															>
																{p.when}
															</Text>
														</View>
													</Button>
												</View>
											);
										})}
										{Array.from({
											length: Math.max(0, GRID_COLS - visiblePrayers.slice(row * GRID_COLS, (row + 1) * GRID_COLS).length)
										}).map((_, filler) => (
											<View key={`empty-${filler}`} className="flex-1" />
										))}
									</View>
								</SpatialNavigationView>
							))}
						</View>
					</SpatialNavigationView>
				</TVDialog>

				{/* Full-screen art view */}
				<TVDialog
					open={artOpen}
					onOpenChange={setArtOpen}
					backdrop="dark"
					contentClassName="flex-row items-center gap-9 px-10 py-8"
				>
					<View className="h-full min-h-0 flex-1">
						<Frame uri={prayerMediaUri(active.art)} width={active.w} height={active.h} title={credit.work} subtitle={credit.by} />
					</View>
					<View className="w-[410px] justify-center gap-5">
						<View className="gap-3">
							<Text className="font-heading text-[34px] leading-[38px] text-foreground">{credit.work}</Text>
							{credit.by ? <Text className="text-[18px] text-muted-foreground">{credit.by}</Text> : null}
							{credit.kept ? <Text className="text-[16px] text-muted-foreground">{credit.kept}</Text> : null}
							<Text className="mt-1 text-[18px] text-rubric">
								{active.title} · {active.when}
							</Text>
							<View className="mt-1 gap-2.5">
								<Separator />
								<Text className="text-[19px] leading-[28px] text-foreground">{active.note}</Text>
								<Separator />
							</View>
						</View>
						<View className="items-start">
							<Button variant="default" defaultFocus label="Close" onPress={() => setArtOpen(false)} />
						</View>
					</View>
				</TVDialog>
			</PaperBackground>
		</SpatialNavigationRoot>
	);
}
