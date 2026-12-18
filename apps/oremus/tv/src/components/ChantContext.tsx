/**
 * App-wide Sacred Chant & Polyphony player for Oremus, powered by `expo-audio`.
 *
 * Lives above `NavigationContainer` so chant plays seamlessly across Today, Rosary, Prayers, Jesse Tree, and Calendar.
 * Coordinates mutually exclusive playback with foreground Rosary recordings and exposes `useScreenFocus()` so opening
 * the Chant dialog cleanly deactivates whichever screen's `SpatialNavigationRoot` sits beneath it.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from 'expo-router';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as v from 'valibot';
import { ChantCatalogSchema, PUBLIC_CHANT, type ChantTrack } from '@oremus/content/chant';
import { bundledAssetUri, readBundledJson } from '../lib/bundled-assets';
import { usePlaybackError } from '../lib/use-playback-error';

const VOLUME_KEY = 'oremus-chant-volume';

export interface ChantContextValue {
	volume: number | null;
	setVolume: (value: number) => void;
	tracks: ChantTrack[];
	trackId: string | null;
	activeTrack: ChantTrack | null;
	playing: boolean;
	failed: boolean;
	dialogOpen: boolean;
	openDialog: () => void;
	closeDialog: () => void;
	selectTrack: (id: string) => void;
	togglePlayPause: () => void;
	pause: () => void;
	stop: () => void;
	/** Registers a callback to pause foreground audio (e.g. guided Rosary) whenever chant begins playing. */
	registerForegroundPauser: (pauser: () => void) => () => void;
}

const ChantContext = createContext<ChantContextValue | null>(null);

let catalogPromise: Promise<ChantTrack[]> | undefined;

function loadChantTracks(): Promise<ChantTrack[]> {
	if (!catalogPromise) {
		// A failed read offers the public recordings for now and is read again next time, never kept as empty.
		catalogPromise = readBundledJson('chant.json')
			.then((raw) => (raw ? v.parse(ChantCatalogSchema, raw).tracks : []))
			.catch(() => {
				catalogPromise = undefined;
				return PUBLIC_CHANT.tracks;
			});
	}
	return catalogPromise;
}

export function ChantProvider({ children, responsive = false }: { children: ReactNode; responsive?: boolean }) {
	const [volume, setLevel] = useState<number | null>(null);
	const [tracks, setTracks] = useState<ChantTrack[]>([]);
	const [trackId, setTrackId] = useState<string | null>(null);
	const [dialogOpen, setDialogOpen] = useState(false);

	const player = useAudioPlayer(null, { updateInterval: 500 });
	const status = useAudioPlayerStatus(player);
	const { failed, clearError } = usePlaybackError(player);
	const loadedIdRef = useRef<string | null>(null);
	const foregroundPausersRef = useRef(new Set<() => void>());

	useEffect(() => {
		let cancelled = false;
		const saved = responsive ? AsyncStorage.getItem(VOLUME_KEY).catch(() => null) : null;
		void Promise.all([loadChantTracks(), saved]).then(([list, level]) => {
			if (cancelled) return;
			if (responsive) {
				// Some browsers (notably iOS) only support the physical volume buttons.
				player.volume = 0.45;
				if (Math.abs(player.volume - 0.45) < 0.01) {
					const value = Number(level);
					setLevel(value >= 0.08 && value <= 1 ? value : 0.45);
				}
			}
			setTracks(responsive && !list.length ? PUBLIC_CHANT.tracks : list);
		});
		return () => { cancelled = true; };
	}, [player, responsive]);

	const setVolume = useCallback((value: number) => {
		const level = Math.max(0.08, Math.min(1, value));
		player.volume = level;
		setLevel(level);
		void AsyncStorage.setItem(VOLUME_KEY, String(level)).catch(() => undefined);
	}, [player]);

	// Keep the original TV fallback for devices that still report an end event on a looping track.
	useEffect(() => {
		if (!responsive && trackId && status.didJustFinish) {
			void player.seekTo(0);
			player.play();
		}
	}, [player, responsive, status.didJustFinish, trackId]);

	const pauseForegroundAudio = useCallback(() => {
		for (const pauser of foregroundPausersRef.current) {
			pauser();
		}
	}, []);

	const registerForegroundPauser = useCallback((pauser: () => void) => {
		foregroundPausersRef.current.add(pauser);
		return () => {
			foregroundPausersRef.current.delete(pauser);
		};
	}, []);

	const selectTrack = useCallback(
		(id: string) => {
			const track = tracks.find((t) => t.id === id);
			if (!track) return;

			if (loadedIdRef.current === id && !failed && status.playing) {
				player.pause();
				return;
			}
			pauseForegroundAudio();
			if (loadedIdRef.current !== id || failed) {
				clearError();
				player.pause();
				player.replace({ uri: bundledAssetUri(track.file) });
				loadedIdRef.current = id;
				setTrackId(id);
				player.loop = true;
				if (volume !== null) player.volume = volume;
			}
			if (responsive) {
				player.setActiveForLockScreen(true, {
					title: track.label, artist: 'Oremus', albumTitle: 'Sacred Chant & Polyphony'
				});
			}
			player.play();
		},
		[tracks, status.playing, player, pauseForegroundAudio, failed, clearError, volume, responsive]
	);

	const togglePlayPause = useCallback(() => {
		if (trackId) selectTrack(trackId);
	}, [trackId, selectTrack]);

	const pause = useCallback(() => {
		player.pause();
		if (responsive && loadedIdRef.current) player.clearLockScreenControls();
	}, [player, responsive]);

	const stop = useCallback(() => {
		pause();
		loadedIdRef.current = null;
		clearError();
		setTrackId(null);
	}, [pause, clearError]);

	const openDialog = useCallback(() => {
		if (tracks.length > 0) setDialogOpen(true);
	}, [tracks.length]);

	const closeDialog = useCallback(() => setDialogOpen(false), []);

	const activeTrack = useMemo(
		() => (trackId ? tracks.find((t) => t.id === trackId) ?? null : null),
		[tracks, trackId]
	);

	const value = useMemo<ChantContextValue>(
		() => ({
			volume,
			setVolume,
			tracks,
			trackId,
			activeTrack,
			playing: Boolean(trackId && status.playing && !failed),
			failed,
			dialogOpen,
			openDialog,
			closeDialog,
			selectTrack,
			togglePlayPause,
			pause,
			stop,
			registerForegroundPauser
		}),
		[
			volume,
			setVolume,
			tracks,
			trackId,
			activeTrack,
			status.playing,
			failed,
			dialogOpen,
			openDialog,
			closeDialog,
			selectTrack,
			togglePlayPause,
			pause,
			stop,
			registerForegroundPauser
		]
	);

	return <ChantContext.Provider value={value}>{children}</ChantContext.Provider>;
}

export function useChant(): ChantContextValue {
	const ctx = useContext(ChantContext);
	if (!ctx) {
		throw new Error('useChant must be used inside ChantProvider');
	}
	return ctx;
}

/**
 * Whether this screen's `SpatialNavigationRoot` should handle D-pad input right now.
 * Deactivates cleanly whenever the screen is not focused OR the root-level Chant dialog is open.
 */
export function useScreenFocus(): boolean {
	const isFocused = useIsFocused();
	const { dialogOpen } = useChant();
	return isFocused && !dialogOpen;
}
