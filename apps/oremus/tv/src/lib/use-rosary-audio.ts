import { ROSARY_SETS, type RosarySetId } from '@oremus/content/rosary';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Platform } from 'react-native';
import { audioTrackUri, type RosaryVoice } from '../audio';
import { useChant } from '../components/ChantContext';
import { usePlaybackError } from './use-playback-error';

export interface RosaryAudioHandle {
	seekTo: (seconds: number) => void;
	pause: () => void;
}

export interface RosaryAudioOptions {
	voice: RosaryVoice | null;
	setId: RosarySetId;
	isActive: boolean;
	/** Where the open prayer begins in the recording. */
	initialTime?: number;
	/** The recording's length when it is known before it loads. */
	knownDuration?: number;
	/** Shows the recording and its controls on a phone's lock screen. */
	lockScreen?: boolean;
	/** Changes when a new day or link opens, pausing and resetting to `initialTime` even for the same voice and set. */
	resetKey?: string;
	onTimeUpdate?: (currentTime: number, playing: boolean) => void;
	onFirstPlay: () => void;
}

/**
 * A Rosary recording on `expo-audio`, for TV, phone and web alike. It pauses when the Rosary is left or the chant
 * starts, and reports its position so that a cued recording turns the beads and paintings by itself.
 */
export function useRosaryAudio(ref: Ref<RosaryAudioHandle>, {
	voice, setId, isActive, initialTime = 0, knownDuration = 0, lockScreen, resetKey = '', onTimeUpdate, onFirstPlay
}: RosaryAudioOptions) {
	const player = useAudioPlayer(null, { updateInterval: 500 });
	const status = useAudioPlayerStatus(player);
	const { failed, clearError } = usePlaybackError(player);
	const started = useRef(false);
	const [pending, setPending] = useState<number | null>(initialTime || null);
	const lastPosition = useRef(initialTime);
	const chant = useChant();
	const seek = useCallback((seconds: number) => {
		const target = Math.max(0, seconds);
		lastPosition.current = target;
		if (started.current && status.isLoaded && !failed) void player.seekTo(target);
		else setPending(target);
	}, [failed, player, status.isLoaded]);

	// Another recording, day, or the same voice on other mysteries waits at the open prayer until it is played.
	const recording = voice && `${voice.id}:${setId}:${resetKey}`;
	const opened = useRef(recording);
	useEffect(() => {
		if (opened.current === recording) return;
		opened.current = recording;
		player.pause();
		started.current = false;
		lastPosition.current = initialTime;
		setPending(initialTime);
	}, [recording]);

	// Mutually exclusive audio focus: starting Chant pauses Rosary, and starting Rosary pauses Chant.
	useEffect(() => chant.registerForegroundPauser(() => player.pause()), [chant, player]);

	useImperativeHandle(ref, () => ({ seekTo: seek, pause: () => player.pause() }), [player, seek]);

	useEffect(() => {
		if (!isActive) player.pause();
	}, [isActive, player]);

	const loaded = started.current && status.duration > 0;
	const duration = loaded ? status.duration : knownDuration;
	const current = pending ?? (failed || !started.current ? lastPosition.current : Math.max(0, status.currentTime ?? 0));

	useEffect(() => {
		if (pending !== null && started.current && status.isLoaded && !failed) {
			void player.seekTo(pending);
			setPending(null);
			return;
		}
		const following = started.current && status.playing && status.isLoaded && !failed;
		if (following) lastPosition.current = current;
		onTimeUpdate?.(current, following);
	}, [current, failed, pending, player, status.isLoaded, status.playing, onTimeUpdate]);

	const togglePlay = () => {
		if (!voice) return;
		if (status.playing && !failed) {
			player.pause();
			return;
		}
		chant.pause();
		if (!started.current || failed) {
			clearError();
			player.replace({ uri: audioTrackUri(voice, setId) });
			if (!started.current) onFirstPlay();
			else setPending(lastPosition.current);
			// Set the initial web position inside the user gesture, before audio can sound.
			if (Platform.OS === 'web' && lastPosition.current) {
				void player.seekTo(lastPosition.current);
				setPending(null);
			}
			started.current = true;
		}
		if (lockScreen) {
			player.setActiveForLockScreen(true, {
				title: ROSARY_SETS[setId].name, artist: voice.label, albumTitle: 'Oremus'
			}, {
				showSeekForward: true, showSeekBackward: true,
				seekForwardIntervalSeconds: 15, seekBackwardIntervalSeconds: 15
			});
		}
		player.play();
	};

	const playing = status.playing && !failed;
	return {
		playing, failed, current, duration, togglePlay, seek,
		seekBy: (delta: number) => seek(duration > 0 ? Math.min(duration, current + delta) : current + delta),
		action: failed ? 'Retry' : playing ? 'Pause' : 'Play'
	};
}

export type RosaryAudio = ReturnType<typeof useRosaryAudio>;
