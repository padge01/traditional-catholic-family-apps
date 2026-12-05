import { useIsFocused } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { SpatialNavigationRoot, SpatialNavigationView } from 'react-tv-space-navigation';
import { COLORS, RANKS, feastName, mysteriesFor, plain, seasonLabel } from '@oremus/content/liturgy';
import { collectOf, gospelOf } from '@oremus/content/readings';
import type { Day, Line, Mass, Picture } from '@oremus/content/schema';
import { DropCapText } from '../components/DropCapText';
import { Frame } from '../components/Frame';
import { PaperBackground } from '../components/Paper';
import { PixelIcon } from '../components/PixelIcon';
import { Ribbon } from '../components/Ribbon';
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
	loadDay,
	loadMass,
	loadPicture,
	loadStory,
	shiftIso,
	todayIso
} from '../content';
import { subscribeBack } from '../lib/remote';
import { paginateMissalLines } from '../pagination';
import { LITURGICAL_SWATCH, type Mode } from '../theme';

const oremusO = require('../../assets/O.png');

const READING_TABS: { value: 'story' | 'gospel'; label: string }[] = [
	{ value: 'story', label: 'Story' },
	{ value: 'gospel', label: 'Gospel' }
];

function RichLine({ text, rubric }: { text: string; rubric?: boolean }) {
	const parts = text.split(/\{\{(.*?)\}\}/);
	return (
		<>
			{parts.map((part, i) =>
				i % 2 ? (
					<Text key={i} className={rubric ? 'text-foreground' : 'text-rubric'}>
						{part}
					</Text>
				) : (
					<Text key={i}>{part}</Text>
				)
			)}
		</>
	);
}

function MissalBlock({ lines, withInitial }: { lines: Line[]; withInitial?: boolean }) {
	const firstTextIndex = withInitial ? lines.findIndex((l) => typeof l === 'string' && !l.includes('{{')) : -1;
	return (
		<View className="gap-2.5">
			{lines.map((l, i) => {
				if (l === 0) return null;
				if (typeof l === 'string') {
					if (i === firstTextIndex) {
						return <DropCapText key={i} text={l} className="text-[21px] leading-[31px]" />;
					}
					return (
						<Text key={i} className="text-[21px] leading-[31px] text-foreground">
							<RichLine text={l} />
						</Text>
					);
				}
				if (l[0] === 'r') {
					return (
						<Text key={i} className="text-[18px] leading-[26px] text-rubric">
							<RichLine text={l[1]} rubric />
						</Text>
					);
				}
				if (l[0] === 'm') {
					return (
						<Text key={i} className="text-[21px] leading-[31px] text-foreground">
							<Text className="text-rubric">{l[1]} </Text>
							<RichLine text={l[2]} />
						</Text>
					);
				}
				return (
					<Text key={i} className={l[0] === 'h' ? 'text-[18px] leading-[26px] text-rubric' : 'text-[18px] leading-[26px] text-foreground'}>
						<RichLine text={l[1]} />
					</Text>
				);
			})}
		</View>
	);
}

export interface TodayScreenProps {
	date: string;
	onChangeDate: (iso: string) => void;
	onOpenRosary: () => void;
	mode: Mode;
	onToggleMode: () => void;
}

export function TodayScreen({ date, onChangeDate, onOpenRosary, mode, onToggleMode }: TodayScreenProps) {
	const isScreenFocused = useIsFocused();
	const [day, setDay] = useState<Day | null>(null);
	const [nextDay, setNextDay] = useState<Day | null>(null);
	const [art, setArt] = useState<Picture | null>(null);
	const [story, setStory] = useState<string | null>(null);
	const [mass, setMass] = useState<Mass | null>(null);
	const [tab, setTab] = useState<'story' | 'gospel'>('story');
	const [gospelPage, setGospelPage] = useState(0);
	const [artOpen, setArtOpen] = useState(false);

	useEffect(() => {
		let cancelled = false;
		setTab('story');
		setGospelPage(0);
		setArtOpen(false);
		(async () => {
			const [d, nxt] = await Promise.all([loadDay(date), loadDay(shiftIso(date, 1))]);
			if (cancelled || !d) return;
			const [pic, tale, m] = await Promise.all([loadPicture(d.picture), loadStory(d), loadMass(d.mass)]);
			if (cancelled) return;
			setDay(d);
			setNextDay(nxt ?? null);
			setArt(pic ?? null);
			setStory(tale ?? null);
			setMass(m ?? null);
		})();
		return () => {
			cancelled = true;
		};
	}, [date]);

	useEffect(() => {
		if (!isScreenFocused) return;
		return subscribeBack(() => {
			if (artOpen) return false;
			if (tab === 'gospel') {
				setTab('story');
				return true;
			}
			return false;
		});
	}, [isScreenFocused, artOpen, tab]);

	if (!day) {
		return (
			<PaperBackground className="items-center justify-center">
				<Text className="font-heading text-[34px] text-muted-foreground">Oremus…</Text>
			</PaperBackground>
		);
	}

	const mysteries = mysteriesFor(date, day.season);
	const season = seasonLabel(day);
	const gospel = mass ? gospelOf(mass) : undefined;
	const collect = mass ? collectOf(mass) : undefined;
	const gospelPages = gospel ? paginateMissalLines(gospel.lines, 500) : [];
	const clampedGospelPage = Math.min(gospelPage, Math.max(0, gospelPages.length - 1));

	const prevIso = shiftIso(date, -1);
	const nextIso = shiftIso(date, 1);
	const hasPrev = prevIso >= FIRST_ISO;
	const hasNext = nextIso <= LAST_ISO;
	const isToday = date === todayIso();
	const nextSwatch = nextDay ? LITURGICAL_SWATCH[nextDay.color] : null;
	const comms = day.commemorations.map(plain).filter((c) => !/^feria/i.test(c));

	return (
		<SpatialNavigationRoot isActive={isScreenFocused}>
			<PaperBackground>
				<Ribbon color={day.color} />

				<SpatialNavigationView direction="vertical" style={{ flex: 1 }}>
					{/* Top Header with TV overscan safe margin */}
					<SpatialNavigationView direction="horizontal">
						<View className="w-full flex-row items-center justify-between py-3 pl-[76px] pr-9">
							<View className="flex-row items-center gap-4">
								<View className="flex-row items-center gap-1">
									<Image source={oremusO} style={{ width: 28, height: 28 }} resizeMode="contain" />
									<Text className="font-heading text-[34px] leading-[36px] text-rubric">remus</Text>
								</View>
								<Text className="text-[19px] text-muted-foreground">{formatLongDate(date)}</Text>
								{season ? <Text className="text-[19px] text-muted-foreground">· {season}</Text> : null}
							</View>

							<View className="flex-row items-center gap-2">
								{!isToday && (
									<Button variant="ghost" size="sm" label="Today" onPress={() => onChangeDate(todayIso())} />
								)}
								<Button
									variant="ghost"
									size="sm"
									onPress={onToggleMode}
									accessibilityLabel={mode === 'dark' ? 'Switch to Day pages' : 'Switch to Evening pages'}
								>
									<PixelIcon name={mode === 'dark' ? 'sun' : 'moon'} className="bg-foreground" scale={2} />
									<Text className="text-[17px] text-foreground">{mode === 'dark' ? 'Day' : 'Evening'}</Text>
								</Button>
							</View>
						</View>
					</SpatialNavigationView>

					<GoldRule />

					{/* Main 2-column stage wrapped in a horizontal spatial view so Right from Painting reaches Story/Gospel */}
					<SpatialNavigationView direction="horizontal" style={{ flex: 1 }}>
						<View className="flex-1 flex-row gap-11 px-11 py-5">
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
								<View className="flex-1 justify-start gap-4 pr-2 pt-3">
									<View className="gap-1.5">
										<Text numberOfLines={2} className="font-heading text-[40px] leading-[44px] text-foreground">
											{feastName(day)}
										</Text>
										<View className="flex-row flex-wrap items-center gap-2">
											<Text className="text-[18px] text-rubric">
												{RANKS[day.rank]} · {COLORS[day.color]}
											</Text>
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

									<View className="flex-row items-center justify-between gap-3">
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

										{tab === 'gospel' && gospelPages.length > 1 && (
											<Text className="text-[17px] text-muted-foreground">
												Page {clampedGospelPage + 1} of {gospelPages.length}
											</Text>
										)}
									</View>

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

									{/* Permanently mounted pagination container right below the text so LRUD keeps exact top-to-bottom order */}
									<SpatialNavigationView direction="horizontal">
										{tab === 'gospel' && gospelPages.length > 1 ? (
											<View className="flex-row items-center gap-3 pt-1">
												<Button
													variant="outline"
													size="sm"
													label="Previous page"
													disabled={clampedGospelPage === 0}
													onPress={() => setGospelPage((p) => Math.max(0, p - 1))}
												/>
												<Button
													variant="outline"
													size="sm"
													label="Next page"
													disabled={clampedGospelPage >= gospelPages.length - 1}
													onPress={() => setGospelPage((p) => Math.min(gospelPages.length - 1, p + 1))}
												/>
											</View>
										) : (
											<View />
										)}
									</SpatialNavigationView>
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
								<Button variant="default" defaultFocus onPress={onOpenRosary} accessibilityLabel={`Pray ${mysteries.name}`}>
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
