import { COLORS, feastName, RANKS } from '@oremus/content/liturgy';
import { chosen, massName } from '@oremus/content/mass';
import { HOURS, type Office } from '@oremus/content/office';
import type { Day, Mass, Picture } from '@oremus/content/schema';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { SpatialNavigationRoot, SpatialNavigationView } from 'react-tv-space-navigation';
import { useScreenFocus } from '../components/ChantContext';
import { Frame } from '../components/Frame';
import { MissalBlock } from '../components/MissalBlock';
import { PaperBackground } from '../components/Paper';
import { PixelIcon } from '../components/PixelIcon';
import { ReadingIndex } from '../components/ReadingIndex';
import { TVHeader, type TVHeaderProps } from '../components/TVHeader';
import { Button } from '../components/ui/button';
import { FocusSlot } from '../components/ui/focus-slot';
import { GoldRule, Separator } from '../components/ui/separator';
import { Text } from '../components/ui/text';
import { ToggleGroup, type ToggleOption } from '../components/ui/toggle-group';
import { dayMediaUri, FIRST_ISO, formatLongDate, LAST_ISO, shiftIso } from '../content';
import { massQuery, officeQuery, readingDayQuery, retryOffice, type MassView } from '../data';
import { subscribeBack } from '../lib/remote';
import { massForm, readingPages, samePart, turnPage, type ReadingLanguage, type ReadingPosition } from '../reading';

type Book = 'Mass' | 'Office';
type ReadingScreenProps = TVHeaderProps & {
	active: Book;
	date: string;
	onChangeDate: (date: string) => void;
	onBack: () => void;
	preview?: URLSearchParams;
};

const languages: ToggleOption<ReadingLanguage>[] = [
	{ value: 'en', label: 'English' },
	{ value: 'la', label: 'Latin' }
];
const views: ToggleOption<MassView>[] = [
	{ value: 'full', label: 'Full Mass' },
	{ value: 'propers', label: 'Propers only' }
];

type BookData = {
	day: Day;
	art?: Picture;
	full?: Mass;
	propers?: Mass;
	office?: Office;
};

export function ReadingScreen({ date, onChangeDate, onBack, preview, ...header }: ReadingScreenProps) {
	const focused = useScreenFocus();
	const isOffice = header.active === 'Office';
	const [hour, setHour] = useState(() => HOURS.find(({ id }) => id === preview?.get('hour')) ?? HOURS[1]);
	const [language, setLanguage] = useState<ReadingLanguage>(preview?.get('lang') === 'la' ? 'la' : 'en');
	const [view, setView] = useState<MassView>(preview?.get('view') === 'full' ? 'full' : 'propers');
	const [form, setForm] = useState(preview?.get('mass') ?? null);
	const [position, setPosition] = useState<ReadingPosition>();
	const [menu, setMenu] = useState<'hour' | 'form' | 'section' | null>(null);
	const client = useQueryClient();
	const reading = useQuery(readingDayQuery(date));
	const massId = reading.data?.day.mass;
	const full = useQuery({ ...massQuery(date, 'full', massId), enabled: !isOffice && !!massId });
	const propers = useQuery({ ...massQuery(date, 'propers', massId), enabled: !isOffice && !!massId });
	const office = useQuery({ ...officeQuery(client, date, hour.id), enabled: isOffice && reading.isSuccess });
	const loading = reading.isPending || (reading.isSuccess && (isOffice ? office.isPending : !!massId && (full.isPending || propers.isPending)));
	const failed = reading.isError || (isOffice ? office.isError : full.isError || propers.isError);
	function retry() {
		if (reading.isError) void reading.refetch();
		else if (isOffice) retryOffice(client, office.refetch);
		else for (const query of [full, propers]) if (query.isError) void query.refetch();
	}
	// undefined while loading, null when the day itself could not be read.
	const book = useMemo<BookData | null | undefined>(() => {
		if (loading) return undefined;
		if (!reading.data) return null;
		if (isOffice) return { ...reading.data, office: office.data ?? undefined };
		return { ...reading.data, full: full.data ?? undefined, propers: propers.data ?? undefined };
	}, [loading, reading.data, isOffice, office.data, full.data, propers.data]);

	useEffect(() => {
		if (!focused || menu) return;
		return subscribeBack(() => {
			onBack();
			return true;
		});
	}, [focused, menu, onBack]);

	const mass = book?.[view] ?? book?.propers ?? book?.full;
	const selected = useMemo(() => mass && massForm(mass, form), [mass, form]);
	const sections = useMemo(
		() => readingPages(book?.office?.parts ?? selected?.parts ?? [], language),
		[book, selected, language]
	);
	const section = position?.section ?? chosen(preview?.get(isOffice ? 'section' : 'part') ?? null, sections.length, 0);
	const current = sections[section];
	const page = position?.page ?? chosen(preview?.get('page') ?? null, current?.pages.length ?? 0, 0);
	const previous = turnPage(sections, { section, page }, -1);
	const next = turnPage(sections, { section, page }, 1);
	const unit = isOffice ? 'section' : 'part';
	const progress = current && `${isOffice ? 'Section' : 'Part'} ${section + 1} of ${sections.length} · Page ${page + 1} of ${Math.max(1, current.pages.length)}`;
	const formLabels = mass?.masses.map(({ name }) => massName(name)) ?? [];
	const hourLabel = language === 'la' ? hour.latin : hour.name;
	const closeMenu = () => setMenu(null);

	function changeDate(direction: -1 | 1) {
		setForm(null);
		setPosition({ section: 0, page: 0 });
		onChangeDate(shiftIso(date, direction));
	}

	function changeMass(target: Mass, choice: string | null) {
		setPosition({ section: samePart(selected?.parts ?? [], section, massForm(target, choice).parts), page: 0 });
		setForm(choice);
	}

	function changeView(choice: MassView) {
		const target = book?.[choice];
		if (choice === view || !target) return;
		changeMass(target, form);
		setView(choice);
	}

	function changeLanguage(choice: ReadingLanguage) {
		if (choice === language) return;
		setLanguage(choice);
		setPosition({ section, page: 0 });
	}

	function choose(index: number) {
		if (menu === 'hour') {
			if (hour !== HOURS[index]) {
				setHour(HOURS[index]);
				setPosition({ section: 0, page: 0 });
			}
		} else if (menu === 'form' && mass) {
			changeMass(mass, String(index + 1));
		} else {
			setPosition({ section: index, page: 0 });
		}
		closeMenu();
	}

	return (
		<SpatialNavigationRoot isActive={focused}>
			<PaperBackground>
				<SpatialNavigationView direction="vertical" style={{ flex: 1 }}>
					<TVHeader {...header} ribbonColor={book?.day.color ?? header.ribbonColor} />
					<View className="min-h-0 flex-1 flex-row gap-11 px-11 py-4">
						<View className="w-[36%] items-center gap-2">
							<Text className="text-[18px] text-rubric">{formatLongDate(date)}</Text>
							<Text numberOfLines={2} className="h-[72px] text-center font-heading text-[32px] leading-[36px]">
								{book && (book.office?.title || feastName(book.day))}
							</Text>
							<View className="min-h-0 w-full flex-1">
								{book?.art && (
									<Frame uri={dayMediaUri(book.art.file)} width={book.art.w} height={book.art.h} title={book.art.title} subtitle={book.art.by} />
								)}
							</View>
							<Text numberOfLines={1} className="h-[24px] text-[17px] text-muted-foreground">
								{book && `${book.office?.rank || RANKS[book.day.rank]} · ${COLORS[book.day.color]}`}
							</Text>
						</View>
						<View className="flex-1 gap-3 pt-1">
							<SpatialNavigationView direction="horizontal">
								<View className="h-[48px] w-full flex-row items-center justify-between gap-2">
									<FocusSlot>
										{isOffice ? (
											<Button variant="outline" size="sm" label={`Hour: ${hourLabel}`} accessibilityLabel={`Choose hour: ${hourLabel}`} onPress={() => setMenu('hour')} />
										) : book?.full && book.propers ? (
											<ToggleGroup compact options={views} value={view} accessibilityLabel="Mass text" onValueChange={changeView} />
										) : (
											<Text className="text-[18px] text-rubric">{book?.propers ? 'Mass propers only' : book?.full ? 'Full Mass' : 'Mass'}</Text>
										)}
									</FocusSlot>
									<FocusSlot>
										{selected && formLabels.length > 1 && (
											<Button variant="outline" size="sm" label={formLabels[selected.index]} accessibilityLabel={`Choose Mass: ${formLabels[selected.index]}`} onPress={() => setMenu('form')} />
										)}
									</FocusSlot>
									<FocusSlot>
										{(isOffice || book !== undefined) && (
											<ToggleGroup compact options={languages} value={language} accessibilityLabel="Language" onValueChange={changeLanguage} />
										)}
									</FocusSlot>
								</View>
							</SpatialNavigationView>
							<Separator />
							<View className="gap-1" accessibilityLiveRegion="polite">
								<Text className="text-[17px] text-rubric">{progress ?? (isOffice ? 'Divine Office' : 'Mass of the day')}</Text>
								<Text accessibilityRole="header" numberOfLines={2} className="font-heading text-[34px] leading-[38px]">
									{current?.title ?? (book === undefined ? 'Loading…' : isOffice ? `${hourLabel} unavailable` : 'Mass unavailable')}
								</Text>
							</View>
							<View className="min-h-0 flex-1" accessibilityLanguage={language}>
								{current?.pages[page] ? (
									<MissalBlock lines={current.pages[page]} withInitial={page === 0} />
								) : book !== undefined && !current && failed ? (
									<View className="items-start gap-4">
										<Text className="text-[21px] leading-[31px] text-muted-foreground">
											{isOffice ? 'This hour could not be loaded.' : 'This Mass could not be loaded.'}
										</Text>
										<Button variant="outline" label="Try again" onPress={retry} />
									</View>
								) : book !== undefined && (
									<Text className="text-[21px] leading-[31px] text-muted-foreground">
										{current ? `No ${language === 'la' ? 'Latin' : 'English'} text for this ${unit}.` : isOffice ? 'No text for this hour. Choose another hour or day.' : 'No Mass text for this date. Choose another day.'}
									</Text>
								)}
							</View>
						</View>
					</View>
					<GoldRule />
					<SpatialNavigationView direction="horizontal">
						<View className="w-full flex-row items-center justify-between px-9 py-3">
							<Button disabled={date <= FIRST_ISO} onPress={() => changeDate(-1)} accessibilityLabel="Previous day">
								<PixelIcon name="left" /><Text>Previous day</Text>
							</Button>
							<View className="flex-row items-center gap-3">
								<Button variant="outline" className="w-[190px]" disabled={!previous} label={page ? 'Previous page' : `Previous ${unit}`} onPress={() => setPosition(previous)} />
								<Button variant="outline" disabled={!current} onPress={() => setMenu('section')} accessibilityLabel={isOffice ? 'Choose section' : 'Choose Mass part'}>
									<PixelIcon name="menu" /><Text>{isOffice ? 'Sections' : 'Parts of Mass'}</Text>
								</Button>
								<Button variant="default" className="w-[190px]" defaultFocus disabled={book === undefined} label={!next ? 'Back to Today' : next.section === section ? 'Next page' : `Next ${unit}`} onPress={() => next ? setPosition(next) : onBack()} />
							</View>
							<Button disabled={date >= LAST_ISO} onPress={() => changeDate(1)} accessibilityLabel="Next day">
								<Text>Next day</Text><PixelIcon name="right" />
							</Button>
						</View>
					</SpatialNavigationView>
				</SpatialNavigationView>
				{menu && (
					<ReadingIndex
						title={menu === 'hour' ? 'Choose an hour' : menu === 'form' ? 'Choose a Mass' : isOffice ? hourLabel : 'Parts of Mass'}
						labels={menu === 'hour' ? HOURS.map(({ name, latin, when }) => `${name} · ${latin} · ${when}`) : menu === 'form' ? formLabels : sections.map(({ title }) => title)}
						active={menu === 'hour' ? HOURS.indexOf(hour) : menu === 'form' ? selected?.index ?? 0 : section}
						onChoose={choose}
						onClose={closeMenu}
					/>
				)}
			</PaperBackground>
		</SpatialNavigationRoot>
	);
}
