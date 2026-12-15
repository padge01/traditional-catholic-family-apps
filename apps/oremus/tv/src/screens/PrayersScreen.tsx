import { useScreenFocus } from '../components/ChantContext';
import { deliveredPrayer } from '../lib/bundled-assets';
import { useEffect, useMemo, useState } from 'react';
import { Image, View } from 'react-native';
import {
	DefaultFocus,
	SpatialNavigationFocusableView,
	SpatialNavigationRoot,
	SpatialNavigationView
} from 'react-tv-space-navigation';
import {
	PRAYER_CATEGORIES,
	prayerReading,
	prayerStanzas,
	prayersForSeason,
	prayersInCategory,
	type FamilyPrayer,
	type PrayerCategory,
	type PrayerLanguage
} from '@oremus/content/prayers';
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
import { PrayerSoundButton } from '../components/PrayerSoundButton';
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

const CATEGORY_OPTIONS: ToggleOption<'all' | PrayerCategory>[] = PRAYER_CATEGORIES.map((c) => ({
	value: c.id,
	label: c.label
}));

const GRID_COLS = 5;
const GRID_ROWS = 2;
const CARDS_PER_PAGE = GRID_COLS * GRID_ROWS;

/** "Artist · Title (where it is kept)" split into its parts for the frame caption and full-screen art view. */
function splitCredit(credit: string): { by: string; work: string; kept?: string } {
	const [by = '', ...rest] = credit.split(' · ');
	const tail = rest.join(' · ');
	const m = /^(.*?)\s*\(([^)]+)\)$/.exec(tail);
	return m ? { by, work: m[1], kept: m[2] } : { by, work: tail || credit };
}

/** Framed picture card for the 5×2 TV Prayers browser: big 4:3 painting + title + occasion, gold ring on focus. */
function PrayerCard({
	prayer,
	defaultFocus,
	onPress
}: {
	prayer: FamilyPrayer;
	defaultFocus?: boolean;
	onPress: () => void;
}) {
	const node = (
		<SpatialNavigationFocusableView
			onSelect={onPress}
			viewProps={{ accessibilityLabel: `${prayer.title}, ${prayer.when}` }}
		>
			{({ isFocused }) => (
				<View
					className={cn(
						'rounded-[8px] border-2 p-[2px]',
						isFocused ? 'border-ring' : 'border-transparent'
					)}
				>
					<View
						className={cn(
							'h-[262px] overflow-hidden rounded-[6px] border p-2',
							isFocused ? 'border-gold bg-focus-bg' : 'border-border bg-card'
						)}
					>
						<View className="h-[158px] w-full overflow-hidden rounded-[3px] border border-gold/60 bg-background">
							<Image
								source={{ uri: prayerMediaUri(prayer.art) }}
								resizeMode="cover"
								style={{ width: '100%', height: '100%' }}
								accessibilityLabel={prayer.title}
							/>
						</View>
						<View className="flex-1 justify-start gap-1 pt-2 px-0.5">
							<Text numberOfLines={2} className="font-heading text-[22px] leading-[24px] text-foreground">
								{prayer.title}
							</Text>
							<Text numberOfLines={1} className="text-[14px] text-muted-foreground">
								{prayer.when}
							</Text>
						</View>
					</View>
				</View>
			)}
		</SpatialNavigationFocusableView>
	);

	return defaultFocus ? <DefaultFocus>{node}</DefaultFocus> : node;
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
	const isScreenFocused = useScreenFocus();
	const seasonPrayers = useMemo(() => prayersForSeason(season).map(deliveredPrayer), [season]);

	const [category, setCategory] = useState<'all' | PrayerCategory>('all');
	const [browsePage, setBrowsePage] = useState(0);
	const [openId, setOpenId] = useState<string | null>(null);
	const [lastFocusedId, setLastFocusedId] = useState<string>(seasonPrayers[0].id);
	const [lang, setLang] = useState<PrayerLanguage>('en');
	const [readingPage, setReadingPage] = useState(0);
	const [artOpen, setArtOpen] = useState(false);

	const visiblePrayers = useMemo(() => prayersInCategory(seasonPrayers, category), [seasonPrayers, category]);
	const totalBrowsePages = Math.max(1, Math.ceil(visiblePrayers.length / CARDS_PER_PAGE));
	const clampedBrowsePage = Math.min(browsePage, totalBrowsePages - 1);
	const pageCards = visiblePrayers.slice(
		clampedBrowsePage * CARDS_PER_PAGE,
		(clampedBrowsePage + 1) * CARDS_PER_PAGE
	);

	const activeIdx = openId ? visiblePrayers.findIndex((p) => p.id === openId) : -1;
	const active: FamilyPrayer | null = activeIdx >= 0 ? visiblePrayers[activeIdx] : null;

	const reading = active && prayerReading(active, lang);
	const note = reading?.irish ? `Irish form · ${reading.irish.citation} · Old spelling` : reading?.notice ?? active?.note;
	const reservedRows = active ? (active.seasonNote ? 1 : 0) + (note && note.length > 80 ? 1 : 0) + (active.sound ? 1 : 0) : 0;
	const text = reading?.text;
	const pages = useMemo(
		() => (text ? paginatePrayerText(text, { reservedRows, maxRows: 11, rowChars: 60, stanzaGap: 0.35 }) : []),
		[text, reservedRows]
	);
	const clampedReadingPage = Math.min(readingPage, Math.max(0, pages.length - 1));
	const currentStanzas = pages[clampedReadingPage] ?? [];

	const nextPrayer = active ? visiblePrayers[(activeIdx + 1) % visiblePrayers.length] : null;
	const filterLabel =
		category === 'all'
			? active
				? PRAYER_CATEGORIES.find((c) => c.id === active.category)?.label ?? 'Daily & Family'
				: 'All'
			: PRAYER_CATEGORIES.find((c) => c.id === category)?.label ?? 'All';

	const openPrayer = (id: string) => {
		setOpenId(id);
		setLastFocusedId(id);
		setReadingPage(0);
		setArtOpen(false);
	};

	const closePrayer = () => {
		if (active) {
			setLastFocusedId(active.id);
			const idx = visiblePrayers.findIndex((p) => p.id === active.id);
			if (idx >= 0) setBrowsePage(Math.floor(idx / CARDS_PER_PAGE));
		}
		setOpenId(null);
		setReadingPage(0);
	};

	// Back: closes full-screen art (handled by TVDialog), steps back a page, returns from a prayer to the picture
	// browser, or from the picture browser returns to Today.
	useEffect(() => {
		if (!isScreenFocused) return;
		return subscribeBack(() => {
			if (artOpen) return false;
			if (active) {
				if (clampedReadingPage > 0) {
					setReadingPage((p) => Math.max(0, p - 1));
					return true;
				}
				closePrayer();
				return true;
			}
			if (clampedBrowsePage > 0) {
				setBrowsePage((p) => Math.max(0, p - 1));
				return true;
			}
			onBack();
			return true;
		});
	}, [isScreenFocused, artOpen, active, clampedReadingPage, clampedBrowsePage, visiblePrayers, onBack]);

	const handleCategoryChange = (nextCat: 'all' | PrayerCategory) => {
		setCategory(nextCat);
		setBrowsePage(0);
		const filtered = prayersInCategory(seasonPrayers, nextCat);
		if (filtered[0]) setLastFocusedId(filtered[0].id);
	};

	// ——— Browse View: Normal TVHeader + category filter + 5×2 framed painting cards ———
	if (!active || !reading) {
		const focusTargetId = pageCards.some((p) => p.id === lastFocusedId) ? lastFocusedId : pageCards[0]?.id;
		const rows = Math.ceil(pageCards.length / GRID_COLS);

		return (
			<SpatialNavigationRoot isActive={isScreenFocused}>
				<PaperBackground>
					<SpatialNavigationView direction="vertical" style={{ flex: 1 }}>
						<TVHeader
							active="Prayers"
							ribbonColor={dayColor}
							onNavigate={onNavigate}
							mode={mode}
							onToggleMode={onToggleMode}
						/>

						{/* Category bar + page switcher on one calm row, indented past the hanging ribbon (pl-[76px]) */}
						<SpatialNavigationView direction="horizontal">
							<View className="w-full flex-row items-center justify-between gap-4 pl-[76px] pr-11 pt-3 pb-2">
								<ToggleGroup
									compact
									options={CATEGORY_OPTIONS}
									value={category}
									onValueChange={handleCategoryChange}
									accessibilityLabel="Prayer category"
								/>

								<View className="flex-row items-center gap-2">
									{totalBrowsePages > 1 ? (
										<>
											<Text className="mr-1 text-[16px] text-muted-foreground">
												Page {clampedBrowsePage + 1} of {totalBrowsePages}
											</Text>
											<Button
												variant="outline"
												size="sm"
												disabled={clampedBrowsePage === 0}
												onPress={() => setBrowsePage((p) => Math.max(0, p - 1))}
												accessibilityLabel="Previous page of prayers"
											>
												<PixelIcon name="left" className="bg-foreground" scale={1} />
												<Text className="text-[16px] text-foreground">Prev</Text>
											</Button>
											<Button
												variant="outline"
												size="sm"
												disabled={clampedBrowsePage >= totalBrowsePages - 1}
												onPress={() => setBrowsePage((p) => Math.min(totalBrowsePages - 1, p + 1))}
												accessibilityLabel="Next page of prayers"
											>
												<Text className="text-[16px] text-foreground">Next</Text>
												<PixelIcon name="right" className="bg-foreground" scale={1} />
											</Button>
										</>
									) : (
										<Text className="text-[16px] text-muted-foreground">
											{visiblePrayers.length} {visiblePrayers.length === 1 ? 'prayer' : 'prayers'}
										</Text>
									)}
								</View>
							</View>
						</SpatialNavigationView>

						{/* 5×2 picture-card grid: big 4:3 paintings readable from across the room, zero scrolling */}
						<SpatialNavigationView direction="vertical" alignInGrid style={{ flex: 1 }}>
							<View className="flex-1 justify-start gap-3 px-11 pt-1 pb-4">
								{Array.from({ length: rows }, (_, row) => {
									const slice = pageCards.slice(row * GRID_COLS, (row + 1) * GRID_COLS);
									return (
										<SpatialNavigationView key={`${category}-${clampedBrowsePage}-${row}`} direction="horizontal">
											<View className="w-full flex-row gap-3">
												{slice.map((prayer) => (
													<View key={prayer.id} className="flex-1">
														<PrayerCard
															prayer={prayer}
															defaultFocus={prayer.id === focusTargetId}
															onPress={() => openPrayer(prayer.id)}
														/>
													</View>
												))}
												{Array.from({ length: Math.max(0, GRID_COLS - slice.length) }).map((_, filler) => (
													<View key={`empty-${filler}`} className="flex-1" />
												))}
											</View>
										</SpatialNavigationView>
									);
								})}
							</View>
						</SpatialNavigationView>
					</SpatialNavigationView>
				</PaperBackground>
			</SpatialNavigationRoot>
		);
	}

	// ——— Open Prayer View: Same TVHeader + painting on left + paginated text on right ———
	const credit = splitCredit(active.artCredit);

	const handleNext = () => {
		if (clampedReadingPage < pages.length - 1) setReadingPage(clampedReadingPage + 1);
		else if (nextPrayer) openPrayer(nextPrayer.id);
	};

	return (
		<SpatialNavigationRoot isActive={isScreenFocused}>
			<PaperBackground>
				<SpatialNavigationView direction="vertical" style={{ flex: 1 }}>
					<TVHeader
						active="Prayers"
						ribbonColor={dayColor}
						onNavigate={(to) => {
							if (to === 'Prayers') closePrayer();
							else onNavigate(to);
						}}
						mode={mode}
						onToggleMode={onToggleMode}
					/>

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
										{pages.length > 1 ? ` · Page ${clampedReadingPage + 1} of ${pages.length}` : ''}
									</Text>
								</View>
							</View>

							{/* Right: fixed 44px muted first line + 40px title + paginated prayer text */}
							<SpatialNavigationView direction="vertical" style={{ flex: 1 }}>
								<View className="flex-1 justify-start gap-3 overflow-hidden pr-2">
									<SpatialNavigationView direction="horizontal">
										<View className="h-[44px] w-full flex-row items-center justify-between gap-3">
											<Text numberOfLines={1} className="flex-1 text-[18px] text-muted-foreground">
												{active.when}
											</Text>
											<ToggleGroup
												compact
												options={reading.options}
												value={reading.language}
												onValueChange={(next) => {
													setLang(next);
													setReadingPage(0);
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

									<Text className="text-[18px] leading-[25px] text-muted-foreground">{note}</Text>

									{active.sound ? (
										<View className="flex-row items-center gap-4">
											<PrayerSoundButton key={active.id} sound={active.sound} />
											<Text numberOfLines={2} className="flex-1 text-[14px] leading-[18px] text-muted-foreground">
												{active.sound.credit}
											</Text>
										</View>
									) : null}

									<Separator />

									<View className="gap-3 pt-0.5">
										{currentStanzas.map((stanza, idx) => (
											<PrayerStanza
												key={`${active.id}-${lang}-${clampedReadingPage}-${idx}`}
												stanza={stanza}
												dropCap={clampedReadingPage === 0 && idx === 0}
											/>
										))}
									</View>
								</View>
							</SpatialNavigationView>
						</View>
					</SpatialNavigationView>

					<GoldRule />

					{/* Bottom rail, as on the Rosary: Previous (a page back, or back to all prayers, like the remote's Back
					    button), the primary Next (page or prayer), and Skip ahead to the next prayer. */}
					<SpatialNavigationView direction="horizontal">
						<View className="w-full flex-row items-center px-9 py-3">
							<View className="flex-1 items-start">
								<Button
									variant="ghost"
									onPress={clampedReadingPage > 0 ? () => setReadingPage(clampedReadingPage - 1) : closePrayer}
									accessibilityLabel={clampedReadingPage > 0 ? `Previous page: Page ${clampedReadingPage} of ${pages.length}` : 'Back to all prayers'}
								>
									<PixelIcon name="left" className="bg-muted-foreground" scale={2} />
									<Text className="text-[18px] text-muted-foreground">
										{clampedReadingPage > 0 ? 'Previous' : category === 'all' ? 'All Prayers' : filterLabel}
									</Text>
								</Button>
							</View>

							<View className="shrink-0">
								<Button
									variant="default"
									defaultFocus
									onPress={handleNext}
									accessibilityLabel={
										clampedReadingPage < pages.length - 1
											? `Next page: Page ${clampedReadingPage + 2} of ${pages.length}`
											: `Next prayer: ${nextPrayer?.title ?? ''}`
									}
								>
									<Text numberOfLines={1} className="max-w-[460px] text-[20px] text-primary-foreground">
										{clampedReadingPage < pages.length - 1
											? `Page ${clampedReadingPage + 2} of ${pages.length}`
											: `Next: ${nextPrayer?.title ?? ''}`}
									</Text>
									<PixelIcon name="right" className="bg-primary-foreground" scale={2} />
								</Button>
							</View>

							<View className="flex-1 items-end">
								{clampedReadingPage < pages.length - 1 && nextPrayer ? (
									<Button variant="ghost" onPress={() => openPrayer(nextPrayer.id)} accessibilityLabel={`Skip to ${nextPrayer.title}`}>
										<Text numberOfLines={1} className="max-w-[300px] text-[18px] text-muted-foreground">
											Skip: {nextPrayer.title}
										</Text>
										<PixelIcon name="right" className="bg-muted-foreground" scale={2} />
									</Button>
								) : null}
							</View>
						</View>
					</SpatialNavigationView>
				</SpatialNavigationView>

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
