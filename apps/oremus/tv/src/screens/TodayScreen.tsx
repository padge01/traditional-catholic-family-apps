import { useCallback, useEffect, useState } from 'react';
import { Image, Platform, Text, View } from 'react-native';
import { COLORS, RANKS, feastName, mysteriesFor, plain, seasonLabel } from '@oremus/content/liturgy';
import { collectOf, gospelOf } from '@oremus/content/readings';
import type { Day, Line, Mass, Picture } from '@oremus/content/schema';
import { DropCapText } from '../components/DropCapText';
import { Frame } from '../components/Frame';
import { GoldRule, PaperBackground } from '../components/Paper';
import { PixelIcon } from '../components/PixelIcon';
import { Ribbon } from '../components/Ribbon';
import { SegmentedControl } from '../components/SegmentedControl';
import { TVButton } from '../components/TVButton';
import { FIRST_ISO, LAST_ISO, dayMediaUri, formatLongDate, loadDay, loadMass, loadPicture, loadStory, shiftIso, todayIso } from '../content';
import { focusPreferred, useBackHandler } from '../focus';
import { paginateMissalLines } from '../pagination';
import { FONTS, LITURGICAL_SWATCH, type Mode, type Palette } from '../theme';

const oremusO = require('../../assets/O.png');

function RichLine({ text, rubric, palette }: { text: string; rubric?: boolean; palette: Palette }) {
	const parts = text.split(/\{\{(.*?)\}\}/);
	return (
		<>
			{parts.map((part, i) =>
				i % 2 ? (
					<Text key={i} style={{ color: rubric ? palette.ink : palette.rubric }}>
						{part}
					</Text>
				) : (
					<Text key={i}>{part}</Text>
				)
			)}
		</>
	);
}

function MissalBlock({ lines, withInitial, palette }: { lines: Line[]; withInitial?: boolean; palette: Palette }) {
	const firstTextIndex = withInitial ? lines.findIndex((l) => typeof l === 'string' && !l.includes('{{')) : -1;
	return (
		<View style={{ gap: 11 }}>
			{lines.map((l, i) => {
				if (l === 0) return null;
				if (typeof l === 'string') {
					if (i === firstTextIndex) {
						return <DropCapText key={i} text={l} palette={palette} fontSize={21} lineHeight={31} />;
					}
					return (
						<Text key={i} style={{ fontFamily: FONTS.sans, fontSize: 21, lineHeight: 31, color: palette.ink }}>
							<RichLine text={l} palette={palette} />
						</Text>
					);
				}
				if (l[0] === 'r') {
					return (
						<Text key={i} style={{ fontFamily: FONTS.sans, fontSize: 18, lineHeight: 26, color: palette.rubric }}>
							<RichLine text={l[1]} rubric palette={palette} />
						</Text>
					);
				}
				if (l[0] === 'm') {
					return (
						<Text key={i} style={{ fontFamily: FONTS.sans, fontSize: 21, lineHeight: 31, color: palette.ink }}>
							<Text style={{ color: palette.rubric }}>{l[1]} </Text>
							<RichLine text={l[2]} palette={palette} />
						</Text>
					);
				}
				return (
					<Text key={i} style={{ fontFamily: FONTS.sans, fontSize: 18, lineHeight: 26, color: l[0] === 'h' ? palette.rubric : palette.ink }}>
						<RichLine text={l[1]} palette={palette} />
					</Text>
				);
			})}
		</View>
	);
}

export interface TodayScreenProps {
	date: string;
	onChangeDate: (iso: string) => void;
	onOpenRosary: () => void;
	mode: Mode;
	onToggleMode: () => void;
	palette: Palette;
}

export function TodayScreen({ date, onChangeDate, onOpenRosary, mode, onToggleMode, palette }: TodayScreenProps) {
	const [day, setDay] = useState<Day | null>(null);
	const [nextDay, setNextDay] = useState<Day | null>(null);
	const [art, setArt] = useState<Picture | null>(null);
	const [story, setStory] = useState<string | null>(null);
	const [mass, setMass] = useState<Mass | null>(null);
	const [tab, setTab] = useState<'story' | 'gospel'>('story');
	const [gospelPage, setGospelPage] = useState(0);
	const [artOpen, setArtOpen] = useState(false);

	useEffect(() => {
		let cancelled = false;
		setTab('story');
		setGospelPage(0);
		setArtOpen(false);
		(async () => {
			const [d, nxt] = await Promise.all([loadDay(date), loadDay(shiftIso(date, 1))]);
			if (cancelled || !d) return;
			const [pic, tale, m] = await Promise.all([loadPicture(d.picture), loadStory(d), loadMass(d.mass)]);
			if (cancelled) return;
			setDay(d);
			setNextDay(nxt ?? null);
			setArt(pic ?? null);
			setStory(tale ?? null);
			setMass(m ?? null);
			focusPreferred(60);
		})();
		return () => {
			cancelled = true;
		};
	}, [date]);

	useBackHandler(
		useCallback(() => {
			if (artOpen) {
				setArtOpen(false);
				focusPreferred(40);
				return true;
			}
			if (tab === 'gospel') {
				setTab('story');
				return true;
			}
			return false;
		}, [artOpen, tab])
	);

	if (!day) {
		return (
			<PaperBackground palette={palette} style={{ alignItems: 'center', justifyContent: 'center' }}>
				<Text style={{ fontFamily: FONTS.heading, fontSize: 38, color: palette.rubric }}>Oremus</Text>
			</PaperBackground>
		);
	}

	const prevIso = shiftIso(date, -1);
	const nextIso = shiftIso(date, 1);
	const hasPrev = prevIso >= FIRST_ISO;
	const hasNext = nextIso <= LAST_ISO;
	const isToday = date === todayIso();
	const mysteries = mysteriesFor(date, day.season);
	const gospel = mass ? gospelOf(mass) : undefined;
	const collect = mass ? collectOf(mass) : undefined;
	const readingLines: Line[] = [
		...(gospel ? [['h', `${gospel.announce}${gospel.reference ? `  ${gospel.reference}` : ''}`] as Line, ...gospel.lines] : []),
		...(collect ? [['h', 'The Collect of the day'] as Line, ...collect] : [])
	];
	const gospelPages = paginateMissalLines(readingLines, 430);
	const clampedGospelPage = Math.min(gospelPage, Math.max(0, gospelPages.length - 1));

	const feastTitle = feastName(day);
	const titleFontSize = feastTitle.length > 52 ? 28 : feastTitle.length > 36 ? 33 : 38;
	const nextSwatch = nextDay ? LITURGICAL_SWATCH[nextDay.color] : null;

	return (
		<PaperBackground palette={palette}>
			{/* Hanging silk liturgical ribbon from the very top edge */}
			<Ribbon color={day.color} palette={palette} />

			{/* Calm missal header */}
			<View
				style={{
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'space-between',
					paddingLeft: 80,
					paddingRight: 24,
					paddingVertical: 10,
					gap: 16
				}}
			>
				<View style={{ flexDirection: 'row', alignItems: 'flex-end', width: 136 }}>
					<Image source={oremusO} style={{ width: 34, height: 34 }} resizeMode="contain" />
					<Text style={{ fontFamily: FONTS.heading, fontSize: 35, lineHeight: 34, color: palette.rubric }}>remus</Text>
				</View>

				<View style={{ flex: 1, alignItems: 'center' }}>
					<Text numberOfLines={1} style={{ fontFamily: FONTS.heading, fontSize: titleFontSize, lineHeight: titleFontSize + 4, color: palette.ink }}>
						{feastTitle}
					</Text>
					<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
						<Text style={{ fontFamily: FONTS.sans, fontSize: 16, color: palette.muted }}>{formatLongDate(date)}</Text>
						<Text style={{ fontFamily: FONTS.sans, fontSize: 16, color: palette.rubric }}>
							{RANKS[day.rank]} · {seasonLabel(day)}
						</Text>
						{day.holyDay && (
							<Text style={{ fontFamily: FONTS.sans, fontSize: 16, color: palette.rubric }}>✠ Holy day</Text>
						)}
						{(day.fast || day.abstinence) && (
							<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
								<PixelIcon name="fish" color={palette.rubric} scale={2} />
								<Text style={{ fontFamily: FONTS.sans, fontSize: 16, color: palette.rubric }}>
									{day.fast ? 'Fast and abstinence' : 'Abstinence'}
								</Text>
							</View>
						)}
					</View>
				</View>

				<View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6, width: 136 }}>
					{!isToday && (
						<TVButton label="Today" variant="outline" compact onPress={() => onChangeDate(todayIso())} palette={palette} />
					)}
					<TVButton
						variant="ghost"
						compact
						onPress={onToggleMode}
						palette={palette}
						accessibilityLabel={mode === 'dark' ? 'Switch to Day pages' : 'Switch to Evening pages'}
					>
						<PixelIcon name={mode === 'dark' ? 'sun' : 'moon'} color={palette.ink} scale={2} />
					</TVButton>
				</View>
			</View>

			<GoldRule palette={palette} />

			{/* Main 2-column stage: gilded painting on the left, harmoniously centered missal reading on the right */}
			<View style={{ flex: 1, flexDirection: 'row', paddingHorizontal: 40, paddingVertical: 20, gap: 44 }}>
				<View style={{ width: '42%', height: '100%' }}>
					{art ? (
						<Frame
							uri={dayMediaUri(art.file)}
							width={art.w}
							height={art.h}
							title={art.title}
							subtitle={art.by}
							palette={palette}
							onPress={() => {
								setArtOpen(true);
								focusPreferred(40);
							}}
						/>
					) : (
						<View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
							<Text style={{ fontFamily: FONTS.sans, fontSize: 18, color: palette.muted }}>No picture for this day</Text>
						</View>
					)}
				</View>

				<View style={{ flex: 1, justifyContent: 'center', paddingRight: 12 }}>
					<View style={{ gap: 18 }}>
						{day.title ? (
							<Text style={{ fontFamily: FONTS.heading, fontSize: 24, lineHeight: 28, color: palette.muted, marginBottom: -6 }}>
								{day.title}
							</Text>
						) : null}

						<View style={{ flexDirection: 'row', alignItems: 'center' }}>
							<SegmentedControl
								options={[
									{ value: 'story', label: 'Story' },
									{ value: 'gospel', label: 'Gospel' }
								]}
								value={tab}
								onChange={(next) => {
									setTab(next);
									if (next === 'gospel') setGospelPage(0);
								}}
								palette={palette}
							/>
						</View>

						{tab === 'story' ? (
							<View style={{ gap: 18 }}>
								{story ? <DropCapText text={story} palette={palette} fontSize={22} lineHeight={34} /> : null}

								{art?.note ? (
									<View style={{ borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 14 }}>
										<Text style={{ fontFamily: FONTS.sans, fontSize: 20, lineHeight: 30, color: palette.ink }}>
											<Text style={{ color: palette.rubric }}>Look closely: </Text>
											{art.note}
										</Text>
									</View>
								) : null}

								{day.commemorations.length > 0 && (
									<View style={{ borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 12 }}>
										<Text style={{ fontFamily: FONTS.sans, fontSize: 18, lineHeight: 26, color: palette.muted }}>
											<Text style={{ color: palette.rubric }}>Commemorated  </Text>
											{day.commemorations.map(plain).join(' · ')}
										</Text>
									</View>
								)}
							</View>
						) : (
							<View style={{ gap: 16 }}>
								{gospelPages.length > 0 ? (
									<MissalBlock lines={gospelPages[clampedGospelPage]} withInitial={clampedGospelPage === 0} palette={palette} />
								) : (
									<Text style={{ fontFamily: FONTS.sans, fontSize: 21, color: palette.muted }}>
										The Mass of this feast is not in Oremus yet.
									</Text>
								)}
								{gospelPages.length > 1 && (
									<View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 10 }}>
										<TVButton
											label="Previous page"
											variant="ghost"
											compact
											disabled={clampedGospelPage === 0}
											onPress={() => setGospelPage((p) => Math.max(0, p - 1))}
											palette={palette}
										/>
										<Text style={{ fontFamily: FONTS.sans, fontSize: 16, color: palette.muted }}>
											Page {clampedGospelPage + 1} of {gospelPages.length}
										</Text>
										<TVButton
											label="Next page"
											variant="ghost"
											compact
											disabled={clampedGospelPage >= gospelPages.length - 1}
											onPress={() => setGospelPage((p) => Math.min(gospelPages.length - 1, p + 1))}
											palette={palette}
										/>
									</View>
								)}
							</View>
						)}
					</View>
				</View>
			</View>

			<GoldRule palette={palette} />

			{/* Calm bottom rail: quiet borderless Yesterday & Tomorrow flanking the one primary Rosary button */}
			<View
				style={{
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'space-between',
					paddingHorizontal: 24,
					paddingVertical: 8,
					gap: 16
				}}
			>
				<TVButton
					variant="ghost"
					disabled={!hasPrev}
					onPress={() => onChangeDate(prevIso)}
					palette={palette}
					accessibilityLabel="Yesterday"
				>
					<PixelIcon name="left" color={palette.muted} scale={2} />
					<Text style={{ fontFamily: FONTS.sans, fontSize: 18, color: palette.muted }}>Yesterday</Text>
				</TVButton>

				<TVButton
					variant="primary"
					preferred
					onPress={onOpenRosary}
					palette={palette}
					accessibilityLabel={`Pray the ${mysteries.name}`}
				>
					<PixelIcon name="beads" color={palette.primaryInk} scale={2} />
					<Text style={{ fontFamily: FONTS.sans, fontSize: 20, color: palette.primaryInk }}>
						Pray the {mysteries.name}
					</Text>
				</TVButton>

				<TVButton
					variant="ghost"
					disabled={!hasNext}
					onPress={() => onChangeDate(nextIso)}
					palette={palette}
					accessibilityLabel={nextDay ? `Tomorrow: ${feastName(nextDay)}` : 'Tomorrow'}
					style={{ maxWidth: 420 }}
				>
					<View style={{ alignItems: 'flex-end', flexShrink: 1 }}>
						<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
							<Text style={{ fontFamily: FONTS.sans, fontSize: 15, color: palette.rubric }}>Tomorrow</Text>
							{nextDay && nextSwatch && (
								<>
									<View
										style={{
											width: 10,
											height: 10,
											backgroundColor: nextSwatch.bg,
											borderWidth: 1,
											borderColor: palette.gold
										}}
									/>
									<Text style={{ fontFamily: FONTS.sans, fontSize: 15, color: palette.muted }}>
										{COLORS[nextDay.color]} · {RANKS[nextDay.rank]}
									</Text>
								</>
							)}
						</View>
						<Text numberOfLines={1} style={{ fontFamily: FONTS.heading, fontSize: 21, color: palette.ink }}>
							{nextDay ? feastName(nextDay) : 'Next day'}
						</Text>
					</View>
					<PixelIcon name="right" color={palette.muted} scale={2} />
				</TVButton>
			</View>

			{/* Full-screen Art Lightbox modal */}
			{artOpen && art && (
				<View
					{...(Platform.OS === 'web' ? ({ dataSet: { tvScope: 'modal' } } as Record<string, unknown>) : {})}
					style={{
						position: 'absolute',
						top: 0,
						left: 0,
						right: 0,
						bottom: 0,
						zIndex: 50,
						backgroundColor: palette.overlay,
						flexDirection: 'row',
						padding: 40,
						gap: 36,
						alignItems: 'center'
					}}
				>
					<View style={{ flex: 1, height: '100%' }}>
						<Frame
							uri={dayMediaUri(art.file)}
							width={art.w}
							height={art.h}
							title={art.title}
							subtitle={art.by}
							palette={{ ...palette, ink: '#eadfc8', muted: '#b9a88c', card: '#1c1220', gold: '#d9ab4f', border: '#4a3a4d' }}
						/>
					</View>
					<View style={{ width: 420, justifyContent: 'center', gap: 22 }}>
						<View style={{ gap: 12 }}>
							<Text style={{ fontFamily: FONTS.heading, fontSize: 36, lineHeight: 40, color: '#eadfc8' }}>{art.title}</Text>
							{art.by ? <Text style={{ fontFamily: FONTS.sans, fontSize: 18, color: '#b9a88c' }}>{art.by}</Text> : null}
							{art.kept ? <Text style={{ fontFamily: FONTS.sans, fontSize: 16, color: '#b9a88c' }}>{art.kept}</Text> : null}
							{art.caption ? (
								<Text style={{ fontFamily: FONTS.sans, fontSize: 20, lineHeight: 30, color: '#eadfc8', marginTop: 6 }}>{art.caption}</Text>
							) : null}
							{art.note ? (
								<View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#4a3a4d', paddingVertical: 14, marginTop: 4 }}>
									<Text style={{ fontFamily: FONTS.sans, fontSize: 20, lineHeight: 30, color: '#eadfc8' }}>
										<Text style={{ color: '#e0675a' }}>Look closely: </Text>
										{art.note}
									</Text>
								</View>
							) : null}
						</View>
						<View style={{ alignItems: 'flex-start' }}>
							<TVButton
								variant="primary"
								preferred
								label="Close"
								onPress={() => {
									setArtOpen(false);
									focusPreferred(40);
								}}
								palette={{ ...palette, primary: '#e0675a', primaryInk: '#1c1220', focusRing: '#f4e1a1' }}
							/>
						</View>
					</View>
				</View>
			)}
		</PaperBackground>
	);
}
