import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ROSARY_SETS, paintingForPart, type RosaryLanguage, type RosarySetId } from '@oremus/content/rosary';
import {
	audioTimeForStep,
	defaultVoiceId,
	extraLabelForAudioTime,
	loadRosaryAudioCatalog,
	loadVoiceCues,
	stepIndexForAudioTime,
	voiceLang,
	type loadRecordings,
	type RosaryAudioCatalog,
	type VoiceCues
} from '../audio';
import { buildRosaryPlan, nextStepLabel } from '../rosary-steps';
import type { RosaryAudioHandle } from './use-rosary-audio';

export const SET_OPTIONS: { value: RosarySetId; label: string }[] = [
	{ value: 'joyful', label: 'Joyful' },
	{ value: 'sorrowful', label: 'Sorrowful' },
	{ value: 'glorious', label: 'Glorious' }
];

export type Positions = Partial<Record<RosarySetId, number>>;

export function useRosary({ initialSet, month, eastertide, onBackToToday, initialPositions = {}, initialLanguage = 'en', recordings, sessionKey }: {
	initialSet: RosarySetId;
	month: number;
	eastertide: boolean;
	onBackToToday: () => void;
	initialPositions?: Positions;
	initialLanguage?: RosaryLanguage;
	/** The recordings, where the page has loaded them already; otherwise they are loaded here. */
	recordings?: Awaited<ReturnType<typeof loadRecordings>>;
	/** When this changes (a new day or deep link), the session resets in place without unmounting the page. */
	sessionKey?: string;
}) {
	const [prevSessionKey, setPrevSessionKey] = useState(sessionKey);
	const [userSetId, setUserSetId] = useState<RosarySetId | null>(null);
	const [language, setLang] = useState<RosaryLanguage>(initialLanguage);
	const [positions, setPositions] = useState<Positions>(initialPositions);
	const [menuOpen, setMenuOpen] = useState(false);
	if (sessionKey !== prevSessionKey) {
		setPrevSessionKey(sessionKey);
		setUserSetId(null);
		setPositions(initialPositions);
		setLang(initialLanguage);
		setMenuOpen(false);
	}
	const setId = userSetId ?? initialSet;
	const stepIndex = positions[setId] ?? 0;
	const setStepIndex = useCallback((index: number) => {
		setPositions(prev => prev[setId] === index ? prev : { ...prev, [setId]: index });
	}, [setId]);
	const [audioCatalog, setAudioCatalog] = useState<RosaryAudioCatalog | null>(recordings?.catalog ?? null);
	const [voiceId, setVoiceId] = useState<string>(recordings?.voiceId ?? 'off');
	const [voiceCues, setVoiceCues] = useState<VoiceCues | null | undefined>(recordings?.cues);
	const [extraLabel, setExtraLabel] = useState<string | null>(null);
	const audioRef = useRef<RosaryAudioHandle | null>(null);
	// Suppresses audio->screen auto-sync briefly after a manual jump so an in-flight tick never snaps back.
	const seekLockUntilRef = useRef(0);

	useEffect(() => {
		if (recordings) return;
		let cancelled = false;
		loadRosaryAudioCatalog().then((cat) => {
			if (cancelled || !cat) return;
			setAudioCatalog(cat);
			const def = defaultVoiceId(cat);
			if (def) setVoiceId(def);
		});
		return () => {
			cancelled = true;
		};
	}, []);

	const activeVoice = useMemo(
		() => (audioCatalog && voiceId !== 'off' ? audioCatalog.voices.find((v) => v.id === voiceId) ?? null : null),
		[audioCatalog, voiceId]
	);

	useEffect(() => {
		let cancelled = false;
		if (!activeVoice) {
			setVoiceCues(undefined);
			setExtraLabel(null);
			return;
		}
		loadVoiceCues(activeVoice.id).then((cues) => {
			if (!cancelled) setVoiceCues(cues);
		});
		return () => {
			cancelled = true;
		};
	}, [activeVoice]);

	const setCues = voiceCues?.[setId] ?? null;
	useEffect(() => {
		seekLockUntilRef.current = 0;
		setExtraLabel(null);
	}, [setId, voiceId]);

	const chooseVoice = (next: string) => {
		if (next === voiceId) return;
		setVoiceCues(undefined);
		setExtraLabel(null);
		setVoiceId(next);
		const matchedLang = voiceLang(audioCatalog, next === 'off' ? null : next);
		if (matchedLang) setLang(matchedLang);
	};

	const plan = useMemo(() => buildRosaryPlan(month, eastertide), [month, eastertide]);
	const clampedStepIndex = Math.min(stepIndex, plan.steps.length - 1);
	const step = plan.steps[clampedStepIndex];
	const part = plan.parts[step.partIndex];
	const set = ROSARY_SETS[setId];

	const { mysteryIndex, pastDecades } = paintingForPart(part);
	const painting = set.mysteries[mysteryIndex];

	// Navigate to a specific step AND seek the cued recording straight to that bead/decade (or pause for After prayers).
	const jumpToStep = useCallback(
		(targetIndex: number) => {
			const clamped = Math.max(0, Math.min(targetIndex, plan.steps.length - 1));
			setStepIndex(clamped);
			if (!setCues) return;
			const targetStep = plan.steps[clamped];
			const targetTime = audioTimeForStep(targetStep, setCues);
			seekLockUntilRef.current = Date.now() + 900;
			if (targetTime !== null) {
				audioRef.current?.seekTo(targetTime);
			} else if (targetStep.kind === 'after-page') {
				audioRef.current?.pause();
			}
		},
		[plan.steps, setCues, setStepIndex]
	);

	// Auto-advance beads and mystery paintings hands-free while a cued recording plays.
	const handleAudioTimeUpdate = useCallback(
		(currentTime: number, playing: boolean) => {
			if (!setCues) return;
			const nextExtra = playing ? extraLabelForAudioTime(plan.steps, setCues, currentTime) : null;
			setExtraLabel((prev) => (prev === nextExtra ? prev : nextExtra));
			if (!playing || Date.now() < seekLockUntilRef.current) return;
			const syncedIdx = stepIndexForAudioTime(plan.steps, setCues, currentTime);
			if (syncedIdx !== null) {
				setStepIndex(syncedIdx);
			}
		},
		[plan.steps, setCues, setStepIndex]
	);

	/** Open the bead a cued recording has been moved to, playing or not. */
	const followTo = (seconds: number) => {
		const index = setCues && stepIndexForAudioTime(plan.steps, setCues, seconds);
		if (index !== null) setStepIndex(index);
	};

	const goNextStep = () => {
		if (clampedStepIndex < plan.steps.length - 1) jumpToStep(clampedStepIndex + 1);
		else onBackToToday();
	};

	const goPrevStep = () => {
		if (clampedStepIndex > 0) jumpToStep(clampedStepIndex - 1);
		else onBackToToday();
	};

	const nextPart = step.partIndex < plan.parts.length - 1 ? plan.parts[step.partIndex + 1] : null;
	const skipToNextPart = () => {
		if (nextPart) jumpToStep(plan.partStartIndex[nextPart.id]);
		else onBackToToday();
	};

	const primaryLabel = nextStepLabel(plan, clampedStepIndex);
	const canSkipPart = Boolean(nextPart && plan.partStartIndex[nextPart.id] > clampedStepIndex + 1);
	const skipLabel = nextPart ? nextPart.label : '';

	return {
		setId, setUserSetId, language, setLang, positions, menuOpen, setMenuOpen, audioCatalog,
		voiceId, chooseVoice, activeVoice: voiceCues === undefined ? null : activeVoice, audioRef, setCues, extraLabel, handleAudioTimeUpdate, followTo,
		plan, clampedStepIndex, step, part, set, painting, pastDecades, jumpToStep, goNextStep,
		goPrevStep, skipToNextPart, primaryLabel, canSkipPart, skipLabel
	};
}
