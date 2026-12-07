/**
 * The one audio player for the whole app. It holds a single <audio> element in the root layout, so a story or piece of
 * music keeps playing while the family moves between pages, and (as a plain media element) on a locked phone. The
 * phone's lock screen and headphones drive it through the Media Session. It keeps the sleep timer, remembers playback
 * speed, and saves exact chapter/second progress and completion on every seek, chapter change, pause, and background.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { absoluteMediaUrl, mediaUrl } from '~/lib/media';
import { addCompletedChapter, browserStore, readSpeed, savePlace, saveSpeed, type Speed } from '~/lib/progress';
import { nextIndex, previousIndex, type Repeat } from '~/lib/queue';
import { runOut, startSleep, type Sleep, type SleepChoice } from '~/lib/sleep';

/** One recording: a chapter, a piece of music, or a picture book's reading. Paths are in the media folder. */
export type Track = { id: string; title: string; file: string; duration: number; cover?: string };

/** What is playing: an audiobook's chapters, the music, or a picture book's readings. */
export type Program = {
	kind: 'audiobook' | 'music' | 'book';
	id: string;
	title: string;
	subtitle: string;
	cover: string;
	/** The page that shows it (the mini-player returns there). */
	href: string;
	tracks: Track[];
	/** A picture book's page at a time in a reading, and its page count, saved with its place. */
	pages?: { count: number; at: (index: number, time: number) => number };
};

type State = {
	program: Program | null;
	index: number;
	playing: boolean;
	/** The recording's own length once it has loaded (else the catalog's). */
	duration: number;
	speed: Speed;
	sleep: Sleep;
	repeat: Repeat;
	problem: string | null;
};

type Player = State & {
	track: Track | null;
	/** Starts a program at a track (and a time in it); plays at once when asked, in the press that asked. */
	load: (program: Program, index: number, options?: { at?: number; play?: boolean; skipSave?: boolean }) => void;
	play: () => void;
	pause: () => void;
	toggle: () => void;
	seek: (seconds: number) => void;
	skip: (seconds: number) => void;
	goTo: (index: number) => void;
	next: () => void;
	previous: () => void;
	setSpeed: (speed: Speed) => void;
	setSleep: (choice: SleepChoice) => void;
	setRepeat: (repeat: Repeat) => void;
	/** Stops and puts the player away. */
	close: () => void;
	isCurrent: (kind: Program['kind'], id: string) => boolean;
	/** The element itself, for the reader's word-by-word clock. */
	element: () => HTMLAudioElement | null;
};

const PlayerContext = createContext<Player | null>(null);

/** How often a place is saved while playing. */
const SAVE_EVERY_MS = 5000;

const SKIP = 15;

export function AudioPlayerProvider({ children }: { children: ReactNode }) {
	const audio = useRef<HTMLAudioElement>(null);
	const [state, setState] = useState<State>(() => ({
		program: null,
		index: 0,
		playing: false,
		duration: 0,
		speed: readSpeed(browserStore()),
		sleep: { kind: 'off' },
		repeat: 'off',
		problem: null
	}));
	// The newest state for event handlers that outlive a render (the media element's, the lock screen's).
	const now = useRef(state);
	now.current = state;
	const pendingSeek = useRef<number | null>(null);
	const lastSave = useRef(0);

	const save = useCallback(
		(opts?: { done?: boolean; index?: number; time?: number; completed?: number[] }) => {
			const { program } = now.current;
			const el = audio.current;
			if (!program || !el || program.kind === 'music') return;
			const index = opts?.index ?? now.current.index;
			const time = opts?.time ?? pendingSeek.current ?? el.currentTime;
			lastSave.current = Date.now();
			savePlace(browserStore(), {
				kind: program.kind,
				id: program.id,
				index,
				time,
				at: Date.now(),
				done: opts?.done ?? false,
				...(opts?.completed ? { completed: opts.completed } : {}),
				...(program.pages && { page: program.pages.at(index, time), pages: program.pages.count })
			});
		},
		[]
	);

	const applyRate = useCallback((el: HTMLAudioElement, kind: Program['kind'], speed: Speed) => {
		el.playbackRate = kind === 'music' ? 1 : speed;
	}, []);

	const startTrack = useCallback(
		(program: Program, index: number, at: number, play: boolean) => {
			const el = audio.current;
			const track = program.tracks[index];
			if (!el || !track) return;
			pendingSeek.current = at > 0 ? at : null;
			timeStore.set(at);
			el.src = mediaUrl(track.file);
			applyRate(el, program.kind, now.current.speed);
			el.load();
			setState((s) => ({ ...s, program, index, duration: track.duration, problem: null, playing: play }));
			// Called within the press that asked, so a phone lets it play.
			if (play) el.play().catch(() => setState((s) => ({ ...s, playing: false })));
		},
		[applyRate]
	);

	const load = useCallback<Player['load']>(
		(program, index, options = {}) => {
			if (!options.skipSave) save();
			const repeat = program.kind === 'music' ? 'all' : 'off';
			setState((s) => ({ ...s, repeat: s.program?.kind === program.kind ? s.repeat : repeat }));
			startTrack(program, index, options.at ?? 0, options.play ?? false);
		},
		[save, startTrack]
	);

	const play = useCallback(() => {
		const el = audio.current;
		if (!el) return;
		if (now.current.program) applyRate(el, now.current.program.kind, now.current.speed);
		el.play().catch(() => setState((s) => ({ ...s, playing: false })));
	}, [applyRate]);
	const pause = useCallback(() => audio.current?.pause(), []);
	const toggle = useCallback(() => (audio.current?.paused ? play() : pause()), [play, pause]);

	const seek = useCallback(
		(seconds: number) => {
			const el = audio.current;
			if (!el) return;
			const end = Number.isFinite(el.duration) ? el.duration : now.current.duration;
			const t = Math.min(Math.max(0, seconds), Math.max(0, end - 0.25));
			if (el.readyState >= HTMLMediaElement.HAVE_METADATA) el.currentTime = t;
			else pendingSeek.current = t;
			timeStore.set(t);
			save({ time: t });
		},
		[save]
	);
	const skip = useCallback((seconds: number) => seek((audio.current?.currentTime ?? 0) + seconds), [seek]);

	const goTo = useCallback(
		(index: number) => {
			const { program } = now.current;
			if (!program || !program.tracks[index]) return;
			startTrack(program, index, 0, true);
			save({ index, time: 0, done: false });
		},
		[save, startTrack]
	);
	const next = useCallback(() => {
		const { program, index, repeat } = now.current;
		if (!program) return;
		const to = nextIndex(index, program.tracks.length, repeat === 'one' ? 'off' : repeat);
		if (to !== null) goTo(to);
	}, [goTo]);
	const previous = useCallback(() => {
		const { program, index, repeat } = now.current;
		if (!program) return;
		// A few seconds in, Previous goes back to this one's start, as on any player.
		if ((audio.current?.currentTime ?? 0) > 5) return seek(0);
		const to = previousIndex(index, program.tracks.length, repeat === 'one' ? 'off' : repeat);
		if (to === null) seek(0);
		else goTo(to);
	}, [goTo, seek]);

	const setSpeed = useCallback(
		(speed: Speed) => {
			saveSpeed(browserStore(), speed);
			setState((s) => ({ ...s, speed }));
			const el = audio.current;
			if (el && now.current.program) {
				applyRate(el, now.current.program.kind, speed);
				updatePosition(el);
			}
		},
		[applyRate]
	);
	const setSleep = useCallback((choice: SleepChoice) => setState((s) => ({ ...s, sleep: startSleep(choice, Date.now()) })), []);
	const setRepeat = useCallback((repeat: Repeat) => setState((s) => ({ ...s, repeat })), []);

	const close = useCallback(() => {
		const el = audio.current;
		save();
		if (el) {
			el.pause();
			el.removeAttribute('src');
			el.load();
		}
		pendingSeek.current = null;
		timeStore.set(0);
		setState((s) => ({ ...s, program: null, index: 0, playing: false, duration: 0, sleep: { kind: 'off' }, problem: null }));
	}, [save]);

	// The media element's own events.
	useEffect(() => {
		const el = audio.current;
		if (!el) return;
		const onMeta = () => {
			if (now.current.program) applyRate(el, now.current.program.kind, now.current.speed);
			if (pendingSeek.current !== null) {
				el.currentTime = Math.min(pendingSeek.current, Math.max(0, el.duration - 0.25));
				pendingSeek.current = null;
			}
			if (Number.isFinite(el.duration) && el.duration > 0) setState((s) => ({ ...s, duration: el.duration }));
			timeStore.set(el.currentTime);
			updatePosition(el);
		};
		const onTime = () => {
			timeStore.set(el.currentTime);
			if (!el.paused && Date.now() - lastSave.current > SAVE_EVERY_MS) save();
			// The sleep timer is checked as it plays (a locked phone still sends these).
			if (runOut(now.current.sleep, Date.now())) {
				el.pause();
				setState((s) => ({ ...s, sleep: { kind: 'off' } }));
			}
		};
		const onPlay = () => {
			if (now.current.program) applyRate(el, now.current.program.kind, now.current.speed);
			setState((s) => ({ ...s, playing: true, problem: null }));
			updatePosition(el);
		};
		const onPause = () => {
			setState((s) => ({ ...s, playing: false }));
			save();
			updatePosition(el);
		};
		const onEnded = () => {
			const { program, index, repeat, sleep } = now.current;
			if (!program) return;
			const completed = program.kind === 'audiobook' ? addCompletedChapter(browserStore(), program.id, index) : undefined;
			const to = nextIndex(index, program.tracks.length, repeat);
			if (sleep.kind === 'end') {
				// Sleep at the end of this chapter: record it completed, queue the next chapter at 0:00, and persist that.
				setState((s) => ({ ...s, sleep: { kind: 'off' } }));
				if (to !== null && to !== index) {
					startTrack(program, to, 0, false);
					save({ index: to, time: 0, done: false, completed });
				} else {
					save({ done: true, completed });
				}
				return;
			}
			if (to === null) {
				save({ done: true, completed });
				setState((s) => ({ ...s, playing: false }));
				return;
			}
			if (to === index) {
				el.currentTime = 0;
				el.play().catch(() => setState((s) => ({ ...s, playing: false })));
			} else {
				startTrack(program, to, 0, true);
				save({ index: to, time: 0, done: false, completed });
			}
		};
		const onError = () => {
			if (!el.getAttribute('src')) return;
			setState((s) => ({ ...s, playing: false, problem: 'This recording could not be loaded.' }));
		};
		const onSeeked = () => {
			timeStore.set(el.currentTime);
			save({ time: el.currentTime });
			updatePosition(el);
		};
		const onLeave = () => save();
		const onVisibility = () => {
			if (document.visibilityState === 'hidden') save();
		};
		el.addEventListener('loadedmetadata', onMeta);
		el.addEventListener('timeupdate', onTime);
		el.addEventListener('play', onPlay);
		el.addEventListener('pause', onPause);
		el.addEventListener('ended', onEnded);
		el.addEventListener('error', onError);
		el.addEventListener('seeked', onSeeked);
		window.addEventListener('pagehide', onLeave);
		document.addEventListener('visibilitychange', onVisibility);
		return () => {
			el.removeEventListener('loadedmetadata', onMeta);
			el.removeEventListener('timeupdate', onTime);
			el.removeEventListener('play', onPlay);
			el.removeEventListener('pause', onPause);
			el.removeEventListener('ended', onEnded);
			el.removeEventListener('error', onError);
			el.removeEventListener('seeked', onSeeked);
			window.removeEventListener('pagehide', onLeave);
			document.removeEventListener('visibilitychange', onVisibility);
		};
	}, [applyRate, save, startTrack]);

	// A timer of minutes also runs out while paused, and the countdown is shown.
	useEffect(() => {
		if (state.sleep.kind !== 'minutes') return;
		const id = window.setInterval(() => {
			if (runOut(now.current.sleep, Date.now())) {
				audio.current?.pause();
				setState((s) => ({ ...s, sleep: { kind: 'off' } }));
			}
		}, 1000);
		return () => window.clearInterval(id);
	}, [state.sleep]);

	const track = state.program?.tracks[state.index] ?? null;

	// The lock screen: what is playing, with its picture.
	useEffect(() => {
		if (!('mediaSession' in navigator)) return;
		const { program } = state;
		if (!program || !track) {
			navigator.mediaSession.metadata = null;
			navigator.mediaSession.playbackState = 'none';
			return;
		}
		const cover = track.cover ?? program.cover;
		const chaptered = program.kind === 'audiobook';
		navigator.mediaSession.metadata = new MediaMetadata({
			title: chaptered || program.kind === 'music' ? track.title : program.title,
			artist: program.kind === 'music' ? program.subtitle : chaptered ? program.title : program.subtitle,
			album: chaptered ? program.subtitle : 'Storybook',
			artwork: [{ src: absoluteMediaUrl(cover), type: imageType(cover) }]
		});
	}, [state.program, track]);

	useEffect(() => {
		if ('mediaSession' in navigator) navigator.mediaSession.playbackState = state.program ? (state.playing ? 'playing' : 'paused') : 'none';
	}, [state.program, state.playing]);

	// The lock screen's and headphones' buttons.
	const actions = useRef({ play, pause, next, previous, skip, seek });
	actions.current = { play, pause, next, previous, skip, seek };
	useEffect(() => {
		if (!('mediaSession' in navigator)) return;
		const set = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
			try {
				navigator.mediaSession.setActionHandler(action, handler);
			} catch {
				/* this browser has no such button */
			}
		};
		set('play', () => actions.current.play());
		set('pause', () => actions.current.pause());
		set('previoustrack', () => actions.current.previous());
		set('nexttrack', () => actions.current.next());
		set('seekbackward', (d) => actions.current.skip(-(d.seekOffset ?? SKIP)));
		set('seekforward', (d) => actions.current.skip(d.seekOffset ?? SKIP));
		set('seekto', (d) => {
			if (d.seekTime !== undefined) actions.current.seek(d.seekTime);
		});
		set('stop', () => actions.current.pause());
		return () => {
			for (const a of ['play', 'pause', 'previoustrack', 'nexttrack', 'seekbackward', 'seekforward', 'seekto', 'stop'] as const) set(a, null);
		};
	}, []);

	const isCurrent = useCallback((kind: Program['kind'], id: string) => now.current.program?.kind === kind && now.current.program.id === id, []);
	const element = useCallback(() => audio.current, []);

	const value = useMemo<Player>(
		() => ({ ...state, track, load, play, pause, toggle, seek, skip, goTo, next, previous, setSpeed, setSleep, setRepeat, close, isCurrent, element }),
		[state, track, load, play, pause, toggle, seek, skip, goTo, next, previous, setSpeed, setSleep, setRepeat, close, isCurrent, element]
	);

	return (
		<PlayerContext.Provider value={value}>
			{children}
			{/* The one media element; its controls are the app's own. */}
			<audio ref={audio} playsInline preload="metadata" data-player="" />
		</PlayerContext.Provider>
	);
}

export function usePlayer(): Player {
	const player = useContext(PlayerContext);
	if (!player) throw new Error('usePlayer is used outside AudioPlayerProvider');
	return player;
}

/** The playing position, a few times a second (from the element's timeupdate). */
const timeStore = (() => {
	let t = 0;
	const listeners = new Set<() => void>();
	return {
		get: () => t,
		set(next: number) {
			if (next === t) return;
			t = next;
			for (const l of listeners) l();
		},
		subscribe(l: () => void) {
			listeners.add(l);
			return () => listeners.delete(l);
		}
	};
})();

export function useCurrentTime(): number {
	return useSyncExternalStore(timeStore.subscribe, timeStore.get, () => 0);
}

/**
 * The position every frame while playing, for the lit word (timeupdate comes only four times a second). Paused, it
 * is the position as last played or sought.
 */
export function useFrameTime(active: boolean): number {
	const player = usePlayer();
	const slow = useCurrentTime();
	const [t, setT] = useState(0);
	useEffect(() => {
		if (!active || !player.playing) return;
		let frame = 0;
		const tick = () => {
			const el = player.element();
			if (el) setT(el.currentTime);
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, [active, player.playing, player]);
	return active && player.playing ? t : slow;
}

function updatePosition(el: HTMLAudioElement) {
	if (!('mediaSession' in navigator) || !navigator.mediaSession.setPositionState) return;
	const duration = el.duration;
	if (!Number.isFinite(duration) || duration <= 0) return;
	try {
		navigator.mediaSession.setPositionState({ duration, playbackRate: el.playbackRate || 1, position: Math.min(el.currentTime, duration) });
	} catch {
		/* a position the browser will not take */
	}
}

function imageType(path: string): string {
	const ext = path.split('.').pop()?.toLowerCase();
	return ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
}

export { SKIP };
