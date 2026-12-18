import { useIsFocused } from '@react-navigation/native';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SpatialNavigationRoot, SpatialNavigationView } from 'react-tv-space-navigation';
import { setName, type RosarySetId } from '@oremus/content/rosary';
import { PRAYER_LANGUAGES } from '@oremus/content/prayers';
import { RosaryReading } from '../components/RosaryReading';
import { SET_OPTIONS, useRosary } from '../lib/use-rosary';
import { audioTimeForStep } from '../audio';
import { useScreenFocus } from '../components/ChantContext';
import { Frame } from '../components/Frame';
import { PaperBackground } from '../components/Paper';
import { PixelIcon } from '../components/PixelIcon';
import { RosaryAudioBar } from '../components/RosaryAudioBar';
import { TVHeader, type TVSection } from '../components/TVHeader';
import { Button } from '../components/ui/button';
import { TVDialog } from '../components/ui/dialog';
import { GoldRule } from '../components/ui/separator';
import { Text } from '../components/ui/text';
import { ToggleGroup } from '../components/ui/toggle-group';
import { rosaryMediaUri } from '../content';
import { subscribeBack } from '../lib/remote';
import { cn } from '../lib/utils';
import type { Day } from '@oremus/content/schema';
import type { Mode } from '../theme';

export interface RosaryScreenProps {
	date: string;
	initialSet: RosarySetId;
	month: number;
	eastertide: boolean;
	/** The open day's liturgical colour, for the ribbon. */
	dayColor: Day['color'];
	onBackToToday: () => void;
	onNavigate: (section: TVSection) => void;
	mode: Mode;
	onToggleMode: () => void;
}

export function RosaryScreen({
	date,
	initialSet,
	month,
	eastertide,
	dayColor,
	onBackToToday,
	onNavigate,
	mode,
	onToggleMode
}: RosaryScreenProps) {
	const isRouteFocused = useIsFocused();
	const isScreenFocused = useScreenFocus();
	const {
		setId, setUserSetId, language, setLang, menuOpen, setMenuOpen, audioCatalog,
		voiceId, chooseVoice, activeVoice, audioRef, setCues, extraLabel, handleAudioTimeUpdate,
		plan, clampedStepIndex, step, part, set, painting, pastDecades, jumpToStep, goNextStep,
		goPrevStep, skipToNextPart, primaryLabel, canSkipPart, skipLabel
	} = useRosary({ initialSet, month, eastertide, onBackToToday });

	// Back button returns to Today when no dialog is open (TVDialog claims Back while open).
	useEffect(() => {
		if (!isScreenFocused) return;
		return subscribeBack(() => {
			if (menuOpen) return false;
			onBackToToday();
			return true;
		});
	}, [isScreenFocused, menuOpen, onBackToToday]);

	return (
		<SpatialNavigationRoot isActive={isScreenFocused}>
			<PaperBackground>
				<SpatialNavigationView direction="vertical" style={{ flex: 1 }}>
					<TVHeader active="Rosary" ribbonColor={dayColor} onNavigate={onNavigate} mode={mode} onToggleMode={onToggleMode} />

					{/* Main 2-column prayer room — right column is top-aligned so headings never jump between steps */}
					<View className="flex-1 flex-row gap-11 px-11 py-3">
						{/* Left column: Full-height mystery painting + crisp Arabic-numeral chapter bar */}
						<View className="h-full w-[41%] justify-between gap-2">
							<View className="min-h-0 flex-1">
								<Frame
									uri={rosaryMediaUri(painting.art)}
									width={painting.w}
									height={painting.h}
									title={painting.title}
									subtitle={painting.artCredit}
									faded={pastDecades}
								/>
							</View>

							<View className="flex-row items-center justify-center gap-2.5 border-t border-border pt-2">
								{['opening', 'mystery-1', 'mystery-2', 'mystery-3', 'mystery-4', 'mystery-5', 'after'].map((slot, idx) => {
									const isActive = slot === 'after' ? part.group === 'after' : part.id === slot;
									const isDone = slot === 'after' ? false : step.partIndex > idx;
									const tag = slot === 'opening' ? 'Open' : slot === 'after' ? 'After' : String(idx);
									return (
										<View
											key={slot}
											className={cn(
												'flex-row items-center gap-1 rounded-[4px] py-0.5',
												isActive ? 'bg-primary px-2.5' : 'px-1.5'
											)}
										>
											<Text
												className={cn(
													'text-[16px]',
													isActive ? 'text-primary-foreground' : isDone ? 'text-foreground' : 'text-muted-foreground'
												)}
											>
												{tag}
											</Text>
											{isDone && (
												<PixelIcon
													name="check"
													className={isActive ? 'bg-primary-foreground' : 'bg-rubric'}
													scale={1}
												/>
											)}
										</View>
									);
								})}
							</View>
						</View>

						{/* Right column: Top-aligned full guided prayer book page (steady heading Y across every step) */}
						<View className="flex-1 justify-start gap-1 pr-2">
							{/* The mysteries prayed, and the way to the order and options: one steady line above every page. */}
							<SpatialNavigationView direction="horizontal">
								<View className="h-[42px] flex-row items-center justify-between gap-4">
									<Text numberOfLines={1} className="shrink font-heading text-[26px] leading-[30px] text-rubric">
										{setName(set, language)}
									</Text>
									<Button
										variant="outline"
										size="sm"
										onPress={() => setMenuOpen(true)}
										accessibilityLabel="Order and Options"
									>
										<Text className="text-[17px] text-foreground">Order & Options · {language.toUpperCase()}</Text>
									</Button>
								</View>
							</SpatialNavigationView>

							<RosaryReading date={date} step={step} language={language} setId={setId} />
						</View>
					</View>

					{/* Permanently mounted Audio slot BEFORE Bottom Rail so LRUD always orders Up/Down cleanly */}
					<SpatialNavigationView direction="horizontal">
						{activeVoice ? (
							<View className="w-full px-11 pb-2">
								<RosaryAudioBar
									key={`${activeVoice.id}-${setId}`}
									ref={audioRef}
									voice={activeVoice}
									setId={setId}
									isActive={isRouteFocused}
									initialTime={audioTimeForStep(step, setCues) ?? 0}
									synced={Boolean(setCues)}
									extraLabel={extraLabel}
									onTimeUpdate={handleAudioTimeUpdate}
									onFirstPlay={() => setLang(activeVoice.lang)}
									onOpenVoiceMenu={() => setMenuOpen(true)}
								/>
							</View>
						) : (
							<View />
						)}
					</SpatialNavigationView>

					<GoldRule />

					{/* One-thumb TV remote rail with overscan safe margin */}
					<SpatialNavigationView direction="horizontal">
						<View className="w-full flex-row items-center px-9 py-3">
							<View className="flex-1 items-start">
								<Button variant="ghost" onPress={goPrevStep} accessibilityLabel="Previous bead">
									<PixelIcon name="left" className="bg-muted-foreground" scale={2} />
									<Text className="text-[18px] text-muted-foreground">
										{clampedStepIndex === 0 ? 'Today' : 'Previous'}
									</Text>
								</Button>
							</View>

							<View className="shrink-0">
								<Button variant="default" defaultFocus onPress={goNextStep} accessibilityLabel={primaryLabel}>
									<Text className="text-[20px] text-primary-foreground">{primaryLabel}</Text>
									<PixelIcon name="right" className="bg-primary-foreground" scale={2} />
								</Button>
							</View>

							<View className="flex-1 items-end">
								{canSkipPart ? (
									<Button variant="ghost" onPress={skipToNextPart} accessibilityLabel={`Skip to ${skipLabel}`}>
										<Text className="text-[18px] text-muted-foreground">Skip: {skipLabel}</Text>
										<PixelIcon name="right" className="bg-muted-foreground" scale={2} />
									</Button>
								) : null}
							</View>
						</View>
					</SpatialNavigationView>
				</SpatialNavigationView>

				{/* Order & Options Dialog inheriting Evening/Day paper tokens, with full LRUD spatial navigation */}
				<TVDialog
					open={menuOpen}
					onOpenChange={setMenuOpen}
					backdrop="paper"
					title="Order of the Rosary & Options"
					headerRight={<Button variant="outline" size="sm" label="Close" onPress={() => setMenuOpen(false)} />}
				>
					<View className="flex-1 justify-between">

						{/* Options rows safely tucked inside the dialog */}
						<View className="w-full gap-3 border-y border-border py-3.5">
							<SpatialNavigationView direction="horizontal">
								<View className="w-full flex-row items-center justify-between gap-4">
									<View className="flex-row items-center gap-3">
										<Text className="text-[17px] text-muted-foreground">Mysteries</Text>
										<ToggleGroup options={SET_OPTIONS} value={setId} onValueChange={setUserSetId} compact />
									</View>

									<View className="flex-row items-center gap-3">
										<Text className="text-[17px] text-muted-foreground">Language</Text>
										<ToggleGroup options={PRAYER_LANGUAGES} value={language} onValueChange={setLang} compact />
									</View>
								</View>
							</SpatialNavigationView>

							{audioCatalog && audioCatalog.voices.length > 0 && (
								<SpatialNavigationView direction="horizontal">
									<View className="w-full flex-row items-center gap-3 border-t border-border pt-3">
										<Text className="text-[17px] text-muted-foreground">Audio</Text>
										<ToggleGroup
											options={[
												{ value: 'off', label: 'Silent' },
												...audioCatalog.voices.map((v) => ({ value: v.id, label: v.label }))
											]}
											value={voiceId}
											onValueChange={chooseVoice}
											compact
											accessibilityLabel="Rosary audio recording"
										/>
									</View>
								</SpatialNavigationView>
							)}
						</View>

						{/* Full chapel-card Order in 2 columns */}
						<SpatialNavigationView direction="horizontal" style={{ flex: 1, paddingTop: 12 }}>
							<View className="flex-1 flex-row gap-9">
								{[
									{ title: 'The Rosary', items: plan.parts.filter((p) => p.group === 'rosary') },
									{ title: 'After the decades', items: plan.parts.filter((p) => p.group === 'after') }
								].map((group) => (
									<SpatialNavigationView key={group.title} direction="vertical" style={{ flex: 1 }}>
										<View className="flex-1 gap-1">
											<Text className="mb-1 pl-3.5 text-[18px] text-rubric">{group.title}</Text>
											{group.items.map((item) => {
												const idx = plan.parts.findIndex((x) => x.id === item.id);
												const here = idx === step.partIndex;
												const done = idx < step.partIndex;
												return (
													<Button
														key={item.id}
														size="sm"
														variant={here ? 'default' : 'ghost'}
														defaultFocus={here}
														onPress={() => {
															jumpToStep(plan.partStartIndex[item.id]);
															setMenuOpen(false);
														}}
														className="w-full justify-between"
													>
														<View className="flex-row items-center gap-2">
															{here && <PixelIcon name="right" className="bg-primary-foreground" scale={1} />}
															<Text className={cn('text-[19px]', here ? 'text-primary-foreground' : 'text-foreground')}>
																{item.label}
															</Text>
														</View>
														{done ? (
															<PixelIcon name="check" className={here ? 'bg-primary-foreground' : 'bg-rubric'} scale={1} />
														) : null}
													</Button>
												);
											})}
										</View>
									</SpatialNavigationView>
								))}
							</View>
						</SpatialNavigationView>
					</View>
				</TVDialog>
			</PaperBackground>
		</SpatialNavigationRoot>
	);
}
