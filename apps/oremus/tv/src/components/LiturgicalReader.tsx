import type { Part } from '@oremus/content/mass';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { dayMediaUri, FIRST_ISO, formatLongDate, LAST_ISO, loadDay, loadPicture, shiftIso, todayIso, validIso } from '../content';
import { cn } from '../lib/utils';
import { openDate } from '../local-day';
import { Frame } from './Frame';
import { LiturgicalOrder } from './LiturgicalOrder';
import { LiturgicalText, type Language } from './LiturgicalText';
import { PaperBackground } from './Paper';
import { PixelIcon } from './PixelIcon';
import { action, ReadingChoices, ReadingControls } from './ReadingControls';
import { useReadingPreferences } from './ReadingPreferences';
import { buttonVariants } from './ui/button';
import { GoldRule, Separator } from './ui/separator';
import { Text } from './ui/text';

const languages: { value: Language; label: string }[] = [
	{ value: 'en', label: 'English' }, { value: 'la', label: 'Latin' }, { value: 'both', label: 'Both' }
];

export function useReadingDay() {
	const { date: requested } = useLocalSearchParams<{ date?: string }>();
	const [today] = useState(todayIso);
	const date = openDate(validIso(requested), today);
	const [initialDate] = useState(date);
	const { data, isPending, isError, refetch } = useQuery({
		queryKey: ['reading-day', date], staleTime: Infinity, retry: 1,
		queryFn: async () => {
			const day = await loadDay(date);
			if (!day) throw new Error('Day unavailable');
			return { day, art: await loadPicture(day.picture).catch(() => undefined) };
		}
	});
	function back() {
		if (date === initialDate && router.canGoBack()) router.back();
		else router.replace({ pathname: '/', params: { date } });
	}
	return { date, today, back, data, isPending, isError, refetch };
}

type ReaderProps = {
	book: 'Mass' | 'Office';
	reader: ReturnType<typeof useReadingDay>;
	title: string;
	subtitle?: string;
	parts: Part[];
	active: number;
	pending: boolean;
	unavailable: string;
	retry?: () => void;
	children?: ReactNode;
};

function DateArrow({ date, before, change }: { date: string; before?: boolean; change: (date: string) => void }) {
	const disabled = date === (before ? FIRST_ISO : LAST_ISO);
	return (
		<Pressable role="button" accessibilityLabel={before ? 'Previous day' : 'Next day'} disabled={disabled}
			className={cn(action, disabled && 'opacity-40')} onPress={() => change(shiftIso(date, before ? -1 : 1))}>
			<PixelIcon name={before ? 'left' : 'right'} />
		</Pressable>
	);
}

export function LiturgicalReader({ book, reader, title, subtitle, parts, active, pending, unavailable, retry, children }: ReaderProps) {
	const { date, back, data } = reader;
	const { width, height } = useWindowDimensions();
	const wide = width >= 950;
	const { dark } = useReadingPreferences();
	const { lang } = useLocalSearchParams<{ lang?: string }>();
	const client = useQueryClient();
	const storageKey = book.toLowerCase() + '-lang';
	const saved = useQuery({
		queryKey: [storageKey], staleTime: Infinity,
		queryFn: () => AsyncStorage.getItem(storageKey).catch(() => null)
	});
	const language = languages.find(item => item.value === lang)?.value ??
		languages.find(item => item.value === saved.data)?.value ?? 'en';
	function chooseLanguage(value: Language) {
		client.setQueryData([storageKey], value);
		void AsyncStorage.setItem(storageKey, value).catch(() => undefined);
		router.setParams({ date, lang: value });
	}
	function changeDate(target: string) {
		router.setParams({ date: target, mass: undefined, part: undefined, section: undefined });
	}
	function select(i: number) {
		router.setParams({ date, [book === 'Mass' ? 'part' : 'section']: i ? String(i + 1) : undefined });
	}

	const art = data?.art;
	const painting = art && (
		<View style={wide ? { flex: 1.35 } : { height: Math.min(height * 0.52, (width - 60) * art.h / art.w + 96) }}>
			<Frame wrapCaption uri={dayMediaUri(art.file)} width={art.w} height={art.h} title={art.title} subtitle={art.by} />
		</View>
	);
	const part = parts[active];
	const previous = parts[active - 1];
	const next = parts[active + 1];
	const order = part && <LiturgicalOrder book={book} wide={wide} parts={parts} active={active} onSelect={select} />;
	const loading = reader.isPending || saved.isPending || (data && pending);
	return (
		<PaperBackground>
			<SafeAreaView className="flex-1">
				<StatusBar style={dark ? 'light' : 'dark'} />
				<View className={cn('mx-auto w-full max-w-[1320px] gap-2 py-2', wide ? 'flex-row items-center justify-between px-8' : 'px-3')}>
					<View className={cn('flex-row items-center justify-between', wide && 'flex-1')}>
						<Pressable role="button" accessibilityLabel="Back to Today" onPress={back}
							className="min-h-11 flex-row items-center rounded border border-transparent focus:border-ring">
							<PixelIcon name="left" className="bg-rubric" />
							<Text className="font-heading text-[34px] leading-[46px] text-rubric">{book}</Text>
						</Pressable>
						<ReadingControls />
					</View>
					<View className={cn('flex-row items-center gap-2', wide && 'ml-8')}>
						<DateArrow before date={date} change={changeDate} />
						<Pressable role="button" accessibilityLabel="Go to today" onPress={() => changeDate(openDate(null, reader.today))}
							className={cn('min-h-11 items-center justify-center rounded border border-transparent focus:border-ring', wide ? 'w-[290px]' : 'flex-1')}>
							<Text className="text-center text-[16px]">{formatLongDate(date)}</Text>
							{date !== reader.today && <Text className="text-[14px] text-rubric">Today</Text>}
						</Pressable>
						<DateArrow date={date} change={changeDate} />
					</View>
				</View>
				<GoldRule />
				{loading ? <View className="flex-1 items-center justify-center"><Text>Oremus…</Text></View> : (
					<View className={cn('mx-auto w-full flex-1', wide ? 'max-w-[1320px] flex-row gap-10 px-8 py-5' : 'max-w-[680px] px-4')}>
						{wide && (art || part) && <View className="flex-[0.85] gap-5">{painting}{order}</View>}
						<ScrollView key={date + ':' + active} className="flex-1" contentContainerClassName="gap-4 pb-10 pt-4">
							{data && <>
								<View className="gap-1">
									<Text className="text-[17px] text-rubric">{book === 'Office' ? 'Divine Office · Roman calendar' : 'Mass of the day'}</Text>
									<Text role="heading" aria-level={1} className="font-heading text-[38px] leading-[42px]">{title}</Text>
									{subtitle && <Text accessibilityLanguage="la" className="text-[17px] leading-6 text-muted-foreground">{subtitle}</Text>}
								</View>
								<View className="flex-row flex-wrap gap-3">
									{children}
									{part && <ReadingChoices compact label="Language" options={languages} value={language} onChange={chooseLanguage} />}
								</View>
							</>}
							<Separator />
							{part ? <LiturgicalText part={part} language={language} wide={wide} /> : (
								<View className="items-start gap-4">
									<Text role="heading" aria-level={2} className="font-heading text-[30px]">
										{reader.isError ? 'This day could not be loaded.' : unavailable}
									</Text>
									{(reader.isError || retry) && (
										<Pressable role="button" className={action} onPress={reader.isError ? () => void reader.refetch() : retry}>
											<Text>Try again</Text>
										</Pressable>
									)}
									<Pressable role="button" className={action} onPress={back}><Text>Back to the day</Text></Pressable>
								</View>
							)}
							{!wide && painting}
						</ScrollView>
					</View>
				)}
				{part && <>
					<GoldRule />
					<View className="mx-auto w-full max-w-[780px] flex-row gap-2 px-3 py-2">
						<Pressable role="button" className={cn(action, wide && 'flex-1')} onPress={previous ? () => select(active - 1) : back}
							accessibilityLabel={previous ? 'Previous: ' + previous.title : 'Back to the day'}>
							<PixelIcon name="left" scale={wide ? 1 : 2} />
							{wide && <Text numberOfLines={1} className="shrink text-[17px]">{previous?.title ?? 'Back to the day'}</Text>}
						</Pressable>
						{!wide && order}
						<Pressable role="button" className={cn(buttonVariants({ variant: 'default' }), 'min-h-11 flex-1 px-2 focus:border-ring active:opacity-80')}
							onPress={next ? () => select(active + 1) : back} accessibilityLabel={next ? 'Next: ' + next.title : 'Back to the day'}>
							<Text numberOfLines={1} className="shrink text-[17px] text-primary-foreground">{next ? 'Next: ' + next.title : 'Back to the day'}</Text>
							<PixelIcon name="right" scale={1} className="bg-primary-foreground" />
						</Pressable>
					</View>
				</>}
			</SafeAreaView>
		</PaperBackground>
	);
}
