import { JESSE_TREE, jesseDayForDate } from '@oremus/content/jesse-tree';
import { COLORS, mysteriesFor, RANKS, feastName, plain, seasonLabel } from '@oremus/content/liturgy';
import { collectOf, gospelOf } from '@oremus/content/readings';
import type { Picture } from '@oremus/content/schema';
import * as Dialog from '@rn-primitives/dialog';
import { useQuery } from '@tanstack/react-query';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DropCapText } from '../components/DropCapText';
import { Frame } from '../components/Frame';
import { MissalBlock } from '../components/MissalBlock';
import { PaperBackground } from '../components/Paper';
import { PixelIcon } from '../components/PixelIcon';
import { action, ReadingChoices, ReadingControls } from '../components/ReadingControls';
import { ReadingDialog } from '../components/ReadingDialog';
import { ReadingText, useReadingPreferences } from '../components/ReadingPreferences';
import { TodaySections } from '../components/TodaySections';
import { GoldRule, Separator } from '../components/ui/separator';
import { Text } from '../components/ui/text';
import { FIRST_ISO, LAST_ISO, dayMediaUri, formatLongDate, loadDay, loadMass, loadPicture, loadStory, shiftIso, todayIso, validIso } from '../content';
import { cn } from '../lib/utils';
import { openDate, watchLocalDay } from '../local-day';
import { LITURGICAL_SWATCH } from '../theme';

async function readDay(date: string) {
	const day = await loadDay(date);
	if (!day) throw new Error('Day unavailable');
	const [art, story, mass] = await Promise.all([loadPicture(day.picture), loadStory(day), loadMass(day.mass)]);
	return { day, art, story, gospel: mass && gospelOf(mass), collect: mass && collectOf(mass) };
}

type Page = Awaited<ReturnType<typeof readDay>>;

function Painting({ art, wide }: { art: Picture; wide: boolean }) {
	const { width, height } = useWindowDimensions();
	const uri = dayMediaUri(art.file);
	return (
		<Dialog.Root style={wide ? { flex: 0.95 } : { height: Math.min(height * 0.53, (width - 60) * art.h / art.w + 96) }}>
			<Dialog.Trigger accessibilityLabel="View painting" className="flex-1 rounded border-2 border-transparent focus:border-ring">
				<Frame wrapCaption uri={uri} width={art.w} height={art.h} title={art.title} subtitle={art.by} />
			</Dialog.Trigger>
			<ReadingDialog full title={art.title} description={art.by}>
				<Image source={{ uri }} resizeMode="contain" accessibilityLabel={art.title} className="m-2 flex-1" />
				<ScrollView className="mx-auto max-h-[25%] w-full max-w-[840px] grow-0" contentContainerClassName="gap-2 px-4 pb-4">
					<ReadingText>
						{!!art.caption && <Text className="text-[18px] leading-7">{art.caption}</Text>}
						{!!art.kept && <Text className="text-[16px] text-muted-foreground">{art.kept}</Text>}
					</ReadingText>
				</ScrollView>
			</ReadingDialog>
		</Dialog.Root>
	);
}

function DayArrow({ before, date, onChange }: { before?: boolean; date: string; onChange: (date: string) => void }) {
	const disabled = date === (before ? FIRST_ISO : LAST_ISO);
	return (
		<Pressable role="button" accessibilityLabel={before ? 'Previous day' : 'Next day'} disabled={disabled}
			className={cn(action, disabled && 'opacity-40')} onPress={() => onChange(shiftIso(date, before ? -1 : 1))}>
			<PixelIcon name={before ? 'left' : 'right'} />
		</Pressable>
	);
}

function Reading({ data, wide }: { data: Page; wide: boolean }) {
	const [tab, setTab] = useState('Story');
	const { art, story, gospel, collect, day } = data;
	const jesse = jesseDayForDate(day.date);
	const swatch = LITURGICAL_SWATCH[day.color];
	const observances = [day.holyDay && 'US Holy Day of Obligation', day.fast && 'Fast', day.abstinence && 'Abstinence'].filter(Boolean);

	return (
		<View className="gap-5">
			<View className="gap-2">
				<Text className="text-[18px] text-muted-foreground">{seasonLabel(day)}</Text>
				<Text role="heading" aria-level={1} className={cn('font-heading', wide ? 'text-[44px] leading-[47px]' : 'text-[35px] leading-[38px]')}>
					{feastName(day)}
				</Text>
				<View className="flex-row flex-wrap items-center gap-2">
					<Text className="rounded-sm border border-border px-2 py-1 text-[16px]" style={{ backgroundColor: swatch.bg, color: swatch.ink }}>{COLORS[day.color]}</Text>
					<Text className="text-[17px] text-rubric">{[RANKS[day.rank], ...observances].join(' · ')}</Text>
				</View>
				{day.title ? <Text className="text-[18px] text-muted-foreground">{day.title}</Text> : null}
			</View>
			{!wide && art && <Painting art={art} wide={false} />}
			{jesse !== null && (
				<Link href={{ pathname: '/jesse-tree', params: { date: day.date } }} asChild>
					<Pressable className={cn(action, 'self-start')}>
						<PixelIcon name="tree" className="bg-rubric" />
						<Text className="shrink text-[17px]"><Text className="text-rubric">Jesse Tree · Day {jesse} </Text>{JESSE_TREE[jesse - 1].title}</Text>
						<PixelIcon name="right" scale={1} />
					</Pressable>
				</Link>
			)}
			<ReadingChoices label="Reading" options={['Story', 'Gospel'].map(value => ({ value, label: value }))} value={tab} onChange={setTab} />
			<ReadingText>
				{tab === 'Story' ? (
					<>
						{story && <DropCapText text={story} size={60} className={wide ? 'text-[21px] leading-[34px]' : 'text-[19px] leading-[32px]'} />}
						{art?.note && <>
							<Separator />
							<Text className="text-[18px] leading-[29px]"><Text className="text-rubric">Look closely: </Text>{art.note}</Text>
						</>}
					</>
				) : (
					<>
						{gospel ? <>
							<Text className="text-[17px] leading-6 text-rubric">{gospel.announce} · {gospel.reference}</Text>
							<MissalBlock lines={gospel.lines} withInitial />
						</> : <Text className="text-[18px]">No Gospel is available for this date.</Text>}
						{collect && <>
							<Separator />
							<Text className="text-[17px] text-rubric">The Collect of the day</Text>
							<MissalBlock lines={collect} />
						</>}
						{gospel && (
							<Link href={{ pathname: '/mass', params: { date: day.date } }} asChild>
								<Pressable className={cn(action, 'self-start')}>
									<Text className="text-[17px]">Read the Mass propers</Text>
									<PixelIcon name="right" scale={1} />
								</Pressable>
							</Link>
						)}
					</>
				)}
			</ReadingText>
			{day.commemorations.length > 0 && <>
				<Separator />
				<Text className="text-[17px] leading-6">Commemoration · {day.commemorations.map(plain).join(' · ')}</Text>
			</>}
		</View>
	);
}

export default function Today() {
	const { dark } = useReadingPreferences();
	const { width } = useWindowDimensions();
	const wide = width >= 950;
	const params = useLocalSearchParams<{ date?: string }>();
	const pinned = validIso(params.date);
	const setPinned = (date: string | null) => router.setParams({ date: date ?? undefined });
	const [today, setToday] = useState(todayIso);
	useEffect(() => watchLocalDay('Today', setToday), []);
	const date = openDate(pinned, today);
	const { data, isError, refetch } = useQuery({
		queryKey: ['day', date], queryFn: () => readDay(date), staleTime: Infinity, retry: 1
	});
	return (
		<PaperBackground>
			<SafeAreaView className="flex-1">
				<StatusBar style={dark ? 'light' : 'dark'} />
				<View className={cn('mx-auto w-full max-w-[1320px] gap-2 py-2', wide ? 'flex-row items-center justify-between px-8' : 'px-3')}>
					<View className={cn('flex-row items-center justify-between', wide && 'flex-1')}>
						<Text className="font-heading text-[38px] leading-[46px] text-rubric">Oremus</Text>
						<ReadingControls />
					</View>
					<View className={cn('flex-row items-center gap-2', wide && 'ml-8')}>
						<DayArrow before date={date} onChange={setPinned} />
						<Pressable role="button" accessibilityLabel="Go to today" onPress={() => setPinned(null)}
							className={cn('min-h-11 items-center justify-center rounded border border-transparent focus:border-ring', wide ? 'w-[290px]' : 'flex-1')}>
							<Text className="text-center text-[16px]">{formatLongDate(date)}</Text>
							{pinned && <Text className="text-[14px] text-rubric">Today</Text>}
						</Pressable>
						<DayArrow date={date} onChange={setPinned} />
					</View>
				</View>
				<GoldRule />
				{data ? (
					<View className={cn('mx-auto w-full flex-1', wide ? 'max-w-[1320px] flex-row gap-10 px-8 py-5' : 'max-w-[680px] px-4')}>
						{wide && data.art && <Painting art={data.art} wide />}
						<ScrollView key={date} className="flex-1" contentContainerClassName="pb-12 pt-4">
							<Reading data={data} wide={wide} />
						</ScrollView>
					</View>
				) : (
					<View className="flex-1 items-center justify-center gap-4">
						<Text className="text-[20px]">{isError ? 'This day could not be loaded.' : 'Oremus…'}</Text>
						{isError && <Pressable role="button" className={action} onPress={() => void refetch()}><Text>Try again</Text></Pressable>}
					</View>
				)}
				<GoldRule />
				<TodaySections date={date} mysteries={data && mysteriesFor(date, data.day.season).name} />
			</SafeAreaView>
		</PaperBackground>
	);
}
