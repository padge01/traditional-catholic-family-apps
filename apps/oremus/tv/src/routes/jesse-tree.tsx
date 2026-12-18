import { JESSE_TREE, type JesseDay } from '@oremus/content/jesse-tree';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { DropCapText } from '../components/DropCapText';
import { OrderButton } from '../components/OrderList';
import { ReadingPage } from '../components/Page';
import { splitCredit } from '../components/PrayerStanza';
import { ReadingText } from '../components/ReadingPreferences';
import { Action } from '../components/ui/action';
import { Separator } from '../components/ui/separator';
import { Text } from '../components/ui/text';
import { jesseMediaUri, todayIso, validIso } from '../content';
import { useLayout } from '../lib/layout';
import { cn } from '../lib/utils';
import { openDate } from '../local-day';
import { jesseDay } from '../sequence';

const DAYS = JESSE_TREE.map(({ day, title }) => `${day} · ${title}`);

function LookClosely({ entry }: { entry: JesseDay }) {
	return <Text className="text-lead"><Text className="text-rubric">Look closely: </Text>{entry.lookFor}</Text>;
}

export default function JesseTree() {
	const { columns } = useLayout();
	const params = useLocalSearchParams<{ date?: string; day?: string }>();
	const [today] = useState(todayIso);
	const [open, setOpen] = useState(false);
	const date = openDate(validIso(params.date), today);
	const { entry, own, previous, next } = jesseDay(date, params.day);
	const credit = splitCredit(entry.artCredit);
	const progress = `Day ${entry.day} of ${JESSE_TREE.length}`;
	const choose = (day: number) => router.setParams({ day: day === own ? undefined : String(day) });
	const list = { label: 'All 25 days', items: DAYS, active: entry.day - 1, onSelect: (i: number) => choose(JESSE_TREE[i].day) };

	const turn = (target: JesseDay | undefined, name: string, arrow: { icon: 'left' } | { end: 'right' }) => target
		? <Action {...arrow} className="flex-1 px-1" accessibilityLabel={`${name}: Day ${target.day}, ${target.title}`} onPress={() => choose(target.day)}>{'Day ' + target.day}</Action>
		: <Link href={{ pathname: '/', params: { date } }} asChild><Action {...arrow} className="flex-1 px-1">Back to the day</Action></Link>;

	return (
		<ReadingPage date={date} place={String(entry.day)}
			art={{
				uri: jesseMediaUri(entry.art), w: entry.w, h: entry.h, title: credit.work, by: [credit.by, credit.kept].filter(Boolean).join(' · '),
				open: entry.title + ': see it full screen', details: <LookClosely entry={entry} />
			}}
			aside={<>
				<Text className="pb-1 text-label text-rubric">The Jesse Tree · {progress}</Text>
				{/* All 25 fit by number; their titles are behind the button at the foot. */}
				<View role="navigation" accessibilityLabel="All 25 days" className="flex-row flex-wrap gap-1.5 p-0.5">
					{JESSE_TREE.map(({ day, title }) => (
						<Action key={day} variant={day === entry.day ? 'primary' : 'outline'} className="min-h-10 min-w-10 px-0"
							accessibilityLabel={`Day ${day}, ${title}`} aria-current={day === entry.day ? 'step' : undefined} onPress={() => choose(day)}>
							{String(day)}
						</Action>
					))}
				</View>
			</>}
			head={
				<View className="gap-1">
					<Text className="text-label text-rubric">The Jesse Tree · December {entry.day}</Text>
					<Text role="heading" aria-level={1} accessibilityLiveRegion="polite" className={cn('font-heading', columns ? 'text-display' : 'text-heading')}>{entry.title}</Text>
				</View>
			}
			foot={
				<View className="mx-auto max-w-[840px] flex-1 flex-row items-center gap-2">
					{turn(previous, 'Previous', { icon: 'left' })}
					<OrderButton {...list} title="The Jesse Tree" button={progress} description={entry.title} open={open} onOpenChange={setOpen} />
					{turn(next, 'Next', { end: 'right' })}
				</View>
			}>
			<View className="flex-row flex-wrap justify-between gap-2">
				<Text className="text-label">Symbol: {entry.symbol}</Text>
				<Text className="text-label text-rubric">{entry.scripture}</Text>
			</View>
			<ReadingText>
				<Text className="text-lead text-muted-foreground">“{entry.verse}”</Text>
				<Separator />
				<DropCapText text={entry.story} size={60} className={columns ? 'text-reading-lg' : 'text-reading'} />
				<Separator />
				<LookClosely entry={entry} />
			</ReadingText>
		</ReadingPage>
	);
}
