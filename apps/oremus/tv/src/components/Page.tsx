import { useQuery } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { type ComponentProps, type ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLayout } from '../lib/layout';
import { cn } from '../lib/utils';
import { PageScroll } from './PageScroll';
import { Painting, PaintingColumn, type Art } from './Painting';
import { PaperBackground } from './Paper';
import { useReadingPreferences } from './ReadingPreferences';
import { Ribbon } from './Ribbon';
import { dayQuery } from '../data';
import { Menu, SiteHeader } from './SiteHeader';
import { Action } from './ui/action';
import { GoldRule } from './ui/separator';
import { Text } from './ui/text';

type PageProps = {
	/** The open day; null on a page that has none. */
	date: string | null;
	children: ReactNode;
	/** The buttons kept in reach at the bottom. */
	foot?: ReactNode;
};

/** Every phone and web page: the paper, the header, the page, and its foot. */
export function Page({ date, foot, children, header = true }: PageProps & { header?: boolean }) {
	const { dark } = useReadingPreferences();
	const { full } = useLayout();
	return (
		<PaperBackground>
			<SafeAreaView className="flex-1">
				<StatusBar style={dark ? 'light' : 'dark'} />
				{header && <><SiteHeader date={date} /><GoldRule /></>}
				{children}
				{foot && <>
					<GoldRule />
					<View className={cn('mx-auto w-full max-w-[1320px] flex-row items-center gap-2', full ? 'px-8 py-3' : 'px-3 py-1.5')}>{foot}</View>
				</>}
			</SafeAreaView>
		</PaperBackground>
	);
}

/** What stands in a page's place while it loads, or when it cannot. */
export function Waiting({ error, retry }: { error?: string | false; retry: () => unknown }) {
	return (
		<View className="flex-1 items-center justify-center gap-4 px-5">
			<Text className="text-center text-lead">{error || 'Oremus…'}</Text>
			{error && <Action onPress={() => void retry()}>Try again</Action>}
		</View>
	);
}

/** The day's ribbon at the corner of the painting, where a phone on its side has no header to hang it from. */
function DayTab({ date }: { date: string | null }) {
	const { data: day } = useQuery({ ...dayQuery(date ?? ''), enabled: !!date });
	return day ? <Ribbon color={day.color} tab /> : null;
}

/**
 * A page to read or pray beside a painting. Two columns on a computer: the painting with any list under it, then the
 * words. One column on a phone or an upright tablet, the painting after the `head` or, with `artLast`, after the words.
 * On a phone's side, the painting beside the words.
 */
export function ReadingPage({ date, foot, art, aside, head, children, waiting, artLast, menuOnly, place = '', ...scroll }: Omit<PageProps, 'children'> & {
	children?: ReactNode;
	/** Stands alone under the header until there is something to read. The header stays, and the keyboard's place in it. */
	waiting?: ReactNode;
	art?: Art;
	aside?: ReactNode;
	head?: ReactNode;
	artLast?: boolean;
	/** On a phone's side only the menu stands over the words; the date is in it. */
	menuOnly?: boolean;
	/** A change of place opens the page at its top. */
	place?: string;
} & Pick<ComponentProps<typeof PageScroll>, 'keep'>) {
	const { width, height, sideways, columns } = useLayout();
	if (waiting) return <Page date={date}>{waiting}</Page>;
	if (sideways) {
		const words = (
			<PageScroll key={place} place={place} {...scroll} className="flex-1" contentContainerClassName={cn('gap-2 pb-6 pl-5 pr-4', menuOnly && 'pt-2')}>
				{!menuOnly && <SiteHeader date={date} ribbon={!art} />}
				{head}
				{children}
				{art && <Text className="text-fine text-muted-foreground">{[art.title, art.by].filter(Boolean).join(' · ')}</Text>}
			</PageScroll>
		);
		return (
			<Page date={date} foot={foot} header={false}>
				<View className="flex-1 flex-row">
					{art && (
						<View className="w-[34%] border-r border-gold pb-2 pl-9 pr-3 pt-2">
							<DayTab date={date} />
							<PaintingColumn art={art} caption={false} />
						</View>
					)}
					<View className="flex-1">
						{words}
						{menuOnly && <View className="absolute right-1 top-0 z-10"><Menu date={date} /></View>}
					</View>
				</View>
			</Page>
		);
	}
	if (columns) return (
		<Page date={date} foot={foot}>
			<View className="mx-auto w-full max-w-[1320px] flex-1 flex-row gap-10 px-8 pb-4 pt-6">
				{(art || aside) && (
					<View className="flex-[0.9]">
						<PaintingColumn art={art}>{aside && <View style={{ maxHeight: Math.round((height - 200) / 2) }}>{aside}</View>}</PaintingColumn>
					</View>
				)}
				<PageScroll key={place} place={place} {...scroll} className="flex-1" contentContainerClassName="gap-5 pb-8 pr-2">{head}{children}</PageScroll>
			</View>
		</Page>
	);
	const column = Math.min(width, 680) - 32;
	const artHeight = Math.round(height * (width < 600 && !artLast ? 0.44 : 0.62));
	const painting = art && <Painting art={art} room={{ w: column, h: artHeight }} />;
	return (
		<Page date={date} foot={foot}>
			<PageScroll key={place} place={place} {...scroll} className="flex-1" contentContainerClassName="mx-auto w-full max-w-[680px] gap-5 px-4 pb-10 pt-4">
				{head}
				{!artLast && painting}
				{children}
				{artLast && painting}
			</PageScroll>
		</Page>
	);
}
