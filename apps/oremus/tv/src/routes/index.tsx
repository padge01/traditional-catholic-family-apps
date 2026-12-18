import { JESSE_TREE, jesseDayForDate } from '@oremus/content/jesse-tree';
import { COLORS, feastName, mysteriesFor, plain, RANKS, seasonLabel } from '@oremus/content/liturgy';
import { HOURS } from '@oremus/content/office';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { DayRubric } from '../components/DayRubric';
import { DropCapText } from '../components/DropCapText';
import { MissalBlock } from '../components/MissalBlock';
import { ReadingPage, Waiting } from '../components/Page';
import { PixelIcon } from '../components/PixelIcon';
import { ReadingChoices } from '../components/ReadingChoices';
import { ReadingText } from '../components/ReadingPreferences';
import { Action, FOCUS } from '../components/ui/action';
import { Separator } from '../components/ui/separator';
import { Text } from '../components/ui/text';
import { dayMediaUri, todayIso, validIso } from '../content';
import { todayQuery, type TodayPage } from '../data';
import { useLayout } from '../lib/layout';
import { cn } from '../lib/utils';
import { openDate, watchLocalDay } from '../local-day';

function Reading({ data }: { data: TodayPage }) {
	const { columns } = useLayout();
	const [tab, setTab] = useState('Story');
	const { art, story, gospel, collect, day } = data;
	const jesse = jesseDayForDate(day.date);
	const text = columns ? 'text-reading-lg' : 'text-reading';

	return (
		<>
			<View className="flex-row flex-wrap items-center gap-x-4 gap-y-2">
				<ReadingChoices label="Reading" options={['Story', 'Gospel'].map(value => ({ value, label: value }))} value={tab} onChange={setTab} />
				<Text className="shrink text-label text-muted-foreground">{[seasonLabel(day), day.title].filter(Boolean).join(' · ')}</Text>
			</View>
			<ReadingText>
				{tab === 'Story' ? (
					<>
						{story && <DropCapText text={story} size={60} className={text} />}
						{art?.note && <>
							<Separator />
							<Text className="text-lead"><Text className="text-rubric">Look closely: </Text>{art.note}</Text>
						</>}
					</>
				) : (
					<>
						{gospel ? <>
							<Text className="text-label text-rubric">{gospel.announce} · {gospel.reference}</Text>
							<MissalBlock lines={gospel.lines} withInitial text={text} />
						</> : <Text className="text-lead">No Gospel is available for this date.</Text>}
						{collect && <>
							<Separator />
							<Text className="text-label text-rubric">The Collect of the day</Text>
							<MissalBlock lines={collect} text={text} />
						</>}
						{gospel && (
							<Link href={{ pathname: '/mass', params: { date: day.date } }} asChild>
								<Action end="right" className="self-start">Read the Mass propers</Action>
							</Link>
						)}
					</>
				)}
			</ReadingText>
			{jesse !== null && (
				<Link href={{ pathname: '/jesse-tree', params: { date: day.date } }} asChild>
					<Action icon="tree" iconClass="bg-rubric" end="right" className="min-h-12 justify-start">
						<Text className="flex-1"><Text className="text-rubric">Jesse Tree · Day {jesse} </Text>{JESSE_TREE[jesse - 1].title}</Text>
					</Action>
				</Link>
			)}
			{day.commemorations.length > 0 && <>
				<Separator />
				<Text className="text-label">Commemoration · {day.commemorations.map(plain).join(' · ')}</Text>
			</>}
		</>
	);
}

/** Tomorrow's feast, its colour and class: at the foot on a computer, under the reading on a phone. */
function Tomorrow({ day, end }: { day: NonNullable<TodayPage['next']>; end?: boolean }) {
	return (
		<Link href={{ pathname: '/', params: { date: day.date } }} asChild>
			<Pressable className={cn('min-h-11 shrink justify-center rounded border border-transparent px-1 hover:bg-muted', FOCUS, end && 'ml-auto items-end')}>
				<Text className="text-label text-muted-foreground"><Text className="text-rubric">Tomorrow </Text>{COLORS[day.color]} · {RANKS[day.rank]}</Text>
				<Text numberOfLines={end ? 1 : undefined} className="font-heading text-section">{feastName(day)}</Text>
			</Pressable>
		</Link>
	);
}

/** Where the day leads: its Rosary first, then its Mass and the Office. */
function Foot({ data, date }: { data: TodayPage; date: string }) {
	const { full, columns } = useLayout();
	const params = { date };
	const grow = !full && 'flex-1 px-1';
	return (
		<>
			<Link href={{ pathname: '/rosary', params }} asChild>
				<Action variant="primary" icon="beads" className={full ? 'min-h-12 px-5' : 'flex-[1.4] px-1'}>
					{full ? 'Pray the ' + mysteriesFor(date, data.day.season).name : 'Rosary'}
				</Action>
			</Link>
			<Link href={{ pathname: '/mass', params }} asChild><Action className={cn('min-h-12', grow)}>{full ? 'Mass of the day' : 'Mass'}</Action></Link>
			{full
				? <Link href={{ pathname: '/office', params }} asChild><Action className="min-h-12">{HOURS[1].name}</Action></Link>
				: <Link href={{ pathname: '/prayers', params }} asChild><Action className={cn('min-h-12', grow)}>Prayers</Action></Link>}
			{columns && data.next && <Tomorrow day={data.next} end />}
		</>
	);
}

export default function Today() {
	const { full, columns } = useLayout();
	const params = useLocalSearchParams<{ date?: string }>();
	const [today, setToday] = useState(todayIso);
	useEffect(() => watchLocalDay('Today', setToday), []);
	const date = openDate(validIso(params.date), today);
	const { data, isError, refetch } = useQuery(todayQuery(date));
	if (!data) return <ReadingPage date={date} waiting={<Waiting error={isError && 'This day could not be loaded.'} retry={refetch} />} />;
	const { day, art, next } = data;
	return (
		<ReadingPage date={date} keep="today" place={date} foot={<Foot data={data} date={date} />}
			art={art && {
				uri: dayMediaUri(art.file), w: art.w, h: art.h, title: art.title, by: art.by, open: 'View painting',
				details: <>
					{!!art.caption && <Text className="text-lead">{art.caption}</Text>}
					{!!art.kept && <Text className="text-label text-muted-foreground">{art.kept}</Text>}
				</>
			}}
			// The full header names the feast already.
			head={!full && (
				<View className="items-center gap-1">
					<Text role="heading" aria-level={1} className="text-center font-heading text-heading">{feastName(day)}</Text>
					<DayRubric day={day} color className="justify-center" />
				</View>
			)}>
			<Reading data={data} />
			{!columns && next && <><Separator /><Tomorrow day={next} /></>}
		</ReadingPage>
	);
}
