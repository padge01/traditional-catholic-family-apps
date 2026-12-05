import { useIsFocused } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SpatialNavigationRoot, SpatialNavigationView } from 'react-tv-space-navigation';
import { JESSE_TREE, jesseDayForDate, type JesseDay } from '@oremus/content/jesse-tree';
import type { Day } from '@oremus/content/schema';
import { DropCapText } from '../components/DropCapText';
import { Frame } from '../components/Frame';
import { PaperBackground } from '../components/Paper';
import { PixelIcon } from '../components/PixelIcon';
import { Ribbon } from '../components/Ribbon';
import { Button } from '../components/ui/button';
import { TVDialog } from '../components/ui/dialog';
import { GoldRule, Separator } from '../components/ui/separator';
import { Text } from '../components/ui/text';
import { jesseMediaUri, loadDay } from '../content';
import { subscribeBack } from '../lib/remote';
import { cn } from '../lib/utils';

export interface JesseTreeScreenProps {
	/** The day open on Today: its liturgical colour hangs the ribbon, and in Advent it picks the Jesse Tree day. */
	date: string;
	/** Back, "Today", or "Finish": return to Today. */
	onBack: () => void;
}

const GRID_COLS = 5;
const GRID_ROWS = JESSE_TREE.length / GRID_COLS;

/** "Artist · Title (where it is kept)" split into its parts for the frame caption and the art view. */
function splitCredit(credit: string): { by: string; work: string; kept?: string } {
	const [by = '', ...rest] = credit.split(' · ');
	const tail = rest.join(' · ');
	const m = /^(.*?)\s*\(([^)]+)\)$/.exec(tail);
	return m ? { by, work: m[1], kept: m[2] } : { by, work: tail || credit };
}

/** The short name of a day for the grid and the rail ("Creation — God Makes the World" → "Creation"). */
const shortTitle = (d: JesseDay) => d.title.split(' — ')[0];

/** 25 quiet markers: done days filled, this day a tall gilded bar, days to come hollow. Shape, not colour, tells them apart. */
function ProgressStrip({ day }: { day: number }) {
	return (
		<View className="w-full items-center gap-2 pt-1">
			<Text className="text-[16px] text-muted-foreground">
				Day {day} of 25 · Dec {day}
			</Text>
			<View className="h-[18px] flex-row items-center gap-[6px]" accessibilityLabel={`Day ${day} of 25`}>
				{JESSE_TREE.map((d) => (
					<View
						key={d.day}
						className={cn(
							'w-[10px] rounded-[2px]',
							d.day < day && 'h-[10px] bg-muted-foreground',
							d.day === day && 'h-[18px] border-2 border-gold bg-primary',
							d.day > day && 'h-[10px] border border-muted-foreground'
						)}
					/>
				))}
			</View>
		</View>
	);
}

export function JesseTreeScreen({ date, onBack }: JesseTreeScreenProps) {
	const isScreenFocused = useIsFocused();
	const openingDay = jesseDayForDate(date) ?? 1;
	const [dayNumber, setDayNumber] = useState(openingDay);
	const [ribbonColor, setRibbonColor] = useState<Day['color'] | null>(null);
	const [artOpen, setArtOpen] = useState(false);
	const [listOpen, setListOpen] = useState(false);

	useEffect(() => {
		setDayNumber(jesseDayForDate(date) ?? 1);
	}, [date]);

	useEffect(() => {
		let cancelled = false;
		loadDay(date).then((d) => {
			if (!cancelled && d) setRibbonColor(d.color);
		});
		return () => {
			cancelled = true;
		};
	}, [date]);

	// Back returns to Today; while a dialog is open the dialog claims Back and closes only itself.
	useEffect(() => {
		if (!isScreenFocused) return;
		return subscribeBack(() => {
			if (artOpen || listOpen) return false;
			onBack();
			return true;
		});
	}, [isScreenFocused, artOpen, listOpen, onBack]);

	if (!ribbonColor) {
		return (
			<PaperBackground className="items-center justify-center">
				<Text className="font-heading text-[34px] text-muted-foreground">Oremus…</Text>
			</PaperBackground>
		);
	}

	const jd = JESSE_TREE[dayNumber - 1];
	const prev = dayNumber > 1 ? JESSE_TREE[dayNumber - 2] : null;
	const next = dayNumber < 25 ? JESSE_TREE[dayNumber] : null;
	const credit = splitCredit(jd.artCredit);
	// The right wing only offers a way home to the opening day once the family has walked away from it.
	const showHome = dayNumber !== openingDay;

	return (
		<SpatialNavigationRoot isActive={isScreenFocused}>
			<PaperBackground>
				<Ribbon color={ribbonColor} />

				<SpatialNavigationView direction="vertical" style={{ flex: 1 }}>
					{/* Top bar: Today on the left, the title dead centre, All 25 Days on the right. */}
					<SpatialNavigationView direction="horizontal">
						<View className="w-full flex-row items-center py-3 pl-[76px] pr-9">
							<View className="flex-1 items-start">
								<Button variant="ghost" size="sm" onPress={onBack} accessibilityLabel="Back to Today">
									<PixelIcon name="left" className="bg-foreground" scale={2} />
									<Text className="text-[17px] text-foreground">Today</Text>
								</Button>
							</View>

							<View className="shrink-0 px-4">
								<Text className="font-heading text-[32px] leading-[40px] text-foreground">The Jesse Tree</Text>
							</View>

							<View className="flex-1 items-end">
								<Button variant="ghost" size="sm" onPress={() => setListOpen(true)} accessibilityLabel="All 25 days">
									<PixelIcon name="calendar" className="bg-foreground" scale={2} />
									<Text className="text-[17px] text-foreground">All 25 Days</Text>
								</Button>
							</View>
						</View>
					</SpatialNavigationView>

					<GoldRule />

					<SpatialNavigationView direction="horizontal" style={{ flex: 1 }}>
						<View className="min-h-0 flex-1 flex-row gap-11 px-11 py-4">
							{/* Left: the day's painting in its gilded frame, and where the day sits in Advent */}
							<View className="h-full w-[43%] gap-2">
								<View className="min-h-0 flex-1">
									<Frame
										uri={jesseMediaUri(jd.art)}
										width={jd.w}
										height={jd.h}
										title={credit.work}
										subtitle={credit.by}
										onPress={() => setArtOpen(true)}
									/>
								</View>
								<ProgressStrip day={dayNumber} />
							</View>

							{/* Right: top-aligned so the heading never jumps between days */}
							<View className="flex-1 justify-start gap-3.5 overflow-hidden pr-2 pt-3">
								<View className="gap-1.5">
									<Text numberOfLines={2} className="font-heading text-[36px] leading-[40px] text-foreground">
										December {jd.day} · {jd.title}
									</Text>
									<Text className="text-[18px] text-rubric">
										Symbol: {jd.symbol} · {jd.scripture}
									</Text>
								</View>

								<Text className="text-[19px] leading-[27px] text-muted-foreground">“{jd.verse}”</Text>

								<Separator />

								<DropCapText text={jd.story} className="text-[21px] leading-[31px]" />

								<Separator />

								<Text className="text-[19px] leading-[27px] text-foreground">
									<Text className="text-rubric">Look closely: </Text>
									{jd.lookFor}
								</Text>
							</View>
						</View>
					</SpatialNavigationView>

					<GoldRule />

					{/* Bottom rail: one thumb walks the tree forward with OK */}
					<SpatialNavigationView direction="horizontal">
						<View className="w-full flex-row items-center px-9 py-3">
							<View className="flex-1 items-start">
								<Button
									variant="ghost"
									onPress={() => (prev ? setDayNumber(prev.day) : onBack())}
									accessibilityLabel={prev ? `Day ${prev.day}: ${prev.title}` : 'Back to Today'}
								>
									<PixelIcon name="left" className="bg-muted-foreground" scale={2} />
									<Text className="text-[18px] text-muted-foreground">{prev ? `Day ${prev.day}` : 'Today'}</Text>
								</Button>
							</View>

							<View className="shrink-0">
								<Button
									variant="default"
									defaultFocus
									onPress={() => (next ? setDayNumber(next.day) : onBack())}
									accessibilityLabel={next ? `Next: Day ${next.day}, ${next.title}` : 'Finish and go back to Today'}
								>
									<Text numberOfLines={1} className="max-w-[560px] text-[20px] text-primary-foreground">
										{next ? `Next: Day ${next.day} · ${shortTitle(next)}` : 'Finish · Back to Today'}
									</Text>
									<PixelIcon name="right" className="bg-primary-foreground" scale={2} />
								</Button>
							</View>

							{/* Last in the row, so when it appears it joins focus in its visual place. */}
							<View className="flex-1 items-end">
								{showHome ? (
									<Button
										variant="ghost"
										onPress={() => setDayNumber(openingDay)}
										accessibilityLabel={jesseDayForDate(date) ? `Back to December ${openingDay}` : 'Back to Day 1'}
									>
										<Text className="text-[18px] text-muted-foreground">
											{jesseDayForDate(date) ? `Back to Dec ${openingDay}` : 'Day 1'}
										</Text>
									</Button>
								) : null}
							</View>
						</View>
					</SpatialNavigationView>
				</SpatialNavigationView>

				{/* All 25 days: a 5 × 5 grid; OK opens that day and closes the dialog, Back closes only the dialog. */}
				<TVDialog open={listOpen} onOpenChange={setListOpen} backdrop="paper">
					<SpatialNavigationView direction="vertical" style={{ flex: 1 }}>
						<SpatialNavigationView direction="horizontal">
							<View className="w-full flex-row items-center justify-between gap-4 pb-3">
								<Text className="font-heading text-[34px] text-foreground">The Jesse Tree · 25 Days of Advent</Text>
								<Button variant="outline" size="sm" label="Close" onPress={() => setListOpen(false)} />
							</View>
						</SpatialNavigationView>

						<GoldRule />

						<SpatialNavigationView direction="vertical" alignInGrid>
							<View className="gap-2 pt-4">
								{Array.from({ length: GRID_ROWS }, (_, row) => (
									<SpatialNavigationView key={row} direction="horizontal">
										<View className="w-full flex-row gap-2">
											{JESSE_TREE.slice(row * GRID_COLS, (row + 1) * GRID_COLS).map((d) => {
												const here = d.day === dayNumber;
												return (
													<View key={d.day} className="flex-1">
														<Button
															variant={here ? 'default' : 'outline'}
															size="sm"
															defaultFocus={here}
															onPress={() => {
																setDayNumber(d.day);
																setListOpen(false);
															}}
															accessibilityLabel={`December ${d.day}: ${d.title}${here ? ', open now' : ''}`}
															className="h-[86px] w-full items-start justify-start"
														>
															{here ? (
																<View className="pt-1">
																	<PixelIcon name="right" className="bg-primary-foreground" scale={2} />
																</View>
															) : null}
															<View className="flex-1 gap-0.5">
																<Text
																	className={cn('text-[15px]', here ? 'text-primary-foreground' : 'text-rubric')}
																>
																	Dec {d.day}
																</Text>
																<Text
																	numberOfLines={2}
																	className={cn(
																		'text-[17px] leading-[21px]',
																		here ? 'text-primary-foreground' : 'text-foreground'
																	)}
																>
																	{shortTitle(d)}
																</Text>
															</View>
														</Button>
													</View>
												);
											})}
										</View>
									</SpatialNavigationView>
								))}
							</View>
						</SpatialNavigationView>
					</SpatialNavigationView>
				</TVDialog>

				{/* Full-screen art, strictly clamped inside the 1280×720 stage */}
				<TVDialog
					open={artOpen}
					onOpenChange={setArtOpen}
					backdrop="dark"
					contentClassName="flex-row items-center gap-9 px-10 py-8"
				>
					<View className="h-full min-h-0 flex-1">
						<Frame uri={jesseMediaUri(jd.art)} width={jd.w} height={jd.h} title={credit.work} subtitle={credit.by} />
					</View>
					<View className="w-[410px] justify-center gap-5">
						<View className="gap-3">
							<Text className="font-heading text-[34px] leading-[38px] text-foreground">{credit.work}</Text>
							{credit.by ? <Text className="text-[18px] text-muted-foreground">{credit.by}</Text> : null}
							{credit.kept ? <Text className="text-[16px] text-muted-foreground">{credit.kept}</Text> : null}
							<Text className="mt-1 text-[18px] text-rubric">
								December {jd.day} · {jd.title}
							</Text>
							<View className="mt-1 gap-2.5">
								<Separator />
								<Text className="text-[19px] leading-[28px] text-foreground">
									<Text className="text-rubric">Look closely: </Text>
									{jd.lookFor}
								</Text>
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
