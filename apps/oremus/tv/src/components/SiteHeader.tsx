import { feastName } from '@oremus/content/liturgy';
import { gildedInitial } from '@oremus/content/initials';
import * as Dialog from '@rn-primitives/dialog';
import { useQuery } from '@tanstack/react-query';
import { Link, router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FIRST_ISO, LAST_ISO, shiftIso, todayIso } from '../content';
import { dayQuery } from '../data';
import { bundledAssetUri } from '../lib/bundled-assets';
import { useLayout } from '../lib/layout';
import { cn } from '../lib/utils';
import { openDate } from '../local-day';
import { ChantLibrary } from './ChantLibrary';
import { DatePicker } from './DatePicker';
import { DayRubric } from './DayRubric';
import { PaperBackground } from './Paper';
import { PixelIcon } from './PixelIcon';
import { ReadingChoices } from './ReadingChoices';
import { useReadingPreferences } from './ReadingPreferences';
import { Ribbon } from './Ribbon';
import { Action, FOCUS } from './ui/action';
import { GoldRule } from './ui/separator';
import { Text } from './ui/text';

const SECTIONS = [
	{ path: '/', label: 'Today' },
	{ path: '/rosary', label: 'Rosary' },
	{ path: '/mass', label: 'Mass' },
	{ path: '/office', label: 'Office' },
	{ path: '/prayers', label: 'Prayers' },
	{ path: '/calendar', label: 'Calendar' },
	{ path: '/about', label: 'About' }
] as const;

const useSection = () => usePathname().replace(/(.)\/$/, '$1');

/** The day beside the open one, or a chosen day, on the same page; a place within the old day's page is left behind. */
function useDayNav(date: string) {
	const home = openDate(null, todayIso());
	const go = (target: string) => router.setParams({
		date: target === home ? undefined : target,
		mass: undefined, part: undefined, section: undefined, set: undefined, step: undefined, month: undefined, day: undefined
	});
	return { home, go, before: date > FIRST_ISO ? shiftIso(date, -1) : null, after: date < LAST_ISO ? shiftIso(date, 1) : null };
}

/** The date between a day back and a day on. */
function DayNav({ date, long, className }: { date: string; long: boolean; className?: string }) {
	const { home, go, before, after } = useDayNav(date);
	return (
		<View className={cn('flex-row items-center', className)}>
			<Action variant="ghost" icon="left" className="px-0" accessibilityLabel="Previous day" disabled={!before} onPress={() => before && go(before)} />
			{/* One width for every date, so the arrows stay where they are. */}
			<View className={cn('items-center', long ? 'w-[244px]' : 'min-w-[124px] flex-1')}>
				<DatePicker date={date} home={home} long={long} onChange={go} />
			</View>
			<Action variant="ghost" icon="right" className="px-0" accessibilityLabel="Next day" disabled={!after} onPress={() => after && go(after)} />
		</View>
	);
}

/** On a computer, ← and → turn the day, except where they already move something. */
function useArrowKeys(date: string | null) {
	const section = useSection();
	const { go, before, after } = useDayNav(date ?? FIRST_ISO);
	useEffect(() => {
		if (Platform.OS !== 'web' || !date || section === '/rosary') return;
		function onKey(event: KeyboardEvent) {
			if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
			if ((event.target as HTMLElement).closest('input, [role=dialog], [role=listbox], [role=group]')) return;
			const target = event.key === 'ArrowLeft' ? before : event.key === 'ArrowRight' ? after : null;
			if (target) go(target);
		}
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [date, section]);
}

/** The name, with its gilded initial; it always leads to today. */
function Wordmark({ small }: { small?: boolean }) {
	return (
		<Link href="/" asChild>
			<Pressable accessibilityLabel="Oremus, today" className={cn('flex-row items-end rounded border border-transparent', FOCUS)}>
				<Image accessible={false} source={{ uri: bundledAssetUri(gildedInitial('Oremus')!.path) }} className={cn('web:[image-rendering:pixelated]', small ? 'h-9 w-9' : 'h-11 w-11')} />
				<Text aria-hidden className={cn('font-heading text-rubric', small ? 'text-[34px] leading-[33px]' : 'text-[42px] leading-[40px]')}>remus</Text>
			</Pressable>
		</Link>
	);
}

/** Chant, the reading font, and day or evening pages. */
function Tools() {
	const { dark, toggleTheme, literata, toggleFont } = useReadingPreferences();
	return (
		<View className="flex-row items-center">
			<ChantLibrary />
			<Action variant="ghost" className={cn('px-0', literata && 'bg-secondary')} accessibilityLabel="Literata reading font" aria-pressed={literata} onPress={toggleFont}>
				<Text className={cn('text-lead', literata && 'font-reading')}>Aa</Text>
			</Action>
			<Action variant="ghost" className="px-0" icon={dark ? 'sun' : 'moon'} accessibilityLabel={dark ? 'Day' : 'Evening'} onPress={toggleTheme} />
		</View>
	);
}

/** Every section, and the reader's settings, behind one button on a phone. */
export function Menu({ date }: { date: string | null }) {
	const [open, setOpen] = useState(false);
	const { sideways } = useLayout();
	const section = useSection();
	const { data: day } = useQuery({ ...dayQuery(date ?? ''), enabled: !!date });
	const { dark, toggleTheme, literata, toggleFont } = useReadingPreferences();
	return (
		<Dialog.Root open={open} onOpenChange={setOpen}>
			<Dialog.Trigger asChild accessibilityLabel="Menu"><Action variant="ghost" icon="menu" className="px-0" /></Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Overlay focusable={false} className="absolute inset-0 bg-background" />
				<Dialog.Content className="absolute inset-0">
					<PaperBackground>
						<SafeAreaView className="flex-1">
							<View className="h-14 flex-row items-center justify-between pl-4 pr-1">
								<Wordmark />
								<Dialog.Title className="sr-only">Menu</Dialog.Title>
								<Dialog.Close asChild accessibilityLabel="Close"><Action variant="ghost" icon="close" className="px-0" /></Dialog.Close>
							</View>
							<GoldRule />
							<ScrollView contentContainerClassName="mx-auto w-full max-w-[560px] gap-4 px-4 py-4">
								{day && (
									<View className="gap-1">
										<Text className="font-heading text-section">{feastName(day)}</Text>
										<DayRubric day={day} color />
									</View>
								)}
								{date && sideways && <DayNav date={date} long />}
								<View role="navigation" accessibilityLabel="Sections">
									{SECTIONS.map(({ path, label }) => {
										const here = path === section;
										return (
											<Link key={path} href={{ pathname: path, params: date ? { date } : {} }} asChild>
												<Pressable aria-current={here ? 'page' : undefined} accessibilityLabel={label} onPress={() => setOpen(false)}
													className={cn('min-h-12 flex-row items-center border border-transparent border-b-border px-1 active:bg-secondary', FOCUS)}>
													<View className="w-8">{here && <PixelIcon name="cross" scale={1} className="bg-rubric" />}</View>
													<Text className="flex-1 text-reading">{label}</Text>
													{here ? <Text className="text-label text-rubric">Open now</Text> : <PixelIcon name="right" scale={1} className="bg-rubric" />}
												</Pressable>
											</Link>
										);
									})}
								</View>
								<ChantLibrary row />
								<View className="flex-row items-center gap-3">
									<Text className="w-8 text-center text-label">Aa</Text>
									<ReadingChoices label="Reading font" value={literata ? 'Literata' : 'Original'} onChange={toggleFont}
										options={[{ value: 'Original', label: 'Original' }, { value: 'Literata', label: 'Literata' }]} />
								</View>
								<View className="flex-row items-center gap-3">
									<View className="w-8 items-center"><PixelIcon name={dark ? 'moon' : 'sun'} /></View>
									<ReadingChoices label="Pages" value={dark ? 'Evening' : 'Day'} onChange={toggleTheme}
										options={[{ value: 'Day', label: 'Day' }, { value: 'Evening', label: 'Evening' }]} />
								</View>
							</ScrollView>
						</SafeAreaView>
					</PaperBackground>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}

/** A phone's header: the day's ribbon, the date between its arrows, and the menu. */
function Bar({ date, day, ribbon }: { date: string | null; day?: Parameters<typeof feastName>[0]; ribbon: boolean }) {
	return (
		<View className="z-10 h-14 w-full flex-row items-center pr-1">
			{ribbon && day && <Ribbon color={day.color} tab />}
			{date ? <DayNav date={date} long={false} className={cn('flex-1', ribbon && 'pl-8')} /> : <View className="flex-1 pl-4"><Wordmark /></View>}
			<Menu date={date} />
		</View>
	);
}

/**
 * The header of every phone and web page. A tablet or computer has the sections round the name, then the day: its date
 * between arrows, its feast and its class, with the ribbon hanging at the left. A phone has one bar.
 */
export function SiteHeader({ date, ribbon = true }: { date: string | null; ribbon?: boolean }) {
	const { width, full, columns } = useLayout();
	const section = useSection();
	const { data: day } = useQuery({ ...dayQuery(date ?? ''), enabled: !!date });
	useArrowKeys(date);
	if (!full) return <Bar date={date} day={day} ribbon={ribbon} />;

	const links = (from: number, to?: number) => SECTIONS.slice(from, to).map(({ path, label }) => {
		const here = path === section;
		return (
			<Link key={path} href={{ pathname: path, params: date ? { date } : {} }} asChild>
				<Pressable aria-current={here ? 'page' : undefined} className={cn('min-h-11 justify-center rounded border border-transparent hover:bg-muted', columns ? 'px-1.5' : 'px-1', FOCUS)}>
					{/* The mark hangs in the space before the name, or under it where the names stand closer, so no name moves. */}
					{here && (columns
						? <View className="absolute -left-2.5"><PixelIcon name="cross" scale={1} className="bg-rubric" /></View>
						: <View className="absolute inset-x-1 bottom-1.5 h-0.5 bg-rubric" />)}
					<Text className={cn('text-label', !here && 'text-muted-foreground')}>{label}</Text>
				</Pressable>
			</Link>
		);
	});
	const name = day && feastName(day);
	// A long name, or any on an upright tablet, takes two smaller lines in the same height.
	const long = !!name && (!columns || name.length > 44);
	return (
		<View className="z-10 mx-auto w-full max-w-[1320px]">
			{day && <Ribbon color={day.color} className="left-4 h-[124px]" />}
			{/* The name stands in the middle of a computer's header; on an upright tablet the sections need the icons' side too. */}
			<View className={cn('h-[60px] flex-row items-center justify-center pt-1', !columns && 'pl-16 pr-36')}>
				<View role="navigation" accessibilityLabel="Sections" className={cn('flex-row items-center', columns ? 'flex-1 gap-7' : 'gap-2')}>
					<View className={cn('flex-row', columns ? 'flex-1 justify-end gap-4' : 'gap-1.5')}>{links(0, 4)}</View>
					<Wordmark small={!columns} />
					<View className={cn('flex-row', columns ? 'flex-1 gap-4' : 'gap-1.5')}>{links(4)}</View>
				</View>
				<View className="absolute right-2 top-2"><Tools /></View>
			</View>
			<View role="group" accessibilityLabel="The day" className={cn('h-[50px] flex-row items-center pb-1 pl-16 pr-6', columns ? 'gap-6' : 'gap-3')}>
				{/* The date keeps its place whatever the feast; the feast stands in the middle, its class at the end. */}
				{date && <DayNav date={date} long={columns} className={cn('shrink-0', !columns && 'w-[220px]')} />}
				{day && <>
					<Text role={section === '/' ? 'heading' : undefined} aria-level={section === '/' ? 1 : undefined} numberOfLines={2}
						className={cn('flex-1 text-center font-heading', long ? 'text-[19px] leading-[20px]' : 'text-section')}>
						{name}
					</Text>
					<DayRubric day={day} short={!columns} className={cn('shrink-0 flex-nowrap justify-end', width >= 1200 && 'min-w-[372px]')} />
				</>}
			</View>
		</View>
	);
}
