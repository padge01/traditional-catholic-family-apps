import { useScreenFocus } from '../components/ChantContext';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { SpatialNavigationNode, SpatialNavigationRoot, SpatialNavigationView, type SpatialNavigationNodeRef } from 'react-tv-space-navigation';
import { jesseDayForDate } from '@oremus/content/jesse-tree';
import { COLORS, RANKS, feastName, mysteriesFor, plain, seasonLabel } from '@oremus/content/liturgy';
import { DropCapText } from '../components/DropCapText';
import { TVStatus } from '../components/TVStatus';
import { todayQuery } from '../data';
import { Frame } from '../components/Frame';
import { MissalBlock } from '../components/MissalBlock';
import { PaperBackground } from '../components/Paper';
import { PixelIcon } from '../components/PixelIcon';
import { TVHeader, type TVSection } from '../components/TVHeader';
import { Button } from '../components/ui/button';
import { TVDialog } from '../components/ui/dialog';
import { GoldRule, Separator } from '../components/ui/separator';
import { Text } from '../components/ui/text';
import { ToggleGroup } from '../components/ui/toggle-group';
import {
	FIRST_ISO,
	LAST_ISO,
	dayMediaUri,
	formatLongDate,
	shiftIso
} from '../content';
import { focusOnEntry } from '../lib/focus';
import { subscribeBack } from '../lib/remote';
import { paginateMissalLines } from '../pagination';
import { LITURGICAL_SWATCH, type Mode } from '../theme';

const READING_TABS: { value: 'story' | 'gospel'; label: string }[] = [
	{ value: 'story', label: 'Story' },
	{ value: 'gospel', label: 'Gospel' }
];

export interface TodayScreenProps {
	date: string;
	canGoToToday: boolean;
	onChangeDate: (iso: string | null) => void;
	onOpenRosary: () => void;
	onOpenJesseTree: () => void;
	onNavigate: (section: TVSection) => void;
	mode: Mode;
	onToggleMode: () => void;
}

export function TodayScreen({
	date: requestedDate,
	canGoToToday,
	onChangeDate,
	onOpenRosary,
	onOpenJesseTree,
	onNavigate,
	mode,
	onToggleMode
}: TodayScreenProps) {
	const isScreenFocused = useScreenFocus();
	const { data, isError, refetch } = useQuery({ ...todayQuery(requestedDate), placeholderData: keepPreviousData });
	const [tab, setTab] = useState<'story' | 'gospel'>('story');
	const [gospelPage, setGospelPage] = useState(0);
	const [artOpen, setArtOpen] = useState(false);
	const primaryCtaRef = useRef<SpatialNavigationNodeRef>(null);
	const prevPageRef = useRef<SpatialNavigationNodeRef>(null);
	const nextPageRef = useRef<SpatialNavigationNodeRef>(null);
	const readingRowRef = useRef<SpatialNavigationNodeRef>(null);
	const inPagerRef = useRef(false);
	const lastFocusedDateRef = useRef(requestedDate);
	const wasScreenFocusedRef = useRef(isScreenFocused);

	// A new day opens on its story, from the first page.
	useEffect(() => {
		setTab('story');
		setGospelPage(0);
		setArtOpen(false);
	}, [requestedDate]);

	// Returning to Today after picking another date (e.g. from Calendar) puts focus back on the main CTA.
	useEffect(() => {
		const returning = !wasScreenFocusedRef.current && isScreenFocused;
		wasScreenFocusedRef.current = isScreenFocused;
		if (returning && lastFocusedDateRef.current !== requestedDate) {
			primaryCtaRef.current?.focus();
		}
		if (isScreenFocused) lastFocusedDateRef.current = requestedDate;
	}, [isScreenFocused, requestedDate]);

	useEffect(() => {
		if (!isScreenFocused) return;
		return subscribeBack(() => {
			if (artOpen) return false;
			if (tab === 'gospel') {
				// The page buttons go with the Gospel, so focus goes back up to the Story and Gospel buttons first.
				if (inPagerRef.current) readingRowRef.current?.focus();
				setTab('story');
				return true;
			}
			return false;
		});
	}, [isScreenFocused, artOpen, tab]);

	// While another day loads, the one on screen stays; if it cannot load, say so rather than keep the old day.
	if (!data || (isError && data.day.date !== requestedDate)) {
		return <TVStatus failed={isError} onRetry={() => void refetch()} />;
	}
	const { day, art, story, next: nextDay, gospel, collect } = data;

	const date = day.date;
	const mysteries = mysteriesFor(date, day.season);
	const season = seasonLabel(day);
	const gospelPages = gospel ? paginateMissalLines(gospel.lines, 500) : [];
	const clampedGospelPage = Math.min(gospelPage, Math.max(0, gospelPages.length - 1));
	const onLastGospelPage = clampedGospelPage >= gospelPages.length - 1;

	const prevIso = shiftIso(date, -1);
	const nextIso = shiftIso(date, 1);
	const hasPrev = prevIso >= FIRST_ISO;
	const hasNext = nextIso <= LAST_ISO;
	const jesseDay = jesseDayForDate(date);
	const nextSwatch = nextDay ? LITURGICAL_SWATCH[nextDay.color] : null;
	const comms = day.commemorations.map(plain).filter((c) => !/^feria/i.test(c));

	return (
		<SpatialNavigationRoot isActive={isScreenFocused}>
			<PaperBackground>
				<SpatialNavigationView direction="vertical" style={{ flex: 1 }}>
					<TVHeader active="Today" ribbonColor={day.color} onNavigate={onNavigate} mode={mode} onToggleMode={onToggleMode} />

					{/* Main 2-column stage wrapped in a horizontal spatial view so Right from Painting reaches Story/Gospel */}
					<SpatialNavigationView direction="horizontal" style={{ flex: 1 }}>
						<View className="flex-1 flex-row gap-11 px-11 py-4">
							{/* Left column: Gilded framed art */}
							<View className="h-full w-[42%]">
								{art ? (
									<Frame
										uri={dayMediaUri(art.file)}
										width={art.w}
										height={art.h}
										title={art.title}
										subtitle={art.by}
										onPress={() => setArtOpen(true)}
									/>
								) : (
									<View className="flex-1 items-center justify-center border border-gold bg-card">
										<Text className="font-heading text-[32px] text-muted-foreground">{feastName(day)}</Text>
									</View>
								)}
							</View>

							{/* Right column: Feast details + Story / Gospel tabs + always-ordered pagination slot */}
							<SpatialNavigationView direction="vertical" style={{ flex: 1 }}>
								<View className="flex-1 justify-start gap-4 pr-2">
									{/* The date and season, one steady line; "Today" joins it only on another day, after the date, so the
									    line keeps its height and focus walks it in the order it is drawn. */}
									<SpatialNavigationView direction="horizontal">
										<View className="h-[44px] flex-row items-center gap-3">
											<Text numberOfLines={1} className="shrink text-[18px] text-muted-foreground">
												{formatLongDate(date)}
												{season ? ` · ${season}` : ''}
											</Text>
											{canGoToToday ? (
												<Button variant="outline" size="sm" label="Today" onPress={() => onChangeDate(null)} accessibilityLabel="Go to today" />
											) : null}
										</View>
									</SpatialNavigationView>

									<View className="-mt-2 gap-1.5">
										<Text numberOfLines={2} className="font-heading text-[40px] leading-[44px] text-foreground">
											{feastName(day)}
										</Text>
										<View className="flex-row flex-wrap items-center gap-2">
											<Text className="text-[18px] text-rubric">
												{RANKS[day.rank]} · {COLORS[day.color]}
											</Text>
											{day.holyDay && <Text className="text-[17px] text-rubric">· US Holy Day of Obligation</Text>}
											{day.abstinence && (
												<View className="flex-row items-center gap-1.5">
													<PixelIcon name="fish" className="bg-rubric" scale={2} />
													<Text className="text-[17px] text-rubric">Abstinence</Text>
												</View>
											)}
											{day.fast && <Text className="text-[17px] text-rubric">· Fast</Text>}
										</View>
										{comms.length > 0 ? (
											<Text numberOfLines={2} className="text-[16px] text-muted-foreground">
												Commemoration: {comms.join(' · ')}
											</Text>
										) : null}
									</View>

									<SpatialNavigationView ref={readingRowRef} direction="horizontal">
										<View className="flex-row items-center justify-between gap-3">
											<View className="flex-row items-center gap-3">
												{gospel ? (
													<ToggleGroup
														options={READING_TABS}
														value={tab}
														onValueChange={(next) => {
															setTab(next);
															setGospelPage(0);
														}}
														compact
														accessibilityLabel="Reading view"
													/>
												) : (
													<Text className="font-heading text-[24px] text-rubric">Today’s story</Text>
												)}

												{tab === 'gospel' && gospel ? (
													<Button
														variant="outline"
														size="sm"
														label="Mass propers"
														accessibilityLabel="Read the Mass propers"
														onPress={() => onNavigate('Mass')}
													/>
												) : jesseDay ? (
													<Button
														variant="outline"
														size="sm"
														onPress={onOpenJesseTree}
														accessibilityLabel={`Open Jesse Tree, Day ${jesseDay}`}
													>
														<PixelIcon name="tree" className="bg-rubric" scale={1} />
														<Text className="text-[17px] text-foreground">Jesse Tree · Day {jesseDay}</Text>
													</Button>
												) : null}
											</View>

											{tab === 'gospel' && gospelPages.length > 1 && (
												<Text className="text-[17px] text-muted-foreground">
													Page {clampedGospelPage + 1} of {gospelPages.length}
												</Text>
											)}
										</View>
									</SpatialNavigationView>

									{/* Story or Gospel content */}
									{tab === 'story' ? (
										<View className="gap-3.5">
											{story ? (
												<DropCapText text={story} />
											) : collect ? (
												<MissalBlock lines={collect} withInitial />
											) : (
												<Text className="text-[21px] text-muted-foreground">No story is written for this day.</Text>
											)}
											{art?.note ? (
												<View className="mt-1 border-t border-border pt-3">
													<Text className="text-[19px] leading-[28px] text-foreground">
														<Text className="text-rubric">Look closely: </Text>
														{art.note}
													</Text>
												</View>
											) : null}
										</View>
									) : (
										<View className="gap-3">
											{gospelPages[clampedGospelPage] ? (
												<MissalBlock lines={gospelPages[clampedGospelPage]} withInitial={clampedGospelPage === 0} />
											) : (
												<Text className="text-[21px] text-muted-foreground">No Gospel text is bundled for this feast.</Text>
											)}
										</View>
									)}

									{/* Permanently mounted pagination container right below the text so LRUD keeps exact top-to-bottom order.
									    Coming into it lands on Next, or on Previous when there is no next page. */}
									<SpatialNavigationNode
										orientation="horizontal"
										onActive={() => {
											inPagerRef.current = true;
											focusOnEntry(onLastGospelPage ? prevPageRef : nextPageRef);
										}}
										onInactive={() => {
											inPagerRef.current = false;
										}}
									>
										{tab === 'gospel' && gospelPages.length > 1 ? (
											<View className="flex-row items-center gap-3 pt-1">
												<Button
													variant="outline"
													size="sm"
													label="Previous page"
													disabled={clampedGospelPage === 0}
													focusRef={prevPageRef}
													onPress={() => setGospelPage((p) => Math.max(0, p - 1))}
												/>
												<Button
													variant="outline"
													size="sm"
													label="Next page"
													disabled={onLastGospelPage}
													focusRef={nextPageRef}
													onPress={() => setGospelPage((p) => Math.min(gospelPages.length - 1, p + 1))}
												/>
											</View>
										) : (
											<View />
										)}
									</SpatialNavigationNode>
								</View>
							</SpatialNavigationView>
						</View>
					</SpatialNavigationView>

					<GoldRule />

					{/* Bottom rail with TV overscan safe margin and equal-width left/right wings */}
					<SpatialNavigationView direction="horizontal">
						<View className="w-full flex-row items-center px-9 py-3">
							<View className="flex-1 items-start">
								<Button variant="ghost" disabled={!hasPrev} onPress={() => onChangeDate(prevIso)} accessibilityLabel="Yesterday">
									<PixelIcon name="left" className="bg-muted-foreground" scale={2} />
									<Text className="text-[18px] text-muted-foreground">Yesterday</Text>
								</Button>
							</View>

							<View className="shrink-0">
								<Button variant="default" defaultFocus focusRef={primaryCtaRef} onPress={onOpenRosary} accessibilityLabel={`Pray ${mysteries.name}`}>
									<PixelIcon name="beads" className="bg-primary-foreground" scale={2} />
									<Text className="text-[20px] text-primary-foreground">
										Pray the {mysteries.name.replace(/^The /, '')}
									</Text>
								</Button>
							</View>

							<View className="flex-1 items-end">
								<Button
									variant="ghost"
									disabled={!hasNext}
									onPress={() => onChangeDate(nextIso)}
									accessibilityLabel={nextDay ? `Tomorrow: ${feastName(nextDay)}` : 'Tomorrow'}
								>
									<View className="max-w-[330px] items-end">
										<View className="flex-row items-center gap-1.5">
											<Text className="text-[15px] text-rubric">Tomorrow</Text>
											{nextDay && nextSwatch && (
												<>
													<View
														className="h-2.5 w-2.5 border border-gold"
														style={{ backgroundColor: nextSwatch.bg }}
													/>
													<Text className="text-[15px] text-muted-foreground">
														{COLORS[nextDay.color]} · {RANKS[nextDay.rank]}
													</Text>
												</>
											)}
										</View>
										<Text numberOfLines={1} className="font-heading text-[21px] text-foreground">
											{nextDay ? feastName(nextDay) : 'Next day'}
										</Text>
									</View>
									<PixelIcon name="right" className="bg-muted-foreground" scale={2} />
								</Button>
							</View>
						</View>
					</SpatialNavigationView>
				</SpatialNavigationView>

				{/* Full-screen art lightbox strictly clamped inside the 1280×720 stage */}
				{art && (
					<TVDialog
						open={artOpen}
						onOpenChange={setArtOpen}
						backdrop="dark"
						contentClassName="flex-row items-center gap-9 px-10 py-8"
					>
						<View className="min-h-0 h-full flex-1">
							<Frame uri={dayMediaUri(art.file)} width={art.w} height={art.h} title={art.title} subtitle={art.by} />
						</View>
						<View className="w-[410px] justify-center gap-5">
							<View className="gap-3">
								<Text className="font-heading text-[34px] leading-[38px] text-foreground">{art.title}</Text>
								{art.by ? <Text className="text-[18px] text-muted-foreground">{art.by}</Text> : null}
								{art.kept ? <Text className="text-[16px] text-muted-foreground">{art.kept}</Text> : null}
								{art.caption ? (
									<Text className="mt-1 text-[19px] leading-[28px] text-foreground">{art.caption}</Text>
								) : null}
								{art.note ? (
									<View className="mt-1 gap-2.5">
										<Separator />
										<Text className="text-[19px] leading-[28px] text-foreground">
											<Text className="text-rubric">Look closely: </Text>
											{art.note}
										</Text>
										<Separator />
									</View>
								) : null}
							</View>
							<View className="items-start">
								<Button variant="default" defaultFocus label="Close" onPress={() => setArtOpen(false)} />
							</View>
						</View>
					</TVDialog>
				)}
			</PaperBackground>
		</SpatialNavigationRoot>
	);
}
