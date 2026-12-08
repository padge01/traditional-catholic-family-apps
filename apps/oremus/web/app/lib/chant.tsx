import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as v from 'valibot';
import { ChantCatalogSchema, type ChantTrack } from '@oremus/content/chant';

const VOLUME_KEY = 'oremus-chant-volume';
const DEFAULT_VOLUME = 0.45;

export interface ChantContextValue {
	tracks: ChantTrack[];
	trackId: string | null;
	activeTrack: ChantTrack | null;
	playing: boolean;
	volume: number;
	open: boolean;
	setOpen: (open: boolean) => void;
	selectTrack: (id: string) => void;
	togglePlayPause: () => void;
	stop: () => void;
	setVolume: (volume: number) => void;
}

const ChantContext = createContext<ChantContextValue | null>(null);

function readVolume(): number {
	try {
		const raw = Number(localStorage.getItem(VOLUME_KEY));
		if (Number.isFinite(raw) && raw >= 0.08 && raw <= 1) return raw;
	} catch {
		/* default */
	}
	return DEFAULT_VOLUME;
}

/**
 * Persistent Sacred Chant & Polyphony audio provider for Oremus Web.
 * Holds one `<audio loop>` element across route changes and reads `/chant.json` (which always returns HTTP 200,
 * with an empty track list on public builds that omit local audio).
 */
export function ChantProvider({ children }: { children: ReactNode }) {
	const audioRef = useRef<HTMLAudioElement>(null);
	const [tracks, setTracks] = useState<ChantTrack[]>([]);
	const [trackId, setTrackId] = useState<string | null>(null);
	const [playing, setPlaying] = useState(false);
	const [volume, setVolumeState] = useState<number>(DEFAULT_VOLUME);
	const [open, setOpen] = useState(false);

	useEffect(() => {
		const saved = readVolume();
		setVolumeState(saved);
		if (audioRef.current) audioRef.current.volume = saved;

		let cancelled = false;
		fetch('/chant.json')
			.then((res) => (res.ok ? res.json() : null))
			.then((raw) => {
				if (cancelled || !raw) return;
				const parsed = v.parse(ChantCatalogSchema, raw);
				setTracks(parsed.tracks);
			})
			.catch(() => {
				/* no local chant tracks */
			});
		return () => {
			cancelled = true;
		};
	}, []);

	const activeTrack = useMemo(
		() => (trackId ? tracks.find((t) => t.id === trackId) ?? null : null),
		[tracks, trackId]
	);

	const setVolume = useCallback((next: number) => {
		const clamped = Math.min(1, Math.max(0.08, next));
		setVolumeState(clamped);
		if (audioRef.current) audioRef.current.volume = clamped;
		try {
			localStorage.setItem(VOLUME_KEY, String(clamped));
		} catch {
			/* ignore */
		}
	}, []);

	const selectTrack = useCallback(
		(id: string) => {
			const el = audioRef.current;
			const track = tracks.find((t) => t.id === id);
			if (!el || !track) return;

			if (trackId === id) {
				if (el.paused) {
					el.play().catch(() => setPlaying(false));
				} else {
					el.pause();
				}
				return;
			}

			setTrackId(id);
			el.src = `/${track.file.replace(/^\/+/, '')}`;
			el.volume = volume;
			el.loop = true;
			el.play().catch(() => setPlaying(false));
		},
		[tracks, trackId, volume]
	);

	const togglePlayPause = useCallback(() => {
		const el = audioRef.current;
		if (!el || !trackId) return;
		if (el.paused) el.play().catch(() => setPlaying(false));
		else el.pause();
	}, [trackId]);

	const stop = useCallback(() => {
		const el = audioRef.current;
		if (el) {
			el.pause();
			el.removeAttribute('src');
			el.load();
		}
		setTrackId(null);
		setPlaying(false);
	}, []);

	// Wire Media Session metadata & controls for phone lock screens.
	useEffect(() => {
		if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
		if (!activeTrack) {
			navigator.mediaSession.metadata = null;
			return;
		}
		try {
			navigator.mediaSession.metadata = new MediaMetadata({
				title: activeTrack.label,
				artist: 'Oremus · Sacred Chant & Polyphony',
				album: activeTrack.subtitle
			});
			navigator.mediaSession.setActionHandler('play', () => audioRef.current?.play().catch(() => {}));
			navigator.mediaSession.setActionHandler('pause', () => audioRef.current?.pause());
			navigator.mediaSession.setActionHandler('stop', () => stop());
		} catch {
			/* unsupported */
		}
	}, [activeTrack, stop]);

	const value = useMemo<ChantContextValue>(
		() => ({
			tracks,
			trackId,
			activeTrack,
			playing,
			volume,
			open,
			setOpen,
			selectTrack,
			togglePlayPause,
			stop,
			setVolume
		}),
		[tracks, trackId, activeTrack, playing, volume, open, selectTrack, togglePlayPause, stop, setVolume]
	);

	return (
		<ChantContext.Provider value={value}>
			{children}
			<audio
				ref={audioRef}
				loop
				preload="none"
				data-chant-player=""
				onPlay={() => setPlaying(true)}
				onPause={() => setPlaying(false)}
				onError={() => setPlaying(false)}
			/>
		</ChantContext.Provider>
	);
}

export function useChant(): ChantContextValue {
	const ctx = useContext(ChantContext);
	if (!ctx) throw new Error('useChant must be used inside ChantProvider');
	return ctx;
}
