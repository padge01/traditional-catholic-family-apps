import { PRAYER_CATEGORIES, PRAYER_LANGUAGES, prayerReading, prayersInCategory, type FamilyPrayer } from '@oremus/content/prayers';
import { useQuery } from '@tanstack/react-query';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Page, ReadingPage, Waiting } from '../components/Page';
import { PageScroll } from '../components/PageScroll';
import { PrayerSoundButton } from '../components/PrayerSoundButton';
import { PrayerStanza, splitCredit } from '../components/PrayerStanza';
import { ReadingChoices } from '../components/ReadingChoices';
import { ReadingText, useReadingPreferences } from '../components/ReadingPreferences';
import { Action, FOCUS } from '../components/ui/action';
import { Chooser } from '../components/ui/chooser';
import { Separator } from '../components/ui/separator';
import { Text } from '../components/ui/text';
import { prayerMediaUri, todayIso, validIso } from '../content';
import { dayQuery } from '../data';
import { inLanguage } from '../lib/language';
import { useLayout } from '../lib/layout';
import { cn } from '../lib/utils';
import { openDate } from '../local-day';
import { prayerNeighbours, seasonPrayers } from '../sequence';

const categories = PRAYER_CATEGORIES.map(({ id, label }) => ({ value: id, label }));

function Prayer({ date, prayer, list, onAll }: { date: string; prayer: FamilyPrayer; list: FamilyPrayer[]; onAll: () => void }) {
	const { columns, sideways } = useLayout();
	const { prayerLanguage, setPrayerLanguage } = useReadingPreferences();
	const reading = prayerReading(prayer, prayerLanguage);
	const credit = splitCredit(prayer.artCredit);
	const { previous, next } = prayerNeighbours(list, prayer.id) ?? { previous: prayer, next: prayer };
	return (
		<ReadingPage date={date} place={prayer.id}
			art={{ uri: prayerMediaUri(prayer.art), w: prayer.w, h: prayer.h, title: credit.work, by: [credit.by, credit.kept].filter(Boolean).join(' · ') }}
			foot={[previous, next].map((target, i) => (
				<Action key={i} icon={i ? undefined : 'left'} end={i ? 'right' : undefined} className="flex-1 px-2" accessibilityLabel={(i ? 'Next: ' : 'Previous: ') + target.title}
					onPress={() => router.setParams({ id: target.id })}>
					{target.title}
				</Action>
			))}
			head={<>
				<View className="flex-row flex-wrap items-center gap-2">
					<Action icon="left" className="pl-1" onPress={onAll}>All prayers</Action>
					<Chooser label="Prayer language" options={reading.options} value={reading.language} onChange={setPrayerLanguage} />
				</View>
				<View className="gap-1">
					<Text role="heading" aria-level={1} className={cn('font-heading', columns ? 'text-display' : 'text-heading')}>{prayer.title}</Text>
					<Text className="text-label text-rubric">{[prayer.when, prayer.seasonNote].filter(Boolean).join(' · ')}</Text>
				</View>
				{prayer.sound && <PrayerSoundButton responsive sound={prayer.sound} />}
			</>}>
			<ReadingText>
				<Text className="text-lead text-muted-foreground">{prayer.note}</Text>
				<Separator />
				{reading.notice && <Text className="text-label text-rubric">{reading.notice}</Text>}
				<View className={cn('gap-4', !sideways && 'border-l-2 border-gold pl-3')} {...inLanguage(reading.language)}>
					{reading.text.trim().split(/\n{2,}/).map((stanza, i) => (
						<PrayerStanza key={i} stanza={stanza.trim()} dropCap={i === 0} text={columns ? 'text-reading-lg' : 'text-reading'} />
					))}
				</View>
			</ReadingText>
			{prayer.sound && <Text className="text-fine text-muted-foreground">{prayer.sound.credit}</Text>}
		</ReadingPage>
	);
}

export default function Prayers() {
	const { width, full, columns: wide } = useLayout();
	const columns = width >= 1180 ? 5 : wide ? 4 : width >= 680 ? 3 : 2;
	const { prayerLanguage, setPrayerLanguage } = useReadingPreferences();
	const params = useLocalSearchParams<{ date?: string; category?: string; id?: string }>();
	const [today] = useState(todayIso);
	const date = openDate(validIso(params.date), today);
	const category = categories.find(c => c.value === params.category)?.value ?? 'all';
	const { data: day, isError, refetch } = useQuery(dayQuery(date));
	const data = useMemo(() => day && seasonPrayers(day.season), [day]);
	const visible = prayersInCategory(data ?? [], category);
	const active = data?.find(prayer => prayer.id === params.id);

	if (!data) return <Page date={date}><Waiting error={isError && 'These prayers could not be loaded.'} retry={refetch} /></Page>;
	if (active) {
		return <Prayer date={date} prayer={active} list={visible.includes(active) ? visible : data}
			onAll={() => { if (router.canGoBack()) router.back(); else router.setParams({ id: undefined }); }} />;
	}
	return (
		<Page date={date}>
			<PageScroll key={category} keep="prayers" place={category} className="flex-1" contentContainerClassName="pb-10">
				<View className={cn('mx-auto w-full max-w-[1320px] gap-4 pt-4', full ? 'px-8' : 'px-3')}>
					<View className="flex-row items-center justify-between">
						<Text role="heading" aria-level={1} className={cn('font-heading', full ? 'text-display' : 'text-heading')}>Daily Prayers</Text>
						<Text className="text-label text-muted-foreground">{visible.length} prayers</Text>
					</View>
					<View className="flex-row flex-wrap justify-between gap-3">
						<ReadingChoices label="Prayer category" options={categories} value={category}
							onChange={value => router.setParams({ category: value, id: undefined })} />
						<ReadingChoices label="Prayer language" options={PRAYER_LANGUAGES} value={prayerLanguage} onChange={setPrayerLanguage} />
					</View>
					<Separator />
					<View className="-mx-1 flex-row flex-wrap">
						{visible.map(prayer => (
							<View key={prayer.id} style={{ width: `${100 / columns}%` }} className="p-1">
								<Link push href={{ pathname: '/prayers', params: { date, category, id: prayer.id } }} asChild>
									<Pressable accessibilityLabel={prayer.title} className={cn('flex-1 gap-2 rounded-md border border-border bg-card p-2 hover:bg-muted active:bg-secondary', FOCUS)}>
										<View className="aspect-[4/3] w-full overflow-hidden rounded-sm border border-gold">
											<Image accessible={false} source={{ uri: prayerMediaUri(prayer.art) }} resizeMode="cover" className="h-full w-full" />
										</View>
										<Text className="font-heading text-section">{prayer.title}</Text>
										<Text className="text-fine text-muted-foreground">{prayer.when}</Text>
									</Pressable>
								</Link>
							</View>
						))}
					</View>
				</View>
			</PageScroll>
		</Page>
	);
}
