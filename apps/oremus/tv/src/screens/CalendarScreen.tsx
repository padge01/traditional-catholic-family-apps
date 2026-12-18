import { useScreenFocus } from '../components/ChantContext';
import { useQuery } from '@tanstack/react-query';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import {
	DefaultFocus,
	SpatialNavigationFocusableView,
	SpatialNavigationRoot,
	SpatialNavigationView
} from 'react-tv-space-navigation';
import { COLORS, RANKS, feastName, plain, seasonLabel } from '@oremus/content/liturgy';
import type { Day } from '@oremus/content/schema';
import {
	GRID_ROWS,
	WEEKDAYS,
	canShiftMonth,
	focusIsoFor,
	monthLabel,
	monthOf,
	monthWeeks,
	sameMonth,
	shiftMonth,
	type YearMonth
} from '../calendar-grid';
import { PaperBackground } from '../components/Paper';
import { PixelIcon } from '../components/PixelIcon';
import { TVHeader, type TVSection } from '../components/TVHeader';
import { Button } from '../components/ui/button';
import { GoldRule, Separator } from '../components/ui/separator';
import { Text } from '../components/ui/text';
import { formatLongDate, validIso } from '../content';
import { monthQuery } from '../data';
import { subscribeBack } from '../lib/remote';
import { cn } from '../lib/utils';
import { LITURGICAL_SWATCH, type Mode } from '../theme';

export interface CalendarScreenProps {
	/** The day open on Today. */
	date: string;
	today: string;
	/** OK on a day: open it on Today. */
	onOpenDay: (iso: string) => void;
	/** Back: return to Today without changing the date. */
	onBack: () => void;
	/** The open day's liturgical colour, for the ribbon until a day in the grid is focused. */
	dayColor: Day['color'];
	onNavigate: (section: TVSection) => void;
	mode: Mode;
	onToggleMode: () => void;
}

/** The day's marks: Holy Day ✠, Fast F, Abstinence fish — each always paired with its word in the legend and card. */
function DayMarks({ day }: { day: Day }) {
	return (
		<View className="flex-row items-center gap-1">
			{day.holyDay ? <Text className="text-[18px] leading-[20px] text-rubric">✠</Text> : null}
			{day.fast ? <Text className="text-[16px] leading-[20px] text-rubric">F</Text> : null}
			{day.abstinence ? <PixelIcon name="fish" className="bg-rubric" scale={2} /> : null}
		</View>
	);
}

/** The liturgical colour as a woven band carrying its name, so colour is never the only sign. */
function ColourBand({ day }: { day: Day | undefined }) {
	if (!day) return <View className="h-[20px] w-full border-t border-border bg-muted" />;
	const swatch = LITURGICAL_SWATCH[day.color];
	return (
		<View
			className={cn('h-[20px] w-full items-center justify-center', swatch.bordered && 'border-t border-border')}
			style={{ backgroundColor: swatch.bg }}
		>
			<Text numberOfLines={1} className="text-[13px] leading-[16px] tracking-[0.6px]" style={{ color: swatch.ink }}>
				{COLORS[day.color]}
			</Text>
		</View>
	);
}

function DayCell({
	iso,
	col,
	day,
	isToday,
	isChosen,
	defaultFocus,
	onFocusDay,
	onOpenDay
}: {
	iso: string;
	col: number;
	day: Day | undefined;
	isToday: boolean;
	isChosen: boolean;
	defaultFocus: boolean;
	onFocusDay: (iso: string) => void;
	onOpenDay: (iso: string) => void;
}) {
	const dayNumber = Number(iso.slice(8, 10));
	const node = (
		<SpatialNavigationFocusableView
			indexRange={[col, col]}
			onFocus={() => onFocusDay(iso)}
			onSelect={() => onOpenDay(iso)}
			style={{ flex: 1 }}
			viewProps={{
				accessibilityLabel: `${formatLongDate(iso)}${day ? `: ${feastName(day)}, ${COLORS[day.color]}` : ''}${isToday ? ', today' : ''}`
			}}
		>
			{({ isFocused }) => (
				<View className={cn('flex-1 rounded-[7px] border-2 p-[2px]', isFocused ? 'border-ring' : 'border-transparent')}>
					<View
						className={cn(
							'flex-1 justify-between overflow-hidden rounded-[4px] border',
							isFocused ? 'border-transparent bg-focus-bg' : 'border-border bg-card'
						)}
					>
						<View className="flex-row items-start justify-between px-1.5 pt-1">
							{/* Today: a filled box; the day open on Today: a hollow gold box. Shape, not colour, tells them apart. */}
							<View
								className={cn(
									'h-[28px] min-w-[30px] items-center justify-center rounded-[3px] px-1',
									isToday ? 'bg-primary' : isChosen ? 'border-2 border-gold' : ''
								)}
							>
								<Text
									className={cn(
										'text-[20px] leading-[24px]',
										isToday ? 'text-primary-foreground' : 'text-foreground'
									)}
								>
									{dayNumber}
								</Text>
							</View>
							{day ? <DayMarks day={day} /> : null}
						</View>
						<ColourBand day={day} />
					</View>
				</View>
			)}
		</SpatialNavigationFocusableView>
	);
	// A plain equal-width column holds the focusable, so all seven weekdays keep one width whatever their marks.
	return <View className="h-[80px] flex-1">{defaultFocus ? <DefaultFocus>{node}</DefaultFocus> : node}</View>;
}

function Badge({ children }: { children: ReactNode }) {
	return <View className="flex-row items-center gap-1.5 rounded-[4px] border border-rubric px-2.5 py-1">{children}</View>;
}

function DayDetails({ iso, day }: { iso: string; day: Day | undefined }) {
	const comms = day ? day.commemorations.map(plain).filter((c) => !/^feria/i.test(c)) : [];
	const season = day ? seasonLabel(day) : '';
	const swatch = day ? LITURGICAL_SWATCH[day.color] : null;

	return (
		<View className="flex-1 justify-between pt-2">
			<View className="gap-3">
				<View className="gap-1">
					<Text className="text-[19px] text-muted-foreground">{formatLongDate(iso)}</Text>
					<Text numberOfLines={1} className="text-[17px] text-rubric">
						{season || ' '}
					</Text>
				</View>

				<View className="h-[92px] justify-center">
					<Text numberOfLines={2} className="font-heading text-[38px] leading-[44px] text-foreground">
						{day ? feastName(day) : '…'}
					</Text>
				</View>
				{day?.title ? (
					<Text numberOfLines={1} className="-mt-2 text-[17px] text-muted-foreground">
						{day.title}
					</Text>
				) : null}

				{day && swatch ? (
					<View className="flex-row items-center gap-2">
						<View className="h-4 w-4 border border-gold" style={{ backgroundColor: swatch.bg }} />
						<Text className="text-[19px] text-foreground">
							{RANKS[day.rank]} · {COLORS[day.color]}
						</Text>
					</View>
				) : null}

				{day && (day.holyDay || day.fast || day.abstinence) ? (
					<View className="flex-row flex-wrap gap-2">
						{day.holyDay ? (
							<Badge>
								<Text className="text-[17px] text-rubric">✠ US Holy Day of Obligation</Text>
							</Badge>
						) : null}
						{day.fast ? (
							<Badge>
								<Text className="text-[17px] text-rubric">F · SSPX Fast</Text>
							</Badge>
						) : null}
						{day.abstinence ? (
							<Badge>
								<PixelIcon name="fish" className="bg-rubric" scale={2} />
								<Text className="text-[17px] text-rubric">SSPX Abstinence</Text>
							</Badge>
						) : null}
					</View>
				) : null}

				{comms.length > 0 ? (
					<Text numberOfLines={3} className="text-[17px] leading-[24px] text-muted-foreground">
						Commemoration: {comms.join(' · ')}
					</Text>
				) : null}
			</View>

			<View className="gap-2.5 pb-1">
				<Separator />
				<View className="flex-row flex-wrap items-center gap-x-4 gap-y-1.5">
					<Text className="text-[15px] text-muted-foreground">
						<Text className="text-[15px] text-rubric">✠</Text> US Holy Day
					</Text>
					<Text className="text-[15px] text-muted-foreground">
						<Text className="text-[15px] text-rubric">F</Text> SSPX Fast
					</Text>
					<View className="flex-row items-center gap-1.5">
						<PixelIcon name="fish" className="bg-rubric" scale={2} />
						<Text className="text-[15px] text-muted-foreground">SSPX Abstinence</Text>
					</View>
					<View className="flex-row items-center gap-1.5">
						<View className="h-3.5 w-3.5 rounded-[2px] bg-primary" />
						<Text className="text-[15px] text-muted-foreground">Today</Text>
					</View>
					<View className="flex-row items-center gap-1.5">
						<View className="h-3.5 w-3.5 rounded-[2px] border-2 border-gold" />
						<Text className="text-[15px] text-muted-foreground">Open day</Text>
					</View>
				</View>
				<Text className="text-[18px] text-foreground">Press OK to open this day</Text>
			</View>
		</View>
	);
}

export function CalendarScreen({ date, today, onOpenDay, onBack, dayColor, onNavigate, mode, onToggleMode }: CalendarScreenProps) {
	const isScreenFocused = useScreenFocus();
	const [initialFocusIso] = useState(() => focusIsoFor(monthOf(date), date));
	const [shown, setShown] = useState<YearMonth>(() => monthOf(date));
	const [focusedIso, setFocusedIso] = useState(initialFocusIso);
	const [ribbonColor, setRibbonColor] = useState<Day['color'] | null>(null);

	const month = useQuery(monthQuery(shown.year, shown.month));
	const days = useMemo(() => new Map((month.data ?? []).map((d) => [d.date, d])), [month.data]);

	const focusedDay = days.get(focusedIso);

	// The ribbon follows the focused day (the open day's colour until the month loads); it keeps its last colour while
	// another month loads, so it never blinks away.
	useEffect(() => {
		if (focusedDay) setRibbonColor(focusedDay.color);
	}, [focusedDay]);

	useEffect(() => {
		if (!isScreenFocused) return;
		return subscribeBack(() => {
			onBack();
			return true;
		});
	}, [isScreenFocused, onBack]);

	const goToMonth = (next: YearMonth) => {
		setShown(next);
		setFocusedIso(focusIsoFor(next, date));
	};

	const weeks = monthWeeks(shown);
	const thisMonth = monthOf(today);
	const showThisMonth = validIso(today) !== null && !sameMonth(shown, thisMonth);

	return (
		<SpatialNavigationRoot isActive={isScreenFocused}>
			<PaperBackground>
				<SpatialNavigationView direction="vertical" style={{ flex: 1 }}>
					<TVHeader active="Calendar" ribbonColor={ribbonColor ?? dayColor} onNavigate={onNavigate} mode={mode} onToggleMode={onToggleMode} />

					<View className="flex-1 flex-row gap-8 px-11 py-3">
						{/* The month bar sits right above the grid, one press Up from the first week. */}
						<SpatialNavigationView direction="vertical" style={{ width: '62%' }}>
							<View className="gap-1.5">
								{/* The month's name keeps one width, so Prev and Next never move; "This month" comes last, so
								    when it appears it joins focus in its place. */}
								<SpatialNavigationView direction="horizontal">
									<View className="h-[48px] w-full flex-row items-center justify-center gap-3 pl-6">
										<Button
											variant="ghost"
											size="sm"
											disabled={!canShiftMonth(shown, -1)}
											onPress={() => goToMonth(shiftMonth(shown, -1))}
											accessibilityLabel="Previous month"
										>
											<PixelIcon name="left" className="bg-foreground" scale={2} />
											<Text className="text-[17px] text-foreground">Prev</Text>
										</Button>
										<View className="w-[260px] items-center">
											<Text className="font-heading text-[34px] leading-[38px] text-foreground">{monthLabel(shown)}</Text>
										</View>
										<Button
											variant="ghost"
											size="sm"
											disabled={!canShiftMonth(shown, 1)}
											onPress={() => goToMonth(shiftMonth(shown, 1))}
											accessibilityLabel="Next month"
										>
											<Text className="text-[17px] text-foreground">Next</Text>
											<PixelIcon name="right" className="bg-foreground" scale={2} />
										</Button>
										{showThisMonth ? (
											<Button variant="outline" size="sm" label="This month" onPress={() => goToMonth(thisMonth)} />
										) : null}
										{month.isError ? (
											<Button variant="outline" size="sm" label="Try again" accessibilityLabel="This month could not be loaded. Try again" onPress={() => void month.refetch()} />
										) : null}
									</View>
								</SpatialNavigationView>

								{/* Month grid: one vertical, column-aligned list of week rows. */}
								<View className="flex-row gap-1.5">
									{WEEKDAYS.map((name) => (
										<View key={name} className="flex-1 items-center">
											<Text className="text-[16px] text-muted-foreground">{name}</Text>
										</View>
									))}
								</View>

								<SpatialNavigationView direction="vertical" alignInGrid>
									<View className="gap-1.5">
										{Array.from({ length: GRID_ROWS }, (_, row) => {
											const week = weeks[row];
											// Rows past the month's last week stay drawn (one grid height) but hold nothing to focus.
											// Weeks only ever come and go at the bottom, so focus order always matches the screen.
											if (!week) return <View key={row} className="h-[80px]" />;
											return (
												<SpatialNavigationView key={row} direction="horizontal">
													<View className="flex-1 flex-row gap-1.5">
														{week.map((iso, col) =>
															iso ? (
																<DayCell
																	key={iso}
																	iso={iso}
																	col={col}
																	day={days.get(iso)}
																	isToday={iso === today}
																	isChosen={iso === date}
																	defaultFocus={iso === initialFocusIso}
																	onFocusDay={setFocusedIso}
																	onOpenDay={onOpenDay}
																/>
															) : (
																<View key={`blank-${col}`} className="h-[80px] flex-1" />
															)
														)}
													</View>
												</SpatialNavigationView>
											);
										})}
									</View>
								</SpatialNavigationView>
							</View>
						</SpatialNavigationView>

						{/* Live details of the focused day */}
						<DayDetails iso={focusedIso} day={focusedDay} />
					</View>
				</SpatialNavigationView>
			</PaperBackground>
		</SpatialNavigationRoot>
	);
}
