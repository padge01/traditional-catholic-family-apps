import { COLORS, RANKS, feastName, highlights } from '@oremus/content/liturgy';
import type { Day } from '@oremus/content/schema';
import { useQuery } from '@tanstack/react-query';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { WEEKDAYS, canShiftMonth, clampMonth, isoOf, monthLabel, monthOf, monthWeeks, sameMonth, shiftMonth, type YearMonth } from '../calendar-grid';
import { Page, Waiting } from '../components/Page';
import { PageScroll } from '../components/PageScroll';
import { PixelIcon } from '../components/PixelIcon';
import { ReadingText } from '../components/ReadingPreferences';
import { Action, FOCUS } from '../components/ui/action';
import { Text } from '../components/ui/text';
import { formatLongDate, todayIso, validIso } from '../content';
import { monthQuery } from '../data';
import { useLayout } from '../lib/layout';
import { cn } from '../lib/utils';
import { openDate, watchLocalDay } from '../local-day';
import { LITURGICAL_SWATCH } from '../theme';

/** The month's days to find first: in a column beside the month (`beside`), or in short rows above it, some by their number alone. */
function GreatDays({ days, beside }: { days: Day[]; beside?: boolean }) {
	const { full } = useLayout();
	const { holy, first, fast } = highlights(days);
	const groups = [
		{ title: 'US holy days of obligation', days: holy },
		{ title: 'First-class days', days: first, short: !full },
		{ title: 'SSPX fast days', days: fast, short: !beside }
	];
	return (
		<View role="region" accessibilityLabel="Great days" className={beside ? 'gap-4' : 'gap-2'}>
			{groups.map(({ title, days, short }) => (
				<View key={title} className="gap-1">
					<Text role="heading" aria-level={2} className="text-label text-rubric">{title}</Text>
					{!days.length && <Text className="text-label text-muted-foreground">None this month</Text>}
					<View className={beside ? undefined : 'flex-row flex-wrap gap-1.5'}>
						{days.map(day => (
							<Link key={day.date} href={{ pathname: '/', params: { date: day.date } }} asChild>
								<Pressable accessibilityLabel={`${Number(day.date.slice(8))} ${feastName(day)}`}
									className={cn('min-h-11 flex-row items-center gap-2 rounded border px-2 hover:bg-muted active:bg-secondary', FOCUS,
										beside ? 'border-transparent' : 'max-w-full border-border bg-card', short && 'min-w-11 justify-center')}>
									<Text className="min-w-6 text-center text-lead text-rubric">{Number(day.date.slice(8))}</Text>
									{!short && <Text className="shrink font-heading text-section">{feastName(day)}</Text>}
								</Pressable>
							</Link>
						))}
					</View>
				</View>
			))}
		</View>
	);
}

function DayCell({ day, weekday, grid, selected, today }: { day: Day; weekday: string; grid: boolean; selected: boolean; today: boolean }) {
	const swatch = LITURGICAL_SWATCH[day.color];
	const marks = [day.holyDay && 'US Holy Day of Obligation', day.fast && 'SSPX Fast', day.abstinence && 'SSPX Abstinence'];
	const label = [formatLongDate(day.date), today && 'Today', feastName(day), COLORS[day.color], RANKS[day.rank], ...marks];
	return (
		<Link href={{ pathname: '/', params: { date: day.date } }} asChild>
			<Pressable accessibilityLabel={label.filter(Boolean).join(', ')} aria-current={selected ? 'date' : undefined}
				className={cn('gap-1.5 rounded border-2 p-2 hover:bg-muted active:bg-secondary', FOCUS,
					grid ? 'min-h-28 flex-1 border-border bg-card' : 'flex-row items-center border-transparent border-b-border py-3',
					selected && 'border-rubric')}>
				<View className={grid ? 'flex-row items-center justify-between' : 'w-12 items-center gap-1'}>
					{!grid && <Text className="text-label text-muted-foreground">{weekday}</Text>}
					<Text className={cn('min-w-8 rounded-sm text-center text-reading leading-7', selected && 'bg-primary text-primary-foreground')}>
						{Number(day.date.slice(8))}
					</Text>
					{today && <Text className="text-fine text-rubric">Today</Text>}
				</View>
				<View className="flex-1 justify-between gap-1.5">
					<Text className={cn('font-heading', grid ? 'text-lead leading-[22px]' : 'text-section')}>{feastName(day)}</Text>
					<ReadingText>
						<View className="flex-row flex-wrap items-center gap-x-2">
							<View className="flex-row items-center gap-1.5">
								<View className="h-3 w-3 border border-gold" style={{ backgroundColor: swatch.bg }} />
								<Text className="text-fine text-muted-foreground">{COLORS[day.color]}</Text>
							</View>
							<Text className="text-fine text-muted-foreground">{RANKS[day.rank]}</Text>
							{day.holyDay && <Text className="text-fine text-rubric">✠ Holy day</Text>}
							{(day.fast || day.abstinence) && (
								<View className="max-w-full flex-row items-center gap-1.5">
									<PixelIcon name="fish" className="bg-rubric" />
									<Text className="shrink text-fine text-rubric">
										{day.fast && day.abstinence ? 'Fast & Abstinence' : day.fast ? 'Fast' : 'Abstinence'}
									</Text>
								</View>
							)}
						</View>
					</ReadingText>
				</View>
			</Pressable>
		</Link>
	);
}

function MonthDays({ month, days, date, today, grid }: { month: YearMonth; days: Day[]; date: string; today: string; grid: boolean }) {
	const byDate = new Map(days.map(day => [day.date, day]));
	return (
		<View className={grid ? 'gap-1.5' : undefined}>
			{monthWeeks(month).map((week, row) => (
				<View key={row} className={grid ? 'flex-row gap-1.5' : undefined}>
					{week.map((iso, column) => {
						const day = iso && byDate.get(iso);
						const cell = day ? (
							<DayCell key={iso} day={day} weekday={WEEKDAYS[column]} grid={grid} selected={iso === date} today={iso === today} />
						) : null;
						// Keep padding and borders inside the column, including in weeks with empty slots.
						return grid ? <View key={column} className="flex-1">{cell}</View> : cell;
					})}
				</View>
			))}
		</View>
	);
}

export default function Calendar() {
	const { width, columns: grid } = useLayout();
	const beside = width >= 1200;
	const params = useLocalSearchParams<{ date?: string; month?: string }>();
	const [today, setToday] = useState(todayIso);
	useEffect(() => watchLocalDay('Calendar', setToday), []);
	const date = openDate(validIso(params.date), today);
	const month = params.month && /^\d{4}-(0[1-9]|1[0-2])$/.test(params.month) ? clampMonth(monthOf(params.month)) : monthOf(date);
	const current = sameMonth(month, monthOf(today));
	const { data, isError, refetch } = useQuery(monthQuery(month.year, month.month));

	function show(next: YearMonth) {
		const target = sameMonth(next, monthOf(date)) ? undefined : isoOf(next.year, next.month, 1).slice(0, 7);
		router.setParams({ month: target });
	}
	const arrow = (delta: -1 | 1) => (
		<Action variant="ghost" icon={delta < 0 ? 'left' : 'right'} className="px-0" accessibilityLabel={delta < 0 ? 'Previous month' : 'Next month'}
			disabled={!canShiftMonth(month, delta)} onPress={() => show(shiftMonth(month, delta))} />
	);
	const heading = (
		<View className="flex-row flex-wrap items-center justify-center gap-x-4">
			{/* One width for every month, so the arrows stay where they are. */}
			<View className="w-full max-w-[338px] flex-row items-center">
				{arrow(-1)}
				<Text role="heading" aria-level={1} accessibilityLiveRegion="polite" className="min-w-0 flex-1 text-center font-heading text-heading">{monthLabel(month)}</Text>
				{arrow(1)}
			</View>
			{!current && validIso(today) && <Action onPress={() => show(monthOf(today))}>This month</Action>}
		</View>
	);
	if (!data) return <Page date={date}><View className="pt-3">{heading}</View><Waiting error={isError && 'This month could not be loaded.'} retry={refetch} /></Page>;

	const days = <MonthDays month={month} days={data} date={date} today={today} grid={grid} />;
	const keep = { keep: 'calendar', place: monthLabel(month) };
	if (!grid) return (
		<Page date={date}>
			<PageScroll key={keep.place} {...keep} className="flex-1" contentContainerClassName="mx-auto w-full max-w-[680px] gap-3 px-3 pb-10 pt-2">
				{heading}
				<GreatDays days={data} />
				{days}
			</PageScroll>
		</Page>
	);
	return (
		<Page date={date}>
			<View className="mx-auto w-full max-w-[1320px] flex-1 flex-row gap-6 px-8 pt-3">
				<View className="flex-1 gap-1">
					{heading}
					{!beside && <GreatDays days={data} />}
					{/* The weekdays stay over the weeks as they scroll. */}
					<View className="flex-row gap-1.5">
						{WEEKDAYS.map(name => <Text key={name} className="flex-1 text-center text-label text-muted-foreground">{name}</Text>)}
					</View>
					<PageScroll key={keep.place} {...keep} className="flex-1" contentContainerClassName="pb-6">{days}</PageScroll>
				</View>
				{beside && <ScrollView className="w-[250px] flex-none" contentContainerClassName="pb-6 pt-2"><GreatDays days={data} beside /></ScrollView>}
			</View>
		</Page>
	);
}
