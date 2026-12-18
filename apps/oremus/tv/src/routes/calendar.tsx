import { COLORS, RANKS, feastName, highlights } from '@oremus/content/liturgy';
import type { Day } from '@oremus/content/schema';
import * as Dialog from '@rn-primitives/dialog';
import { useQuery } from '@tanstack/react-query';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WEEKDAYS, canShiftMonth, clampMonth, isoOf, monthLabel, monthOf, monthWeeks, sameMonth, shiftMonth, type YearMonth } from '../calendar-grid';
import { PageScroll } from '../components/PageScroll';
import { PaperBackground } from '../components/Paper';
import { PixelIcon } from '../components/PixelIcon';
import { action } from '../components/ReadingControls';
import { ReadingDialog } from '../components/ReadingDialog';
import { ReadingHeader } from '../components/ReadingHeader';
import { ReadingText, useReadingPreferences } from '../components/ReadingPreferences';
import { Text } from '../components/ui/text';
import { formatLongDate, todayIso, validIso } from '../content';
import { monthQuery } from '../data';
import { cn } from '../lib/utils';
import { openDate, watchLocalDay } from '../local-day';
import { LITURGICAL_SWATCH } from '../theme';

function GreatDays({ days, month }: { days: Day[]; month: YearMonth }) {
	const { holy, first, fast } = highlights(days);
	const groups = [
		{ title: 'US holy days of obligation', days: holy },
		{ title: 'First-class days', days: first },
		{ title: 'SSPX fast days', days: fast }
	];
	return (
		<Dialog.Root>
			<Dialog.Trigger className={action} accessibilityLabel="The month’s great days">
				<PixelIcon name="calendar" className="bg-rubric" />
				<Text className="text-[17px]">Great days</Text>
			</Dialog.Trigger>
			<ReadingDialog title="Great days" description={monthLabel(month)}>
				<ScrollView contentContainerClassName="gap-5 px-4 py-4">
					{groups.map(group => (
						<View key={group.title} className="gap-1">
							<Text role="heading" aria-level={2} className="text-[18px] text-rubric">{group.title}</Text>
							{!group.days.length && <Text className="text-[17px] text-muted-foreground">None this month</Text>}
							{group.days.map(day => (
								<Link key={day.date} href={{ pathname: '/', params: { date: day.date } }} asChild>
									<Pressable className={cn(action, 'justify-start')}>
										<Text className="w-7 text-center text-[19px] text-rubric">{Number(day.date.slice(8))}</Text>
										<Text className="flex-1 font-heading text-[22px]">{feastName(day)}</Text>
									</Pressable>
								</Link>
							))}
						</View>
					))}
				</ScrollView>
			</ReadingDialog>
		</Dialog.Root>
	);
}

function DayCell({ day, weekday, wide, selected, today, chosen }: {
	day: Day; weekday: string; wide: boolean; selected: boolean; today: boolean; chosen: RefObject<ComponentRef<typeof View> | null>;
}) {
	const swatch = LITURGICAL_SWATCH[day.color];
	const marks = [day.holyDay && 'US Holy Day of Obligation', day.fast && 'SSPX Fast', day.abstinence && 'SSPX Abstinence'];
	const label = [formatLongDate(day.date), today && 'Today', feastName(day), COLORS[day.color], RANKS[day.rank], ...marks];
	return (
		<Link href={{ pathname: '/', params: { date: day.date } }} asChild>
			<Pressable ref={selected ? chosen : undefined} accessibilityLabel={label.filter(Boolean).join(', ')} aria-current={selected ? 'date' : undefined}
				className={cn('gap-2 rounded border-2 p-2 hover:bg-muted focus:bg-focus-bg active:bg-secondary',
					wide ? 'min-h-36 flex-1 border-border bg-card' : 'flex-row items-center border-transparent border-b-border py-3',
					selected && 'border-rubric', 'focus:border-ring')}>
				<View className={wide ? 'flex-row items-center justify-between' : 'w-12 items-center gap-1'}>
					{!wide && <Text className="text-[16px] text-muted-foreground">{weekday}</Text>}
					<Text className={cn('min-w-8 rounded-sm text-center text-[21px] leading-7', selected && 'bg-primary text-primary-foreground')}>
						{Number(day.date.slice(8))}
					</Text>
					{today && <Text className="text-[15px] text-rubric">Today</Text>}
				</View>
				<View className="flex-1 justify-between gap-2">
					<Text className="font-heading text-[22px] leading-[24px]">{feastName(day)}</Text>
					<ReadingText>
						<View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
							<View className="flex-row items-center gap-1.5">
								<View className="h-3 w-3 border border-gold" style={{ backgroundColor: swatch.bg }} />
								<Text className="text-[15px] text-muted-foreground">{COLORS[day.color]}</Text>
							</View>
							<Text className="text-[15px] text-muted-foreground">{RANKS[day.rank]}</Text>
							{day.holyDay && <Text className="text-[15px] text-rubric">✠ Holy day</Text>}
							{(day.fast || day.abstinence) && (
								<View className="max-w-full flex-row items-center gap-1.5">
									<PixelIcon name="fish" className="bg-rubric" />
									<Text className="shrink text-[15px] text-rubric">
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

function MonthDays({ month, days, date, today, wide, chosen }: {
	month: YearMonth; days: Day[]; date: string; today: string; wide: boolean; chosen: RefObject<ComponentRef<typeof View> | null>;
}) {
	const byDate = new Map(days.map(day => [day.date, day]));
	return (
		<View className={wide ? 'gap-1.5' : undefined}>
			{wide && <View className="flex-row gap-1.5">
				{WEEKDAYS.map(name => <Text key={name} className="flex-1 text-center text-[17px] text-muted-foreground">{name}</Text>)}
			</View>}
			{monthWeeks(month).map((week, row) => (
				<View key={row} className={wide ? 'flex-row gap-1.5' : undefined}>
					{week.map((iso, column) => {
						const day = iso && byDate.get(iso);
						const cell = day ? (
							<DayCell key={iso} day={day} weekday={WEEKDAYS[column]} wide={wide} selected={iso === date} today={iso === today} chosen={chosen} />
						) : null;
						// Keep padding and borders inside the column, including in weeks with empty slots.
						return wide ? <View key={column} className="flex-1">{cell}</View> : cell;
					})}
				</View>
			))}
		</View>
	);
}

export default function Calendar() {
	const { dark } = useReadingPreferences();
	const { width } = useWindowDimensions();
	const wide = width >= 1000;
	const params = useLocalSearchParams<{ date?: string; month?: string }>();
	const [today, setToday] = useState(todayIso);
	useEffect(() => watchLocalDay('Calendar', setToday), []);
	const date = openDate(validIso(params.date), today);
	const month = params.month && /^\d{4}-(0[1-9]|1[0-2])$/.test(params.month) ? clampMonth(monthOf(params.month)) : monthOf(date);
	const chosen = useRef<ComponentRef<typeof View>>(null);
	const current = sameMonth(month, monthOf(today));
	const { data, isError, refetch } = useQuery({
		...monthQuery(month.year, month.month)
	});

	function show(next: YearMonth) {
		const target = sameMonth(next, monthOf(date)) ? undefined : isoOf(next.year, next.month, 1).slice(0, 7);
		router.setParams({ month: target });
	}

	function arrow(delta: -1 | 1) {
		const disabled = !canShiftMonth(month, delta);
		return (
			<Pressable role="button" accessibilityLabel={delta < 0 ? 'Previous month' : 'Next month'} disabled={disabled}
				className={cn(action, disabled && 'opacity-40')} onPress={() => show(shiftMonth(month, delta))}>
				<PixelIcon name={delta < 0 ? 'left' : 'right'} />
			</Pressable>
		);
	}

	return (
		<PaperBackground>
			<SafeAreaView className="flex-1">
				<StatusBar style={dark ? 'light' : 'dark'} />
				<ReadingHeader date={date} />
				<View className="mx-auto w-full max-w-[560px] flex-row items-center justify-between px-3 py-3">
					{arrow(-1)}
					<Text role="heading" aria-level={1} accessibilityLiveRegion="polite" className="flex-1 text-center font-heading text-[34px]">
						{monthLabel(month)}
					</Text>
					{arrow(1)}
				</View>
				{data ? (
					<PageScroll key={monthLabel(month)} keep="calendar" place={monthLabel(month)} start={chosen} className="flex-1" contentContainerClassName="pb-10">
						<View className={cn('mx-auto w-full gap-3 px-3', wide ? 'max-w-[1320px]' : 'max-w-[680px]')}>
							<View className="flex-row items-center justify-center gap-3">
								<GreatDays month={month} days={data} />
								{!current && validIso(today) && (
									<Pressable role="button" className={action} onPress={() => show(monthOf(today))}>
										<Text className="text-[17px]">This month</Text>
									</Pressable>
								)}
							</View>
							<Text className="text-center text-[16px] text-muted-foreground">US holy days of obligation · SSPX fasting and abstinence</Text>
							<MonthDays month={month} days={data} date={date} today={today} wide={wide} chosen={chosen} />
						</View>
					</PageScroll>
				) : (
					<View className="flex-1 items-center justify-center gap-4">
						<Text className="text-[20px]">{isError ? 'This month could not be loaded.' : 'Oremus…'}</Text>
						{isError && <Pressable role="button" className={action} onPress={() => void refetch()}><Text>Try again</Text></Pressable>}
					</View>
				)}
			</SafeAreaView>
		</PaperBackground>
	);
}
