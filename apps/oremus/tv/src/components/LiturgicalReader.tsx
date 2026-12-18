import type { Part } from '@oremus/content/mass';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { dayMediaUri, todayIso, validIso } from '../content';
import { readingDayQuery } from '../data';
import { inLanguage } from '../lib/language';
import { useLayout } from '../lib/layout';
import { cn } from '../lib/utils';
import { openDate } from '../local-day';
import { LiturgicalText, type Language } from './LiturgicalText';
import { OrderButton, OrderList } from './OrderList';
import { ReadingPage, Waiting } from './Page';
import { Action } from './ui/action';
import { Chooser } from './ui/chooser';
import { Separator } from './ui/separator';
import { Text } from './ui/text';

const languages: { value: Language; label: string }[] = [
	{ value: 'en', label: 'English' }, { value: 'la', label: 'Latin' }, { value: 'both', label: 'Both' }
];

export function useReadingDay() {
	const { date: requested } = useLocalSearchParams<{ date?: string }>();
	const [today] = useState(todayIso);
	const date = openDate(validIso(requested), today);
	const { data, isPending, isError, refetch } = useQuery(readingDayQuery(date));
	return { date, data, isPending, isError, refetch };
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

export function LiturgicalReader({ book, reader, title, subtitle, parts, active, pending, unavailable, retry, children }: ReaderProps) {
	const { date, data } = reader;
	const { full, columns, sideways } = useLayout();
	const [open, setOpen] = useState(false);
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
	function select(i: number) {
		router.setParams({ date, [book === 'Mass' ? 'part' : 'section']: i ? String(i + 1) : undefined });
	}

	if (!data || saved.isPending || pending) {
		return <ReadingPage date={date} waiting={<Waiting error={reader.isError && 'This day could not be loaded.'} retry={reader.refetch} />} />;
	}

	const { art } = data;
	const part = parts[active];
	const previous = parts[active - 1];
	const next = parts[active + 1];
	const back = (button: ReactNode) => <Link href={{ pathname: '/', params: { date } }} asChild>{button}</Link>;
	const progress = `${active + 1} of ${parts.length}`;
	const order = { label: 'The order of the ' + book, items: parts.map(item => item.title), active, onSelect: select };
	const orderTitle = book === 'Mass' ? 'Parts of Mass' : 'Sections of the Office';

	const foot = part && <>
		{/* On a computer the buttons stand under the words, where the Rosary has them. */}
		{columns && <View className="mr-8 flex-[0.9]" />}
		<View className="mx-auto max-w-[680px] flex-1 flex-row items-center gap-2">
			{previous
				? <Action icon="left" className="px-2" onPress={() => select(active - 1)} accessibilityLabel={'Previous: ' + previous.title} />
				: back(<Action icon="left" className="px-2" accessibilityLabel="Back to the day" />)}
			{!columns && <OrderButton {...order} title={orderTitle} button={progress} description={part.title} open={open} onOpenChange={setOpen} />}
			{next
				? <Action variant="primary" end="right" className={cn('flex-1', full && 'min-h-12')} onPress={() => select(active + 1)} accessibilityLabel={'Next: ' + next.title}>{'Next: ' + next.title}</Action>
				: back(<Action variant="primary" end="right" className={cn('flex-1', full && 'min-h-12')}>Back to the day</Action>)}
		</View>
	</>;

	return (
		<ReadingPage date={date} foot={foot} place={date + ':' + active} artLast
			art={art && { uri: dayMediaUri(art.file), w: art.w, h: art.h, title: art.title, by: art.by }}
			aside={part && (
				<>
					<Text className="pb-1 text-label text-rubric">{orderTitle} · {progress}</Text>
					<OrderList {...order} columns />
				</>
			)}
			head={<>
				<View className="flex-row flex-wrap gap-2">
					{children}
					{part && <Chooser label="Language" options={languages} value={language} onChange={chooseLanguage} />}
				</View>
				<View className="gap-1">
					<Text role="heading" aria-level={1} className={cn('font-heading', columns ? 'text-display' : 'text-heading')}>{title}</Text>
					{subtitle && <Text {...inLanguage('la')} className="text-label text-muted-foreground">{subtitle}</Text>}
				</View>
				{!sideways && <Separator />}
			</>}>
			{part ? <LiturgicalText part={part} language={language} /> : (
				<View className="items-start gap-4">
					<Text role="heading" aria-level={2} className="font-heading text-heading">{unavailable}</Text>
					{retry && <Action onPress={retry}>Try again</Action>}
					{back(<Action>Back to the day</Action>)}
				</View>
			)}
		</ReadingPage>
	);
}
