import { JESSE_TREE, jesseDayForDate, type JesseDay } from '@oremus/content/jesse-tree';
import * as Dialog from '@rn-primitives/dialog';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DropCapText } from '../components/DropCapText';
import { Frame } from '../components/Frame';
import { PaperBackground } from '../components/Paper';
import { PixelIcon } from '../components/PixelIcon';
import { splitCredit } from '../components/PrayerStanza';
import { action } from '../components/ReadingControls';
import { ReadingDialog } from '../components/ReadingDialog';
import { ReadingHeader } from '../components/ReadingHeader';
import { ReadingText, useReadingPreferences } from '../components/ReadingPreferences';
import { GoldRule, Separator } from '../components/ui/separator';
import { Text } from '../components/ui/text';
import { jesseMediaUri, todayIso, validIso } from '../content';
import { cn } from '../lib/utils';
import { openDate } from '../local-day';

function LookClosely({ entry }: { entry: JesseDay }) {
	return (
		<Text className="text-[18px] leading-[28px]">
			<Text className="text-rubric">Look closely: </Text>{entry.lookFor}
		</Text>
	);
}

function Painting({ entry, wide }: { entry: JesseDay; wide: boolean }) {
	const { width, height } = useWindowDimensions();
	const credit = splitCredit(entry.artCredit);
	const uri = jesseMediaUri(entry.art);
	return (
		<Dialog.Root style={wide ? { flex: 0.94 } : { height: Math.min(Math.max(300, height * 0.52), (width - 60) * entry.h / entry.w + 108) }}>
			<Dialog.Trigger className="flex-1 rounded border-2 border-transparent focus:border-ring" accessibilityLabel={entry.title + ': see it full screen'}>
				<Frame wrapCaption uri={uri} width={entry.w} height={entry.h} title={credit.work}
					subtitle={[credit.by, credit.kept].filter(Boolean).join(' · ')} />
			</Dialog.Trigger>
			<ReadingDialog full title={entry.title} description={entry.artCredit}>
				<Image source={{ uri }} resizeMode="contain" accessibilityLabel={credit.work} className="m-2 flex-1" />
				<ScrollView className="mx-auto max-h-[25%] w-full max-w-[840px] grow-0" contentContainerClassName="px-4 pb-4">
					<ReadingText><LookClosely entry={entry} /></ReadingText>
				</ScrollView>
			</ReadingDialog>
		</Dialog.Root>
	);
}

function AllDays({ active, onChoose }: { active: number; onChoose: (day: number) => void }) {
	const [open, setOpen] = useState(false);
	const progress = 'Day ' + active + ' of ' + JESSE_TREE.length;
	return (
		<Dialog.Root open={open} onOpenChange={setOpen}>
			<Dialog.Trigger className={action} accessibilityLabel={progress + ', all days'}>
				<PixelIcon name="menu" scale={1} />
				<Text className="text-[16px]">{progress}</Text>
			</Dialog.Trigger>
			<ReadingDialog title="The Jesse Tree" description={progress}>
				<ScrollView contentContainerClassName="p-3">
					{JESSE_TREE.map(entry => (
						<Pressable key={entry.day} role="button" aria-current={entry.day === active ? 'step' : undefined}
							className={cn(action, 'justify-start border-transparent', entry.day === active && 'bg-secondary')}
							onPress={() => { onChoose(entry.day); setOpen(false); }}>
							<Text className="w-6 text-right text-[17px] text-rubric">{entry.day}</Text>
							<Text className="flex-1 text-[18px] leading-6">{entry.title}</Text>
							{entry.day === active && <PixelIcon name="right" />}
						</Pressable>
					))}
				</ScrollView>
			</ReadingDialog>
		</Dialog.Root>
	);
}

export default function JesseTree() {
	const { dark } = useReadingPreferences();
	const { width } = useWindowDimensions();
	const wide = width >= 950;
	const params = useLocalSearchParams<{ date?: string; day?: string }>();
	const [today] = useState(todayIso);
	const date = openDate(validIso(params.date), today);
	const ownDay = jesseDayForDate(date) ?? 1;
	const requested = params.day && /^\d{1,2}$/.test(params.day) ? Number(params.day) : 0;
	const entry = JESSE_TREE[requested - 1] ?? JESSE_TREE[ownDay - 1];
	const previous = JESSE_TREE[entry.day - 2];
	const next = JESSE_TREE[entry.day];

	function choose(day: number) {
		router.setParams({ day: day === ownDay ? undefined : String(day) });
	}
	function back() {
		if (router.canGoBack()) router.back();
		else router.replace({ pathname: '/', params: { date } });
	}

	return (
		<PaperBackground>
			<SafeAreaView className="flex-1">
				<StatusBar style={dark ? 'light' : 'dark'} />
				<ReadingHeader date={date} onBack={back} />
				<View className={cn('mx-auto w-full flex-1', wide ? 'max-w-[1320px] flex-row gap-10 px-8 py-5' : 'max-w-[680px] px-4')}>
					{wide && <Painting entry={entry} wide />}
					<ScrollView key={entry.day} className="flex-1" contentContainerClassName="gap-4 pb-10 pt-4">
						<View className="gap-1">
							<Text className="text-[17px] text-rubric">The Jesse Tree · December {entry.day}</Text>
							<Text role="heading" aria-level={1} accessibilityLiveRegion="polite" className="font-heading text-[38px] leading-[42px]">
								{entry.title}
							</Text>
						</View>
						{!wide && <Painting entry={entry} wide={false} />}
						<View className="flex-row flex-wrap justify-between gap-2">
							<Text className="text-[17px]">Symbol: {entry.symbol}</Text>
							<Text className="text-[17px] text-rubric">{entry.scripture}</Text>
						</View>
						<ReadingText>
							<Text className="text-[19px] leading-[29px] text-muted-foreground">“{entry.verse}”</Text>
							<Separator />
							<DropCapText text={entry.story} size={60} className={wide ? 'text-[21px] leading-[34px]' : 'text-[19px] leading-[32px]'} />
							<Separator />
							<LookClosely entry={entry} />
						</ReadingText>
					</ScrollView>
				</View>
				<GoldRule />
				<View className="mx-auto w-full max-w-[840px] flex-row items-center gap-2 px-3 py-2">
					<Pressable role="button" className={cn(action, 'flex-1 px-1')} onPress={() => previous ? choose(previous.day) : back()}
						accessibilityLabel={previous ? 'Previous: Day ' + previous.day + ', ' + previous.title : 'Back to the day'}>
						<PixelIcon name="left" scale={1} />
						<Text className="shrink text-center text-[17px]">{previous ? 'Day ' + previous.day : 'Today'}</Text>
					</Pressable>
					<AllDays active={entry.day} onChoose={choose} />
					<Pressable role="button" className={cn(action, 'flex-1 px-1')} onPress={() => next ? choose(next.day) : back()}
						accessibilityLabel={next ? 'Next: Day ' + next.day + ', ' + next.title : 'Finish'}>
						<Text className="shrink text-center text-[17px]">{next ? 'Day ' + next.day : 'Finish'}</Text>
						<PixelIcon name="right" scale={1} />
					</Pressable>
				</View>
			</SafeAreaView>
		</PaperBackground>
	);
}
