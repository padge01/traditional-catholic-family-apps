import { useCallback, useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import {
	LAMB_OF_GOD,
	LITANY_OPENING,
	PRAYER_LINES,
	ROSARY_SETS,
	buildScript,
	paintingForPart,
	rosaryParts,
	type AfterPrayer,
	type Bi,
	type Block,
	type Lang,
	type Litany,
	type RosaryPart,
	type RosarySetId
} from '@oremus/content/rosary';
import { Frame } from '../components/Frame';
import { GoldRule, PaperBackground } from '../components/Paper';
import { PixelIcon } from '../components/PixelIcon';
import { SegmentedControl } from '../components/SegmentedControl';
import { TVButton } from '../components/TVButton';
import { rosaryMediaUri } from '../content';
import { focusPreferred, useBackHandler } from '../focus';
import { paginateLitany } from '../pagination';
import { FONTS, type Mode, type Palette } from '../theme';

const ORDINALS = ['First', 'Second', 'Third', 'Fourth', 'Fifth'] as const;

type PrayerLines = { role: string; en: string; la: string }[];
const MARK = { V: '℣.', R: '℟.', all: '' } as const;

function PrayerParagraphs({ lines, lang, palette, fontSize = 21 }: { lines: PrayerLines; lang: Lang; palette: Palette; fontSize?: number }) {
	const paras: { role: 'V' | 'R' | 'all'; text: string }[] = [];
	for (const l of lines) {
		if (l.role === 'title') continue;
		const role = l.role as 'V' | 'R' | 'all';
		const last = paras.at(-1);
		if (last && last.role === role) last.text += ` ${l[lang]}`;
		else paras.push({ role, text: l[lang] });
	}
	return (
		<View style={{ gap: 10 }}>
			{paras.map((p, i) => (
				<Text key={i} style={{ fontFamily: FONTS.sans, fontSize, lineHeight: Math.round(fontSize * 1.44), color: palette.ink }}>
					{p.role !== 'all' && <Text style={{ color: palette.rubric }}>{MARK[p.role]} </Text>}
					{p.text}
				</Text>
			))}
		</View>
	);
}

function AfterPageView({ blocks, lang, palette }: { blocks: Block[]; lang: Lang; palette: Palette }) {
	return (
		<View style={{ gap: 12 }}>
			{blocks.map((block, idx) => {
				if (block.kind === 'lines') {
					return (
						<View key={idx} style={{ gap: 8 }}>
							{block.lines.map((l, j) => (
								<Text key={j} style={{ fontFamily: FONTS.sans, fontSize: 21, lineHeight: 30, color: palette.ink, marginTop: l.gap && j > 0 ? 6 : 0 }}>
									{l.role !== 'all' && <Text style={{ color: palette.rubric }}>{MARK[l.role]} </Text>}
									{l.text[lang]}
								</Text>
							))}
						</View>
					);
				}
				const lead = block.lead?.[lang];
				const text = block.text[lang];
				if (lead && text.startsWith(lead)) {
					return (
						<Text key={idx} style={{ fontFamily: FONTS.sans, fontSize: 21, lineHeight: 30, color: palette.ink }}>
							<Text style={{ color: palette.rubric }}>{lead}</Text>
							{text.slice(lead.length)}
						</Text>
					);
				}
				return (
					<Text key={idx} style={{ fontFamily: FONTS.sans, fontSize: 21, lineHeight: 30, color: palette.ink }}>
						{lead ? <Text style={{ color: palette.rubric }}>{lead} </Text> : null}
						{text}
					</Text>
				);
			})}
		</View>
	);
}

function LitanyPageView({ litany, pageIndex, lang, palette }: { litany: Litany; pageIndex: number; lang: Lang; palette: Palette }) {
	const pages = paginateLitany(litany);
	const page = pages[Math.min(pageIndex, pages.length - 1)];

	if (page.kind === 'closing') {
		return (
			<View style={{ gap: 14 }}>
				<View style={{ gap: 6 }}>
					{LAMB_OF_GOD.resps.map((resp, i) => (
						<Text key={i} style={{ fontFamily: FONTS.sans, fontSize: 20, lineHeight: 28, color: palette.ink }}>
							{LAMB_OF_GOD.call[lang]} <Text style={{ color: palette.rubric }}>{resp[lang]}</Text>
						</Text>
					))}
				</View>
				<View style={{ gap: 6, borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 10 }}>
					<Text style={{ fontFamily: FONTS.sans, fontSize: 20, lineHeight: 28, color: palette.ink }}>
						<Text style={{ color: palette.rubric }}>℣. </Text>
						{litany.versicle.v[lang]}
					</Text>
					<Text style={{ fontFamily: FONTS.sans, fontSize: 20, lineHeight: 28, color: palette.ink }}>
						<Text style={{ color: palette.rubric }}>℟. </Text>
						{litany.versicle.r[lang]}
					</Text>
				</View>
				<Text style={{ fontFamily: FONTS.sans, fontSize: 20, lineHeight: 29, color: palette.ink }}>
					<Text style={{ color: palette.rubric }}>{lang === 'la' ? 'Orémus. ' : 'Let us pray. '}</Text>
					{litany.collect[lang]}
				</Text>
			</View>
		);
	}

	const rows: { call: Bi; resp?: Bi }[] = page.includeOpening ? [...LITANY_OPENING, ...page.items] : page.items;
	const perCol = Math.ceil(rows.length / page.columns);
	const cols = Array.from({ length: page.columns }, (_, c) => rows.slice(c * perCol, (c + 1) * perCol));

	return (
		<View style={{ flexDirection: 'row', gap: 18 }}>
			{cols.map((col, ci) => (
				<View key={ci} style={{ flex: 1, gap: 4 }}>
					{col.map((r, ri) => (
						<Text key={ri} style={{ fontFamily: FONTS.sans, fontSize: page.columns === 3 ? 16 : 17, lineHeight: 21, color: palette.ink }}>
							{r.call[lang]}
							{r.resp ? <Text style={{ color: palette.rubric }}> {r.resp[lang]}</Text> : null}
						</Text>
					))}
				</View>
			))}
		</View>
	);
}

function pageCountForPart(part: RosaryPart): number {
	if (part.id === 'opening') return 4;
	if ('mysteryIndex' in part) return 1;
	if (part.id === 'salve') return 2;
	if ('prayer' in part) {
		if (part.prayer.litany) return 3;
		return Math.max(1, part.prayer.pages.length);
	}
	return 1;
}

export interface RosaryScreenProps {
	initialSet: RosarySetId;
	month: number;
	eastertide: boolean;
	onBackToToday: () => void;
	mode: Mode;
	onToggleMode: () => void;
	palette: Palette;
}

export function RosaryScreen({ initialSet, month, eastertide, onBackToToday, mode, onToggleMode, palette }: RosaryScreenProps) {
	const [setId, setSetId] = useState<RosarySetId>(initialSet);
	const [lang, setLang] = useState<Lang>('en');
	const [partIndex, setPartIndex] = useState(0);
	const [subPage, setSubPage] = useState(0);
	const [beads, setBeads] = useState<Record<string, number>>({});
	const [prayersOpen, setPrayersOpen] = useState(false);
	const [orderOpen, setOrderOpen] = useState(false);

	const parts = rosaryParts(month, eastertide);
	const clampedPartIndex = Math.min(partIndex, parts.length - 1);
	const part = parts[clampedPartIndex];
	const totalPages = pageCountForPart(part);
	const clampedSubPage = Math.min(subPage, totalPages - 1);
	const set = ROSARY_SETS[setId];
	const script = buildScript(set);
	const P = PRAYER_LINES;
	const adjective = setId[0].toUpperCase() + setId.slice(1);

	const said = (id: string) => beads[`${setId}:${id}`] ?? 0;
	const setSaid = (id: string, n: number) => setBeads((b) => ({ ...b, [`${setId}:${id}`]: n }));

	const { mysteryIndex, pastDecades } = paintingForPart(part);
	const painting = set.mysteries[mysteryIndex];

	useEffect(() => {
		focusPreferred(40);
	}, [clampedPartIndex, clampedSubPage, prayersOpen, orderOpen]);

	useBackHandler(
		useCallback(() => {
			if (prayersOpen) {
				setPrayersOpen(false);
				return true;
			}
			if (orderOpen) {
				setOrderOpen(false);
				return true;
			}
			onBackToToday();
			return true;
		}, [prayersOpen, orderOpen, onBackToToday])
	);

	const goNext = () => {
		if (clampedSubPage < totalPages - 1) {
			setSubPage(clampedSubPage + 1);
		} else if (clampedPartIndex < parts.length - 1) {
			setPartIndex(clampedPartIndex + 1);
			setSubPage(0);
		} else {
			onBackToToday();
		}
	};

	const goPrev = () => {
		if (clampedSubPage > 0) {
			setSubPage(clampedSubPage - 1);
		} else if (clampedPartIndex > 0) {
			const prevIdx = clampedPartIndex - 1;
			setPartIndex(prevIdx);
			setSubPage(pageCountForPart(parts[prevIdx]) - 1);
		} else {
			onBackToToday();
		}
	};

	const nextPart = clampedPartIndex < parts.length - 1 ? parts[clampedPartIndex + 1] : null;
	const prevPart = clampedPartIndex > 0 ? parts[clampedPartIndex - 1] : null;
	const isDecade = 'mysteryIndex' in part;
	const decadeBeads = isDecade ? said(part.id) : 0;
	const decadeDone = isDecade && decadeBeads >= 10;

	const nextLabel =
		clampedSubPage < totalPages - 1
			? `Next page (${clampedSubPage + 2}/${totalPages})`
			: nextPart
				? `Next: ${nextPart.label}`
				: 'Finish · Back to Today';

	const prevLabel = clampedSubPage > 0 ? `Page ${clampedSubPage}` : prevPart ? prevPart.label : 'Today';

	return (
		<PaperBackground palette={palette}>
			{/* Calm top Rosary bar */}
			<View
				style={{
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'space-between',
					paddingHorizontal: 24,
					paddingVertical: 10,
					gap: 12
				}}
			>
				<TVButton variant="ghost" compact onPress={onBackToToday} palette={palette} accessibilityLabel="Back to Today">
					<PixelIcon name="left" color={palette.muted} scale={2} />
					<Text style={{ fontFamily: FONTS.sans, fontSize: 18, color: palette.muted }}>Today</Text>
				</TVButton>

				<SegmentedControl
					options={[
						{ value: 'joyful' as RosarySetId, label: 'Joyful' },
						{ value: 'sorrowful' as RosarySetId, label: 'Sorrowful' },
						{ value: 'glorious' as RosarySetId, label: 'Glorious' }
					]}
					value={setId}
					onChange={setSetId}
					palette={palette}
					compact
				/>

				<View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
					<TVButton
						label={lang === 'la' ? 'Latin' : 'English'}
						variant="ghost"
						compact
						onPress={() => setLang((l) => (l === 'la' ? 'en' : 'la'))}
						palette={palette}
						accessibilityLabel={`Language: ${lang === 'la' ? 'Latin' : 'English'}. Press to switch.`}
					/>
					<Text style={{ fontFamily: FONTS.sans, fontSize: 16, color: palette.muted }}>
						Step {clampedPartIndex + 1} of {parts.length}
					</Text>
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

			{/* Main 2-column stage */}
			<View style={{ flex: 1, flexDirection: 'row', paddingHorizontal: 40, paddingVertical: 20, gap: 44 }}>
				{/* Left column: Full-height painting + quiet inline progress markers */}
				<View style={{ width: '41%', height: '100%', justifyContent: 'space-between', gap: 10 }}>
					<View style={{ flex: 1 }}>
						<Frame
							uri={rosaryMediaUri(painting.art)}
							width={painting.w}
							height={painting.h}
							title={painting.title}
							subtitle={painting.artCredit}
							palette={palette}
							faded={pastDecades}
						/>
					</View>

					{/* Quiet missal progress line (no heavy borders around every item) */}
					<View
						style={{
							flexDirection: 'row',
							alignItems: 'center',
							justifyContent: 'center',
							gap: 10,
							paddingTop: 8,
							borderTopWidth: 1,
							borderTopColor: palette.border
						}}
					>
						{['opening', 'mystery-1', 'mystery-2', 'mystery-3', 'mystery-4', 'mystery-5', 'after'].map((slot, idx) => {
							const isActive = slot === 'after' ? part.group === 'after' : part.id === slot;
							const beadTarget = slot === 'opening' ? 3 : slot.startsWith('mystery-') ? 10 : 0;
							const done = beadTarget > 0 && said(slot) >= beadTarget;
							const tag = slot === 'opening' ? 'Open' : slot === 'after' ? 'After' : String(idx);
							return (
								<View
									key={slot}
									style={{
										flexDirection: 'row',
										alignItems: 'center',
										gap: 4,
										paddingHorizontal: isActive ? 9 : 4,
										paddingVertical: 3,
										borderRadius: 4,
										backgroundColor: isActive ? palette.primary : 'transparent'
									}}
								>
									<Text
										style={{
											fontFamily: FONTS.sans,
											fontSize: 16,
											color: isActive ? palette.primaryInk : done ? palette.ink : palette.muted
										}}
									>
										{tag}
									</Text>
									{done && <PixelIcon name="check" color={isActive ? palette.primaryInk : palette.rubric} scale={1} />}
								</View>
							);
						})}
					</View>
				</View>

				{/* Right column: Centered, well-proportioned single part (zero dead voids) */}
				<View style={{ flex: 1, justifyContent: 'center', paddingRight: 10 }}>
					{/* 1. OPENING PRAYERS */}
					{part.id === 'opening' && (
						<View style={{ gap: 16 }}>
							<View style={{ gap: 4 }}>
								<Text style={{ fontFamily: FONTS.heading, fontSize: 36, color: palette.ink }}>The opening prayers</Text>
								<Text style={{ fontFamily: FONTS.sans, fontSize: 18, color: palette.rubric }}>
									{clampedSubPage === 0
										? 'The Most Holy Rosary of the Blessed Virgin Mary · Sign of the Cross & Creed'
										: clampedSubPage === 1
											? 'Our Father'
											: clampedSubPage === 2
												? 'Three Hail Marys · for faith, hope and charity'
												: 'Glory Be'}
								</Text>
							</View>

							{clampedSubPage === 0 && (
								<View style={{ gap: 12 }}>
									<PrayerParagraphs lines={P.sign} lang={lang} palette={palette} fontSize={20} />
									<View style={{ borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 10 }}>
										<PrayerParagraphs lines={P.creed} lang={lang} palette={palette} fontSize={19} />
									</View>
								</View>
							)}
							{clampedSubPage === 1 && <PrayerParagraphs lines={P.ourFather} lang={lang} palette={palette} fontSize={22} />}
							{clampedSubPage === 2 && (
								<View style={{ gap: 18 }}>
									<PrayerParagraphs lines={P.hailMary} lang={lang} palette={palette} fontSize={22} />
									<View
										style={{
											flexDirection: 'row',
											alignItems: 'center',
											justifyContent: 'space-between',
											borderTopWidth: 1,
											borderBottomWidth: 1,
											borderColor: palette.border,
											paddingVertical: 14
										}}
									>
										<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
											{[1, 2, 3].map((n) => (
												<View
													key={n}
													style={{
														width: 22,
														height: 22,
														borderRadius: 11,
														borderWidth: 2,
														borderColor: palette.rubric,
														backgroundColor: n <= said('opening') ? palette.rubric : 'transparent'
													}}
												/>
											))}
											<Text style={{ fontFamily: FONTS.sans, fontSize: 20, color: palette.ink, marginLeft: 4 }}>
												{said('opening')} of 3{said('opening') >= 3 ? ' · Done' : ''}
											</Text>
										</View>
										<View style={{ flexDirection: 'row', gap: 8 }}>
											<TVButton
												label="+1 Hail Mary"
												variant="primary"
												preferred={said('opening') < 3}
												disabled={said('opening') >= 3}
												onPress={() => setSaid('opening', Math.min(3, said('opening') + 1))}
												palette={palette}
											/>
											<TVButton
												label="Undo"
												variant="outline"
												disabled={said('opening') === 0}
												onPress={() => setSaid('opening', Math.max(0, said('opening') - 1))}
												palette={palette}
											/>
										</View>
									</View>
								</View>
							)}
							{clampedSubPage === 3 && <PrayerParagraphs lines={P.gloryBe} lang={lang} palette={palette} fontSize={23} />}
						</View>
					)}

					{/* 2. FIVE DECADES */}
					{'mysteryIndex' in part && (() => {
						const i = part.mysteryIndex;
						const m = set.mysteries[i];
						const announce = script.find((s) => s.id === `m${i + 1}:of`)!.lines[0];
						const heading = lang === 'la' ? announce.la : `The ${ORDINALS[i]} ${adjective} Mystery: ${m.title.replace(/^The /, '')}`;
						return (
							<View style={{ gap: 18 }}>
								<View style={{ gap: 6 }}>
									<Text style={{ fontFamily: FONTS.heading, fontSize: 35, lineHeight: 40, color: palette.ink }}>{heading}</Text>
									<Text style={{ fontFamily: FONTS.sans, fontSize: 20, color: palette.ink }}>
										<Text style={{ color: palette.rubric }}>Fruit of the mystery: </Text>
										{m.fruit}
									</Text>
									<Text style={{ fontFamily: FONTS.sans, fontSize: 19, lineHeight: 27, color: palette.muted }}>{m.verse}</Text>
								</View>

								<View style={{ borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 14 }}>
									<Text style={{ fontFamily: FONTS.sans, fontSize: 21, lineHeight: 30, color: palette.ink }}>
										<Text style={{ color: palette.rubric }}>For the children: </Text>
										{m.toddlerLine} {m.lookFor}
									</Text>
								</View>

								{/* Quiet hairlined bead counter band (replaces thick boxy card) */}
								<View
									style={{
										borderTopWidth: 1,
										borderBottomWidth: 1,
										borderColor: palette.border,
										paddingVertical: 16,
										gap: 14
									}}
								>
									<View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
										<View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
											{Array.from({ length: 10 }, (_, idx) => idx + 1).map((n) => (
												<View
													key={n}
													style={{
														width: 22,
														height: 22,
														borderRadius: 11,
														borderWidth: 2,
														borderColor: palette.rubric,
														backgroundColor: n <= decadeBeads ? palette.rubric : 'transparent'
													}}
												/>
											))}
										</View>
										<Text style={{ fontFamily: FONTS.sans, fontSize: 21, color: palette.ink }}>
											{decadeBeads} of 10{decadeDone ? ' · Done' : ''}
										</Text>
									</View>

									<View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
										<View style={{ flexDirection: 'row', gap: 8 }}>
											<TVButton
												label="+1 Hail Mary"
												variant="primary"
												preferred={!decadeDone}
												disabled={decadeDone}
												onPress={() => setSaid(part.id, Math.min(10, decadeBeads + 1))}
												palette={palette}
											/>
											<TVButton
												label="Undo"
												variant="outline"
												disabled={decadeBeads === 0}
												onPress={() => setSaid(part.id, Math.max(0, decadeBeads - 1))}
												palette={palette}
											/>
										</View>
										<TVButton label="Read prayers" variant="ghost" onPress={() => setPrayersOpen(true)} palette={palette} />
									</View>
								</View>
							</View>
						);
					})()}

					{/* 3. HAIL HOLY QUEEN */}
					{part.id === 'salve' && (
						<View style={{ gap: 16 }}>
							<Text style={{ fontFamily: FONTS.heading, fontSize: 36, color: palette.ink }}>Hail Holy Queen</Text>
							{clampedSubPage === 0 ? (
								<PrayerParagraphs lines={P.salveRegina} lang={lang} palette={palette} fontSize={22} />
							) : (
								<PrayerParagraphs lines={P.closing} lang={lang} palette={palette} fontSize={22} />
							)}
						</View>
					)}

					{/* 4. AFTER THE ROSARY */}
					{'prayer' in part && (() => {
						const prayer: AfterPrayer = part.prayer;
						const title = prayer.litany ? prayer.litany.title[lang] : prayer.title;
						return (
							<View style={{ gap: 14 }}>
								<View>
									<Text style={{ fontFamily: FONTS.heading, fontSize: 34, color: palette.ink }}>{title}</Text>
									{part.note ? <Text style={{ fontFamily: FONTS.sans, fontSize: 17, color: palette.rubric }}>{part.note}</Text> : null}
								</View>
								{prayer.litany ? (
									<LitanyPageView litany={prayer.litany} pageIndex={clampedSubPage} lang={lang} palette={palette} />
								) : (
									<View style={{ gap: 14 }}>
										<AfterPageView blocks={prayer.pages[clampedSubPage] ?? []} lang={lang} palette={palette} />
										{part.id === 'divine-assistance' && clampedSubPage === totalPages - 1 && (
											<View style={{ borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 12 }}>
												<Text style={{ fontFamily: FONTS.heading, fontSize: 22, color: palette.rubric, marginBottom: 4 }}>
													Sign of the Cross
												</Text>
												<PrayerParagraphs lines={P.sign} lang={lang} palette={palette} fontSize={21} />
											</View>
										)}
									</View>
								)}
							</View>
						);
					})()}
				</View>
			</View>

			<GoldRule palette={palette} />

			{/* Calm bottom step rail */}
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
				<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
					<TVButton variant="ghost" onPress={goPrev} palette={palette} accessibilityLabel={`Previous: ${prevLabel}`}>
						<PixelIcon name="left" color={palette.muted} scale={2} />
						<Text style={{ fontFamily: FONTS.sans, fontSize: 18, color: palette.muted }}>{prevLabel}</Text>
					</TVButton>
					<TVButton label="Order" variant="ghost" onPress={() => setOrderOpen(true)} palette={palette} />
				</View>

				<Text style={{ fontFamily: FONTS.sans, fontSize: 16, color: palette.muted }}>
					{totalPages > 1 ? `Page ${clampedSubPage + 1} of ${totalPages}` : part.label}
				</Text>

				<TVButton
					variant={decadeDone || !isDecade ? 'primary' : 'ghost'}
					preferred={decadeDone || (!isDecade && !(part.id === 'opening' && clampedSubPage === 2 && said('opening') < 3))}
					onPress={goNext}
					palette={palette}
					accessibilityLabel={nextLabel}
				>
					<Text
						style={{
							fontFamily: FONTS.sans,
							fontSize: 19,
							color: decadeDone || !isDecade ? palette.primaryInk : palette.ink
						}}
					>
						{nextLabel}
					</Text>
					<PixelIcon name="right" color={decadeDone || !isDecade ? palette.primaryInk : palette.muted} scale={2} />
				</TVButton>
			</View>

			{/* Decade Prayers Modal */}
			{prayersOpen && (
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
						padding: 40,
						justifyContent: 'space-between'
					}}
				>
					<View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
						<Text style={{ fontFamily: FONTS.heading, fontSize: 36, color: '#eadfc8' }}>
							Prayers of the Decade ({lang === 'la' ? 'Latin' : 'English'})
						</Text>
						<TVButton
							variant="primary"
							preferred
							label="Close"
							onPress={() => setPrayersOpen(false)}
							palette={{ ...palette, primary: '#e0675a', primaryInk: '#1c1220', focusRing: '#f4e1a1' }}
						/>
					</View>

					<View style={{ flexDirection: 'row', gap: 36, flex: 1, paddingVertical: 24 }}>
						<View style={{ flex: 1, gap: 20 }}>
							<View style={{ gap: 6 }}>
								<Text style={{ fontFamily: FONTS.heading, fontSize: 24, color: '#e0675a' }}>Our Father</Text>
								<PrayerParagraphs lines={P.ourFather} lang={lang} palette={{ ...palette, ink: '#eadfc8', rubric: '#e0675a' }} fontSize={19} />
							</View>
							<View style={{ gap: 6 }}>
								<Text style={{ fontFamily: FONTS.heading, fontSize: 24, color: '#e0675a' }}>Hail Mary</Text>
								<PrayerParagraphs lines={P.hailMary} lang={lang} palette={{ ...palette, ink: '#eadfc8', rubric: '#e0675a' }} fontSize={19} />
							</View>
						</View>
						<View style={{ flex: 1, gap: 20 }}>
							<View style={{ gap: 6 }}>
								<Text style={{ fontFamily: FONTS.heading, fontSize: 24, color: '#e0675a' }}>Glory Be</Text>
								<PrayerParagraphs lines={P.gloryBe} lang={lang} palette={{ ...palette, ink: '#eadfc8', rubric: '#e0675a' }} fontSize={19} />
							</View>
							<View style={{ gap: 6 }}>
								<Text style={{ fontFamily: FONTS.heading, fontSize: 24, color: '#e0675a' }}>O my Jesus (Fatima Prayer)</Text>
								<PrayerParagraphs lines={P.fatima} lang={lang} palette={{ ...palette, ink: '#eadfc8', rubric: '#e0675a' }} fontSize={19} />
							</View>
						</View>
					</View>
				</View>
			)}

			{/* Order of the Rosary Jump Modal */}
			{orderOpen && (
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
						padding: 40,
						justifyContent: 'space-between'
					}}
				>
					<View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
						<Text style={{ fontFamily: FONTS.heading, fontSize: 36, color: '#eadfc8' }}>Order of the Rosary</Text>
						<TVButton
							variant="ghost"
							label="Close"
							onPress={() => setOrderOpen(false)}
							palette={{ ...palette, ink: '#eadfc8', focusRing: '#f4e1a1', focusBg: '#372842' }}
						/>
					</View>

					<View style={{ flexDirection: 'row', gap: 36, flex: 1, paddingVertical: 18 }}>
						{[
							{ title: 'The Rosary', items: parts.filter((p) => p.group === 'rosary') },
							{ title: 'After the decades', items: parts.filter((p) => p.group === 'after') }
						].map((group) => (
							<View key={group.title} style={{ flex: 1, gap: 4 }}>
								<Text style={{ fontFamily: FONTS.sans, fontSize: 18, color: '#e0675a', marginBottom: 6, paddingLeft: 14 }}>
									{group.title}
								</Text>
								{group.items.map((item) => {
									const idx = parts.findIndex((x) => x.id === item.id);
									const here = idx === clampedPartIndex;
									const count = 'beads' in item ? said(item.id) : 0;
									const done = 'beads' in item && count >= item.beads;
									return (
										<TVButton
											key={item.id}
											compact
											variant={here ? 'primary' : 'ghost'}
											preferred={here}
											onPress={() => {
												setPartIndex(idx);
												setSubPage(0);
												setOrderOpen(false);
											}}
											palette={{
												...palette,
												ink: '#eadfc8',
												muted: '#b9a88c',
												primary: '#e0675a',
												primaryInk: '#1c1220',
												focusRing: '#f4e1a1',
												focusBg: '#2b1f33'
											}}
											style={{ justifyContent: 'space-between' }}
										>
											<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
												{here && <PixelIcon name="right" color="#1c1220" scale={1} />}
												<Text style={{ fontFamily: FONTS.sans, fontSize: 19, color: here ? '#1c1220' : '#eadfc8' }}>
													{item.label}
												</Text>
											</View>
											{'beads' in item && count > 0 ? (
												done ? (
													<PixelIcon name="check" color={here ? '#1c1220' : '#e0675a'} scale={1} />
												) : (
													<Text style={{ fontFamily: FONTS.sans, fontSize: 16, color: here ? '#1c1220' : '#b9a88c' }}>
														{count}/{item.beads}
													</Text>
												)
											) : null}
										</TVButton>
									);
								})}
							</View>
						))}
					</View>
				</View>
			)}
		</PaperBackground>
	);
}
