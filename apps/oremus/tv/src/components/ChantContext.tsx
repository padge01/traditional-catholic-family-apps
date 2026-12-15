/**
 * App-wide Sacred Chant & Polyphony player for Oremus TV, powered by `expo-audio`.
 *
 * Lives above `NavigationContainer` so chant plays seamlessly across Today, Rosary, Prayers, Jesse Tree, and Calendar.
 * Coordinates mutually exclusive playback with foreground Rosary recordings and exposes `useScreenFocus()` so opening
 * the Chant dialog cleanly deactivates whichever screen's `SpatialNavigationRoot` sits beneath it.
 */
import { useIsFocused } from '@react-navigation/native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as v from 'valibot';
import { ChantCatalogSchema, type ChantTrack } from '@oremus/content/chant';
import { bundledAssetUri, readBundledJson } from '../lib/bundled-assets';
import { usePlaybackError } from '../lib/use-playback-error';

export interface ChantContextValue {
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
		catalogPromise = readBundledJson('chant.json')
			.then((raw) => (raw ? v.parse(ChantCatalogSchema, raw).tracks : []))
			.catch(() => []);
	}
	return catalogPromise;
}

export function ChantProvider({ children }: { children: ReactNode }) {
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
		loadChantTracks().then((list) => {
			if (!cancelled) setTracks(list);
		});
		return () => {
			cancelled = true;
		};
	}, []);

	// Keep native looping enabled and recover cleanly if a platform signals track end without auto-looping.
	useEffect(() => {
		player.loop = true;
	}, [player]);

	useEffect(() => {
		if (trackId && status.didJustFinish) {
			player.seekTo(0);
			player.play();
		}
	}, [player, status.didJustFinish, trackId]);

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

			if (loadedIdRef.current === id && !failed) {
				if (status.playing) {
					player.pause();
				} else {
					pauseForegroundAudio();
					player.loop = true;
					player.play();
				}
				return;
			}

			pauseForegroundAudio();
			loadedIdRef.current = id;
			setTrackId(id);
			clearError();
			player.pause();
			player.replace({ uri: bundledAssetUri(track.file) });
			player.loop = true;
			player.play();
		},
		[tracks, status.playing, player, pauseForegroundAudio, failed, clearError]
	);

	const togglePlayPause = useCallback(() => {
		if (trackId) selectTrack(trackId);
	}, [trackId, selectTrack]);

	const pause = useCallback(() => {
		player.pause();
	}, [player]);

	const stop = useCallback(() => {
		player.pause();
		loadedIdRef.current = null;
		setTrackId(null);
	}, [player]);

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
