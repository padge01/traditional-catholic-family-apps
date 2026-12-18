import {
	PRAYER_CATEGORIES, PRAYER_LANGUAGES, prayerReading, prayersForSeason, prayersInCategory, type FamilyPrayer
} from '@oremus/content/prayers';
import { useQuery } from '@tanstack/react-query';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Frame } from '../components/Frame';
import { PaperBackground } from '../components/Paper';
import { PixelIcon } from '../components/PixelIcon';
import { PrayerSoundButton } from '../components/PrayerSoundButton';
import { PrayerStanza, splitCredit } from '../components/PrayerStanza';
import { action, ReadingChoices, ReadingControls } from '../components/ReadingControls';
import { ReadingText, useReadingPreferences } from '../components/ReadingPreferences';
import { GoldRule, Separator } from '../components/ui/separator';
import { Text } from '../components/ui/text';
import { loadDay, prayerMediaUri, todayIso, validIso } from '../content';
import { deliveredPrayer } from '../lib/bundled-assets';
import { cn } from '../lib/utils';
import { openDate } from '../local-day';

const categories = PRAYER_CATEGORIES.map(({ id, label }) => ({ value: id, label }));

async function loadPrayers(date: string) {
	const day = await loadDay(date);
	if (!day) throw new Error('Day unavailable');
	return prayersForSeason(day.season).map(deliveredPrayer);
}

function Prayer({ prayer, list }: { prayer: FamilyPrayer; list: FamilyPrayer[] }) {
	const { width, height } = useWindowDimensions();
	const wide = width >= 950;
	const { prayerLanguage, setPrayerLanguage } = useReadingPreferences();
	const reading = prayerReading(prayer, prayerLanguage);
	const credit = splitCredit(prayer.artCredit);
	const index = list.indexOf(prayer);
	const previous = list[(index + list.length - 1) % list.length];
	const next = list[(index + 1) % list.length];
	const art = (
		<View style={wide ? { flex: 0.94 } : { height: Math.min(height * 0.49, (width - 60) * prayer.h / prayer.w + 100) }}>
			<Frame wrapCaption uri={prayerMediaUri(prayer.art)} width={prayer.w} height={prayer.h}
				title={credit.work} subtitle={[credit.by, credit.kept].filter(Boolean).join(' · ')} />
		</View>
	);
	return (
		<>
			<View className={cn('mx-auto w-full flex-1', wide ? 'max-w-[1320px] flex-row gap-10 px-8 py-5' : 'max-w-[680px] px-4')}>
				{wide && art}
				<ScrollView className="flex-1" contentContainerClassName="gap-4 pb-10 pt-4">
					<ReadingChoices compact label="Prayer language" options={reading.options} value={reading.language} onChange={setPrayerLanguage} />
					<View className="gap-1">
						<Text className="text-[17px] text-rubric">{prayer.when}</Text>
						<Text role="heading" aria-level={1} className="font-heading text-[38px] leading-[42px]">{prayer.title}</Text>
						{prayer.seasonNote && <Text className="text-[17px] text-rubric">{prayer.seasonNote}</Text>}
					</View>
					{prayer.sound && <PrayerSoundButton responsive sound={prayer.sound} />}
					{!wide && art}
					<ReadingText>
						<Text className="text-[17px] leading-[27px] text-muted-foreground">{prayer.note}</Text>
						<Separator />
						{reading.notice && <Text className="text-[17px] text-rubric">{reading.notice}</Text>}
						<View className="gap-4 border-l-2 border-gold pl-3" accessibilityLanguage={reading.language}>
							{reading.text.trim().split(/\n{2,}/).map((stanza, i) => (
								<PrayerStanza key={i} stanza={stanza.trim()} dropCap={i === 0} />
							))}
						</View>
					</ReadingText>
					{prayer.sound && <Text className="text-[15px] text-muted-foreground">{prayer.sound.credit}</Text>}
				</ScrollView>
			</View>
			<GoldRule />
			<View className="mx-auto w-full max-w-[780px] flex-row gap-2 px-3 py-2">
				{[previous, next].map((target, i) => (
					<Pressable key={i} role="button" accessibilityLabel={(i ? 'Next: ' : 'Previous: ') + target.title}
						className={cn(action, 'flex-1')} onPress={() => router.setParams({ id: target.id })}>
						{i === 0 && <PixelIcon name="left" scale={1} />}
						<Text className="shrink text-center text-[17px]">{target.title}</Text>
						{i === 1 && <PixelIcon name="right" scale={1} />}
					</Pressable>
				))}
			</View>
		</>
	);
}

export default function Prayers() {
	const { width } = useWindowDimensions();
	const columns = width >= 1180 ? 5 : width >= 950 ? 4 : width >= 680 ? 3 : 2;
	const { dark, prayerLanguage, setPrayerLanguage } = useReadingPreferences();
	const params = useLocalSearchParams<{ date?: string; category?: string; id?: string }>();
	const [today] = useState(todayIso);
	const date = openDate(validIso(params.date), today);
	const category = categories.find(c => c.value === params.category)?.value ?? 'all';
	const { data, isError, refetch } = useQuery({
		queryKey: ['prayers', date], queryFn: () => loadPrayers(date), staleTime: Infinity, retry: 1
	});
	const visible = prayersInCategory(data ?? [], category);
	const active = data?.find(prayer => prayer.id === params.id);

	function goBack() {
		if (router.canGoBack()) router.back();
		else if (active) router.setParams({ id: undefined });
		else router.replace({ pathname: '/', params: { date } });
	}

	return (
		<PaperBackground>
			<SafeAreaView className="flex-1">
				<StatusBar style={dark ? 'light' : 'dark'} />
				<View className="mx-auto w-full max-w-[1320px] flex-row items-center justify-between px-3 py-2">
					<Pressable role="button" accessibilityLabel={active ? 'All Prayers' : 'Back to Today'} onPress={goBack}
						className="min-h-11 flex-row items-center rounded border border-transparent focus:border-ring">
						<PixelIcon name="left" className="bg-rubric" />
						<Text className="font-heading text-[32px] leading-[46px] text-rubric">{active ? 'Prayers' : 'Today'}</Text>
					</Pressable>
					<ReadingControls />
				</View>
				<GoldRule />
				{!data ? (
					<View className="flex-1 items-center justify-center gap-4">
						<Text className="text-[20px]">{isError ? 'These prayers could not be loaded.' : 'Oremus…'}</Text>
						{isError && <Pressable role="button" className={action} onPress={() => void refetch()}><Text>Try again</Text></Pressable>}
					</View>
				) : active ? (
					<Prayer key={active.id} prayer={active} list={visible.includes(active) ? visible : data} />
				) : (
					<ScrollView className="flex-1" contentContainerClassName="pb-10">
						<View className="mx-auto w-full max-w-[1320px] gap-4 px-3 pt-4">
							<View className="flex-row items-center justify-between">
								<Text role="heading" aria-level={1} className="font-heading text-[38px]">Daily Prayers</Text>
								<Text className="text-[17px] text-muted-foreground">{visible.length} prayers</Text>
							</View>
							<View className={cn('gap-3', width >= 950 && 'flex-row flex-wrap justify-between')}>
								<ReadingChoices compact label="Prayer category" options={categories} value={category}
									onChange={value => router.setParams({ category: value, id: undefined })} />
								<ReadingChoices compact label="Prayer language" options={PRAYER_LANGUAGES} value={prayerLanguage} onChange={setPrayerLanguage} />
							</View>
							<Separator />
							<View className="flex-row flex-wrap">
								{visible.map(prayer => (
									<View key={prayer.id} style={{ width: `${100 / columns}%` }} className="p-1">
										<Link push href={{ pathname: '/prayers', params: { date, category, id: prayer.id } }} asChild>
											<Pressable accessibilityLabel={prayer.title} className="flex-1 gap-2 rounded-md border-2 border-border bg-card p-2 focus:border-ring active:bg-secondary">
												<View className="aspect-[4/3] w-full overflow-hidden rounded-sm border border-gold">
													<Image accessible={false} source={{ uri: prayerMediaUri(prayer.art) }} resizeMode="cover" className="h-full w-full" />
												</View>
												<Text className="font-heading text-[23px] leading-[25px]">{prayer.title}</Text>
												<Text className="text-[15px] leading-[19px] text-muted-foreground">{prayer.when}</Text>
											</Pressable>
										</Link>
									</View>
								))}
							</View>
						</View>
					</ScrollView>
				)}
			</SafeAreaView>
		</PaperBackground>
	);
}
