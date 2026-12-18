import { mysteriesFor } from '@oremus/content/liturgy';
import { setName, type RosaryLanguage, type RosarySetId } from '@oremus/content/rosary';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { audioTimeForStep } from '../audio';
import { DayLine, DayRibbon, headerRow } from '../components/DayLine';
import { Frame } from '../components/Frame';
import { PageScroll } from '../components/PageScroll';
import { PaperBackground } from '../components/Paper';
import { PixelIcon } from '../components/PixelIcon';
import { action, ReadingControls } from '../components/ReadingControls';
import { ReadingText, useReadingPreferences } from '../components/ReadingPreferences';
import { RosaryAudioBar } from '../components/RosaryAudioBar';
import { RosaryOptions } from '../components/RosaryOptions';
import { RosaryReading } from '../components/RosaryReading';
import { buttonVariants } from '../components/ui/button';
import { GoldRule } from '../components/ui/separator';
import { Text } from '../components/ui/text';
import { eastertide, loadDay, rosaryMediaUri, todayIso, validIso } from '../content';
import { savedRosary, saveRosary } from '../lib/rosary-session';
import { useRosary } from '../lib/use-rosary';
import { WIDE } from '../lib/layout';
import { cn } from '../lib/utils';
import { openDate } from '../local-day';
import { buildRosaryPlan } from '../rosary-steps';

const LANGUAGE = 'rosary-lang';

async function loadSession(date: string, requestedSet?: string, requestedPart?: string) {
	const [day, language] = await Promise.all([loadDay(date), AsyncStorage.getItem(LANGUAGE).catch(() => null)]);
	if (!day) throw new Error('Day unavailable');
	const initialLanguage: RosaryLanguage = language === 'ga' || language === 'la' ? language : 'en';
	const daySet = mysteriesFor(date, day.season);
	const saved = savedRosary(date);
	const initialSet: RosarySetId = requestedSet === 'joyful' || requestedSet === 'sorrowful' || requestedSet === 'glorious'
		? requestedSet : saved?.set ?? daySet.id;
	const month = Number(date.slice(5, 7));
	const easter = eastertide(day.season, day.feast);
	const initialPositions = { ...saved?.positions };
	if (requestedPart) {
		const starts = buildRosaryPlan(month, easter).partStartIndex;
		if (Object.hasOwn(starts, requestedPart)) initialPositions[initialSet] = starts[requestedPart];
	}
	return { date, daySet, initialSet, month, eastertide: easter, initialPositions, initialLanguage };
}

function backToToday(date: string) {
	if (router.canGoBack()) router.back();
	else router.replace({ pathname: '/', params: { date } });
}

function PrayerRoom({ session }: { session: Awaited<ReturnType<typeof loadSession>> }) {
	const { width, height } = useWindowDimensions();
	const wide = width >= WIDE;
	const focused = useIsFocused();
	const { date, daySet } = session;
	const rosary = useRosary({ ...session, onBackToToday: () => backToToday(date) });
	const { step, set, setId, positions, language, painting, pastDecades, activeVoice, clampedStepIndex } = rosary;
	const first = clampedStepIndex === 0;
	const final = clampedStepIndex === rosary.plan.steps.length - 1;

	useEffect(() => { saveRosary(date, { set: setId, positions }); }, [date, setId, positions]);
	useEffect(() => { void AsyncStorage.setItem(LANGUAGE, language).catch(() => undefined); }, [language]);

	const art = (
		<View style={wide ? { flex: 0.94 } : { height: Math.min(height * 0.6, (width - 60) * painting.h / painting.w + 96) }}>
			<Frame wrapCaption uri={rosaryMediaUri(painting.art)} width={painting.w} height={painting.h}
				title={painting.title} subtitle={painting.artCredit} faded={pastDecades} />
		</View>
	);

	return (
		<>
			<View className={cn(headerRow(wide), 'gap-2', wide && 'flex-row items-center gap-10')}>
				<DayRibbon date={date} />
				<View className={cn('flex-row items-center justify-between', wide && 'flex-[0.94]')}>
					<Pressable role="button" accessibilityLabel="Back to Today" onPress={() => backToToday(date)}
						className="min-h-11 flex-row items-center rounded border border-transparent focus:border-ring">
						<PixelIcon name="left" className="bg-rubric" />
						<Text className="font-heading text-[34px] leading-[46px] text-rubric">Rosary</Text>
					</Pressable>
					<ReadingControls />
				</View>
				<View className={cn('flex-row items-center justify-between gap-2', wide && 'flex-1')}>
					<Text role="heading" aria-level={1} className={cn('shrink font-heading text-rubric', wide ? 'text-[30px]' : 'text-[23px]')}>
						{setName(set, language)}
					</Text>
					<RosaryOptions rosary={rosary} daySet={daySet.name} />
				</View>
			</View>
			<DayLine date={date} />
			<GoldRule />
			<View className={cn('mx-auto w-full flex-1', wide ? 'max-w-[1320px] flex-row gap-10 px-8 py-5' : 'max-w-[680px] px-4')}>
				{wide && art}
				<PageScroll key={setId + step.kind + step.partId + ('pageIndex' in step ? step.pageIndex : '')}
					className="flex-1" contentContainerClassName="gap-5 pb-8 pt-4">
					<ReadingText>
						<RosaryReading responsive date={date} step={step} language={language} setId={setId} />
					</ReadingText>
					{!wide && art}
				</PageScroll>
			</View>
			<GoldRule />
			<View className={cn('mx-auto w-full gap-2 py-2', wide ? 'max-w-[1320px] flex-row items-center gap-10 px-8' : 'max-w-[680px] px-3')}>
				<View className={cn('h-12 justify-center', wide && 'flex-[0.94]')}>
					{activeVoice && step.kind !== 'after-page' ? (
						<RosaryAudioBar key={activeVoice.id + setId} ref={rosary.audioRef} responsive voice={activeVoice}
							setId={setId} isActive={focused} extraLabel={rosary.extraLabel} initialTime={audioTimeForStep(step, rosary.setCues) ?? 0}
							onTimeUpdate={rosary.handleAudioTimeUpdate} onFirstPlay={() => rosary.setLang(activeVoice.lang)}
							onOpenVoiceMenu={() => rosary.setMenuOpen(true)} />
					) : (
						<Pressable role="button" className={action} onPress={() => rosary.setMenuOpen(true)}>
							<PixelIcon name="mute" scale={1} />
							<Text>{step.kind === 'after-page' ? 'After the Rosary · Read' : rosary.audioCatalog && rosary.voiceId === 'off' ? 'Silent · Choose recording' : 'Recordings…'}</Text>
						</Pressable>
					)}
				</View>
				<View className={cn('flex-row items-center gap-2', wide && 'flex-1')}>
					<Pressable role="button" className={action} onPress={rosary.goPrevStep} accessibilityLabel={first ? 'Today' : 'Previous bead'}>
						<PixelIcon name="left" />
						{wide && <Text>{first ? 'Today' : 'Previous'}</Text>}
					</Pressable>
					<Pressable role="button" className={cn(buttonVariants({ variant: 'default' }), 'min-h-12 flex-1 px-2 focus:border-ring active:opacity-80')}
						onPress={rosary.goNextStep} accessibilityLabel={rosary.primaryLabel}>
						<Text className="shrink text-center text-[17px] text-primary-foreground">{final ? 'Finish' : rosary.primaryLabel}</Text>
						<PixelIcon name="right" scale={1} className="bg-primary-foreground" />
					</Pressable>
					<Pressable role="button" className={cn(action, !rosary.canSkipPart && 'opacity-40')} disabled={!rosary.canSkipPart}
						accessibilityLabel={rosary.canSkipPart ? 'Skip to ' + rosary.skipLabel : 'Skip'} onPress={rosary.skipToNextPart}>
						<Text>Skip</Text>
					</Pressable>
				</View>
			</View>
		</>
	);
}

export default function Rosary() {
	const { dark } = useReadingPreferences();
	const params = useLocalSearchParams<{ date?: string; set?: string; step?: string }>();
	const [today] = useState(todayIso);
	const date = openDate(validIso(params.date), today);
	const { data, isError, refetch } = useQuery({
		queryKey: ['rosary', date, params.set, params.step], queryFn: () => loadSession(date, params.set, params.step),
		gcTime: 0, staleTime: Infinity, retry: 1
	});
	return (
		<PaperBackground>
			<SafeAreaView className="flex-1">
				<StatusBar style={dark ? 'light' : 'dark'} />
				{data ? <PrayerRoom key={JSON.stringify([date, params.set, params.step])} session={data} /> : (
					<View className="flex-1 items-center justify-center gap-4">
						<Text className="text-[20px]">{isError ? 'This day could not be loaded.' : 'Oremus…'}</Text>
						{isError && <>
							<Pressable role="button" className={action} onPress={() => void refetch()}><Text>Try again</Text></Pressable>
							<Pressable role="button" className={action} onPress={() => backToToday(date)}><Text>Back to Today</Text></Pressable>
						</>}
					</View>
				)}
			</SafeAreaView>
		</PaperBackground>
	);
}
