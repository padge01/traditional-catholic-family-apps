import { mysteriesFor } from '@oremus/content/liturgy';
import { PRAYER_LANGUAGES } from '@oremus/content/prayers';
import { type RosaryLanguage, type RosarySetId } from '@oremus/content/rosary';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { audioTimeForStep, loadRecordings } from '../audio';
import { OrderButton, OrderList } from '../components/OrderList';
import { Page, ReadingPage, Waiting } from '../components/Page';
import { ReadingChoices } from '../components/ReadingChoices';
import { ReadingText } from '../components/ReadingPreferences';
import { PlayButton, Position, RecordingName, RosaryPlayer } from '../components/RosaryPlayer';
import { beadName, BeadStrand, RosaryReading, rosaryHeading } from '../components/RosaryReading';
import { Action } from '../components/ui/action';
import { Chooser } from '../components/ui/chooser';
import { Text } from '../components/ui/text';
import { eastertide, loadDay, rosaryMediaUri, todayIso, validIso } from '../content';
import { inLanguage } from '../lib/language';
import { useLayout } from '../lib/layout';
import { savedRosary, saveRosary } from '../lib/rosary-session';
import { SET_OPTIONS, useRosary } from '../lib/use-rosary';
import { cn } from '../lib/utils';
import { openDate } from '../local-day';
import { buildRosaryPlan } from '../rosary-steps';

const LANGUAGE = 'rosary-lang';

async function loadSession(date: string, requestedSet?: string, requestedPart?: string) {
	const [day, language, recordings] = await Promise.all([loadDay(date), AsyncStorage.getItem(LANGUAGE).catch(() => null), loadRecordings()]);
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
	return {
		key: JSON.stringify([date, requestedSet, requestedPart]),
		date, daySet, initialSet, month, eastertide: easter, initialPositions, initialLanguage, recordings
	};
}

function backToToday(date: string) {
	if (router.canGoBack()) router.back();
	else router.replace({ pathname: '/', params: { date } });
}

const ORDINALS = ['First', 'Second', 'Third', 'Fourth', 'Fifth'];

function PrayerRoom({ date, session }: { date: string; session: Awaited<ReturnType<typeof loadSession>> }) {
	const { width, sideways, full, columns } = useLayout();
	const focused = useIsFocused();
	const { date: sessionDate, daySet } = session;
	const rosary = useRosary({ ...session, sessionKey: session.key, onBackToToday: () => backToToday(date) });
	const { step, set, setId, plan, positions, language, painting, pastDecades, activeVoice, clampedStepIndex, setCues, audioCatalog, voiceId } = rosary;
	const first = clampedStepIndex === 0;
	const final = clampedStepIndex === plan.steps.length - 1;
	const after = step.kind === 'after-page';

	useEffect(() => { saveRosary(sessionDate, { set: setId, positions }); }, [sessionDate, setId, positions]);
	useEffect(() => { void AsyncStorage.setItem(LANGUAGE, language).catch(() => undefined); }, [language]);

	const { title, line } = rosaryHeading(step, language, setId);
	const bead = beadName(step);
	const strand = <BeadStrand responsive step={step} />;
	const mystery = SET_OPTIONS.find(option => option.value === setId)!.label;
	const order = {
		label: 'The order of the Rosary',
		items: plan.parts.map((part, i) => 'mysteryIndex' in part ? `${i} · ${set.mysteries[part.mysteryIndex].title}` : part.label),
		active: step.partIndex,
		onSelect: (i: number) => rosary.jumpToStep(plan.partStartIndex[plan.parts[i].id])
	};
	const recordings = audioCatalog && [{ value: 'off', label: 'Silent' }, ...audioCatalog.voices.map(v => ({ value: v.id, label: v.label }))];
	const options = !columns && (
		<OrderButton {...order} title="The Rosary" description={full ? 'Order' : 'Options'} button={full ? 'Order' : 'Options'} variant={full ? undefined : 'ghost'}
			open={rosary.menuOpen} onOpenChange={rosary.setMenuOpen}>
			{!full && (
				<View className="gap-2 border-b border-border p-3">
					<ReadingChoices label="Mysteries" value={setId} options={SET_OPTIONS} onChange={rosary.setUserSetId} />
					<ReadingChoices label="Prayer language" options={PRAYER_LANGUAGES} value={language} onChange={rosary.setLang} />
					{recordings && <ReadingChoices label="Rosary recording" options={recordings} value={voiceId} onChange={rosary.chooseVoice} />}
					{!after && <View className="flex-row"><Position /></View>}
				</View>
			)}
		</OrderButton>
	);

	const foot = <>
		<View className={cn('flex-row items-center gap-3', columns ? 'mr-8 flex-[0.9]' : width >= 600 ? 'shrink' : 'shrink-0')}>
			<PlayButton word={width >= 600} disabled={after} />
			{columns ? !after && <Position /> : width >= 600 && <RecordingName />}
		</View>
		<View className="min-w-0 flex-1 flex-row items-center gap-2">
			<Action icon="left" className="px-2" onPress={rosary.goPrevStep} accessibilityLabel={first ? 'Today' : 'Previous bead'} />
			<Action variant="primary" end="right" className={cn('flex-1', full && 'min-h-12')} onPress={rosary.goNextStep} accessibilityLabel={rosary.primaryLabel}>
				{final ? 'Finish' : rosary.primaryLabel}
			</Action>
			{full && (
				<Action disabled={!rosary.canSkipPart} accessibilityLabel={rosary.canSkipPart ? 'Skip to ' + rosary.skipLabel : 'Skip'} onPress={rosary.skipToNextPart}>Skip</Action>
			)}
		</View>
	</>;

	return (
		<RosaryPlayer ref={rosary.audioRef} voice={activeVoice} setId={setId} isActive={focused && !after} lockScreen resetKey={session.key}
			initialTime={audioTimeForStep(step, setCues) ?? 0} knownDuration={setCues?.duration} extraLabel={rosary.extraLabel}
			followTo={rosary.followTo} onTimeUpdate={rosary.handleAudioTimeUpdate} onFirstPlay={() => { if (activeVoice) rosary.setLang(activeVoice.lang); }}>
			<ReadingPage date={date} foot={foot} artLast menuOnly place={sessionDate + setId + step.kind + step.partId + ('pageIndex' in step ? step.pageIndex : '')}
				art={{ uri: rosaryMediaUri(painting.art), w: painting.w, h: painting.h, title: painting.title, by: painting.artCredit, faded: pastDecades }}
				aside={<OrderList {...order} columns />}
				head={<>
					{full && (
						<View className="flex-row flex-wrap gap-2">
							<Chooser label="Mysteries" value={setId} onChange={rosary.setUserSetId}
								options={SET_OPTIONS.map(option => ({ ...option, note: option.value === daySet.id ? 'for this day' : undefined }))} />
							<Chooser label="Prayer language" options={PRAYER_LANGUAGES} value={language} onChange={rosary.setLang} />
							{recordings && <Chooser label="Rosary recording" icon={voiceId === 'off' ? 'mute' : 'volume'} options={recordings} value={voiceId} onChange={rosary.chooseVoice} />}
							{options}
						</View>
					)}
					<View className={sideways ? undefined : 'gap-1'}>
						<Text role="heading" aria-level={1} {...inLanguage('mysteryIndex' in step ? language : 'en')}
							className={cn('font-heading', columns ? 'text-display' : 'text-heading', sideways && 'pr-12 text-section')}>
							{title}
						</Text>
						<View className="flex-row items-center justify-between gap-3">
							<Text accessibilityLiveRegion="polite" className="shrink text-label text-rubric">
								{'mysteryIndex' in step && full ? `${ORDINALS[step.mysteryIndex]} ${mystery} Mystery · ${bead}` : bead ?? line}
							</Text>
							{sideways && strand}
							{!full && options}
						</View>
					</View>
					{!sideways && bead && strand}
				</>}>
				<ReadingText>
					<RosaryReading text={columns ? 'text-reading-lg' : 'text-reading'} date={sessionDate} step={step} language={language} setId={setId} />
				</ReadingText>
			</ReadingPage>
		</RosaryPlayer>
	);
}

export default function Rosary() {
	const params = useLocalSearchParams<{ date?: string; set?: string; step?: string }>();
	const [today] = useState(todayIso);
	const date = openDate(validIso(params.date), today);
	const { data, isError, refetch } = useQuery({
		queryKey: ['rosary', date, params.set, params.step], queryFn: () => loadSession(date, params.set, params.step),
		placeholderData: keepPreviousData, gcTime: 0, staleTime: Infinity, retry: 1
	});
	if (data && !isError) return <PrayerRoom date={date} session={data} />;
	return <Page date={date}><Waiting error={isError && 'This day could not be loaded.'} retry={refetch} /></Page>;
}
