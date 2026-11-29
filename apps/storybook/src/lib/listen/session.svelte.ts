/**
 * Listen & Rest's player: what is playing (an audiobook's chapters, or music), where it was left, the slow
 * pictures shown with it, the sleep timer, and the controls that fade on the TV while it plays. The page owns
 * the history entry (tv-kit overlay) that opens and closes it; this owns everything that happens inside.
 */
import { tick } from 'svelte';
import { focusArea, focusItem, overlayOpen, settled } from '@family/tv-kit';
import { prefs } from '#lib/prefs.svelte.js';
import type { GallerySlide, ListenBook } from '#lib/server/listen.js';
import { nextSleepMinutes } from '#lib/time.js';
import { loadPositions, storePosition, type SavedPos } from './positions.js';

export type ArtMode = 'classical' | 'storybook' | 'candle';
const ART_ORDER: ArtMode[] = ['classical', 'storybook', 'candle'];

interface Galleries {
	classical: GallerySlide[];
	storybook: GallerySlide[];
}

export class ListenSession {
	audio = $state<HTMLAudioElement>();
	list = $state<ListenBook[]>([]);
	idx = $state(-1);
	chapterIdx = $state(0);
	playing = $state(false);
	artMode = $state<ArtMode>('classical');
	slideIdx = $state(0);
	sleepEndsAt = $state<number | null>(null);
	now = $state(Date.now());
	hudVisible = $state(true);
	positions = $state<Record<string, SavedPos>>({});
	problem = $state('');

	readonly book: ListenBook | null = $derived(this.idx >= 0 ? (this.list[this.idx] ?? null) : null);
	readonly chapter = $derived(this.book ? (this.book.chapters[this.chapterIdx] ?? this.book.chapters[0]) : null);
	readonly multi = $derived((this.book?.chapters.length ?? 0) > 1);
	readonly sleepLeft = $derived(this.sleepEndsAt ? Math.max(0, Math.ceil((this.sleepEndsAt - this.now) / 1000)) : 0);
	readonly artLabel = $derived(this.artMode === 'classical' ? 'Classical art' : this.artMode === 'storybook' ? 'Storybook art' : 'Candlelight');

	readonly slides: GallerySlide[] = $derived.by(() => {
		const g = this.#galleries();
		const book = this.book;
		const ch = this.chapter;
		if (this.artMode === 'candle') return [];
		if (this.artMode === 'storybook') {
			// The chapter's own illustration first, then the rest of the book's plates.
			if (ch?.cover && this.multi) {
				const rest = (book?.artSlides ?? []).filter((s) => s.src !== ch.cover).map((s) => ({ src: s.src, title: s.caption, artist: book?.title ?? '' }));
				return [{ src: ch.cover, title: ch.title, artist: book?.title ?? '' }, ...rest];
			}
			if (book?.artSlides?.length) return book.artSlides.map((s) => ({ src: s.src, title: s.caption, artist: book.title }));
			return g.storybook;
		}
		return g.classical.length ? g.classical : g.storybook;
	});
	readonly slide = $derived(this.slides.length ? this.slides[this.slideIdx % this.slides.length] : null);

	#galleries: () => Galleries;
	#tv: () => boolean;
	#hudTimer: ReturnType<typeof setTimeout> | null = null;
	#lastSaved = 0;

	constructor(galleries: () => Galleries, tv: () => boolean) {
		this.#galleries = galleries;
		this.#tv = tv;
	}

	/** Starts the slideshow and sleep-timer clocks; returns their cleanup. */
	mount() {
		this.positions = loadPositions(prefs.child);
		const slides = setInterval(() => {
			if (this.book && this.slides.length > 1) this.slideIdx = (this.slideIdx + 1) % this.slides.length;
		}, 24_000);
		// The sleep timer counts down on screen, and the last ten seconds fade out gently.
		const sleep = setInterval(() => {
			if (!this.sleepEndsAt) return;
			this.now = Date.now();
			const left = (this.sleepEndsAt - this.now) / 1000;
			if (this.audio && left < 10) this.audio.volume = Math.max(0, Math.min(1, left / 10));
			if (left <= 0) {
				this.audio?.pause();
				this.cancelSleep();
			}
		}, 1_000);
		return () => {
			clearInterval(slides);
			clearInterval(sleep);
			if (this.#hudTimer) clearTimeout(this.#hudTimer);
			this.saveHere();
		};
	}

	resume(item: ListenBook) {
		return this.positions[item.id];
	}

	savePosition(id: string, chapterIdx: number, time: number) {
		const pos: SavedPos = { chapterIdx, time: Math.max(0, Math.floor(time)) };
		this.positions = { ...this.positions, [id]: pos };
		storePosition(prefs.child, id, pos);
	}

	/** Keeps the place in what is playing now (if it has really started). */
	saveHere() {
		if (this.book && this.audio && this.audio.currentTime > 2) this.savePosition(this.book.id, this.chapterIdx, this.audio.currentTime);
	}

	/**
	 * Shows the controls; on the TV they fade after a while of playing. Faded controls are inert, and focus
	 * rests on the player itself (OK plays or pauses), so nothing unseen can be pressed.
	 */
	async bumpHud(focusPlay = false) {
		this.hudVisible = true;
		if (this.#hudTimer) clearTimeout(this.#hudTimer);
		const tv = this.#tv();
		if (tv && this.book) {
			this.#hudTimer = setTimeout(() => {
				if (!this.playing || overlayOpen('chapters')) return;
				const inside = document.activeElement?.closest('[data-hud]');
				this.hudVisible = false;
				if (inside) tick().then(() => focusArea('player'));
			}, 7500);
		}
		if (focusPlay && tv) {
			await customElements.whenDefined('media-play-button'); // media-chrome loads after the page opens
			await tick();
			await settled();
			focusItem('player', 'play');
		}
	}

	/** Opens a book or piece of music where it was left (or at a given chapter). */
	start(list: ListenBook[], idx: number, chapter?: number) {
		this.list = list;
		this.idx = idx;
		const book = list[idx];
		this.artMode = book.kind === 'audiobook' && book.artSlides?.length ? 'storybook' : 'classical';
		const saved = this.positions[book.id];
		let startCh = saved ? Math.min(saved.chapterIdx, book.chapters.length - 1) : 0;
		let startTime = saved ? saved.time : 0;
		if (chapter !== undefined) {
			startTime = chapter === startCh ? startTime : 0;
			startCh = Math.min(chapter, book.chapters.length - 1);
		}
		this.load(startCh, startTime);
	}

	load(chapterIdx: number, startTime = 0) {
		const book = this.book;
		if (!book) return;
		const clamped = Math.max(0, Math.min(book.chapters.length - 1, chapterIdx));
		this.chapterIdx = clamped;
		this.slideIdx = 0;
		this.problem = '';
		const ch = book.chapters[clamped];
		this.bumpHud(true);
		tick().then(() => {
			this.#mediaSession();
			const audio = this.audio;
			if (!audio) return;
			audio.src = ch.src;
			const applyStart = () => {
				if (startTime > 3 && (!audio.duration || startTime < audio.duration - 6)) audio.currentTime = startTime;
				this.play();
			};
			if (startTime > 3) {
				audio.addEventListener('loadedmetadata', applyStart, { once: true });
				audio.load();
			} else this.play();
		});
	}

	play() {
		this.audio?.play().catch((e: Error) => {
			// NotAllowedError: the browser wants a press first, and Play has focus.
			if (e.name !== 'NotAllowedError' && e.name !== 'AbortError') this.problem = 'This recording could not be played.';
		});
	}

	togglePlay = () => {
		this.bumpHud();
		if (!this.audio) return;
		if (this.audio.paused) this.play();
		else this.audio.pause();
	};

	seekBy = (delta: number) => {
		this.bumpHud();
		if (!this.audio) return;
		const dur = this.audio.duration || this.chapter?.duration || 0;
		this.audio.currentTime = Math.max(0, Math.min(dur, this.audio.currentTime + delta));
	};

	restart = () => {
		this.bumpHud();
		if (!this.audio || !this.book) return;
		this.audio.currentTime = 0;
		this.savePosition(this.book.id, this.chapterIdx, 0);
		this.play();
	};

	/**
	 * The next or previous chapter. A book keeps to itself: Previous on its first chapter starts that chapter
	 * again, and Next on its last does nothing. Music has no chapters, so it moves to the next or previous piece.
	 */
	step = (delta: number) => {
		const book = this.book;
		if (!book) return;
		if (book.kind === 'music') {
			this.start(this.list, (this.idx + delta + this.list.length) % this.list.length);
			return;
		}
		const next = this.chapterIdx + delta;
		if (next < 0) this.restart();
		else if (next < book.chapters.length) {
			this.savePosition(book.id, next, 0);
			this.load(next, 0);
		} else this.bumpHud();
	};

	chooseChapter(idx: number) {
		if (!this.book) return;
		this.savePosition(this.book.id, idx, 0);
		this.load(idx, 0);
	}

	cycleArt = () => {
		this.bumpHud();
		this.artMode = ART_ORDER[(ART_ORDER.indexOf(this.artMode) + 1) % ART_ORDER.length];
		this.slideIdx = 0;
	};

	cancelSleep() {
		this.sleepEndsAt = null;
		if (this.audio) this.audio.volume = 1;
	}

	/** Off → 15 → 30 → 45 minutes → off. */
	cycleSleep = () => {
		this.bumpHud();
		const nextMin = nextSleepMinutes(this.sleepEndsAt ? this.sleepLeft : 0);
		this.cancelSleep();
		if (nextMin) {
			this.now = Date.now();
			this.sleepEndsAt = this.now + nextMin * 60_000;
		}
	};

	/** Stops and closes the player, keeping the place. */
	close() {
		this.saveHere();
		this.audio?.pause();
		this.cancelSleep();
		this.idx = -1;
		this.playing = false;
		this.hudVisible = true;
		if (this.#hudTimer) clearTimeout(this.#hudTimer);
	}

	/** The <audio>'s own events (spread them onto it). */
	readonly events = {
		onplay: () => {
			this.playing = true;
			this.problem = '';
			this.bumpHud();
		},
		onpause: () => {
			this.playing = false;
			if (this.book && this.audio) this.savePosition(this.book.id, this.chapterIdx, this.audio.currentTime);
			// Paused from the player itself (OK while the controls were faded): show them, Play focused.
			this.bumpHud(document.activeElement?.localName === 'media-controller');
		},
		onerror: () => {
			this.playing = false;
			this.problem = 'This recording could not be loaded. Please check the connection and try again.';
			this.bumpHud(true);
		},
		ontimeupdate: () => {
			if (!this.book || !this.audio) return;
			const t = this.audio.currentTime;
			if (Math.abs(t - this.#lastSaved) >= 5) {
				this.#lastSaved = t;
				this.savePosition(this.book.id, this.chapterIdx, t);
			}
		},
		onended: () => {
			const book = this.book;
			if (!book) return;
			if (this.multi && this.chapterIdx + 1 < book.chapters.length) {
				this.savePosition(book.id, this.chapterIdx + 1, 0);
				this.load(this.chapterIdx + 1, 0);
			} else {
				this.savePosition(book.id, 0, 0);
				if (book.kind === 'music') this.step(1);
			}
		}
	};

	#mediaSession() {
		const book = this.book;
		const ch = this.chapter;
		if (!('mediaSession' in navigator) || !book || !ch) return;
		const art = ch.cover ?? book.cover;
		navigator.mediaSession.metadata = new MediaMetadata({
			title: this.multi ? ch.title : book.title,
			artist: this.multi ? book.title : book.subtitle,
			artwork: art ? [{ src: art }] : []
		});
		navigator.mediaSession.setActionHandler('play', () => this.play());
		navigator.mediaSession.setActionHandler('pause', () => this.audio?.pause());
		navigator.mediaSession.setActionHandler('seekbackward', () => this.seekBy(-15));
		navigator.mediaSession.setActionHandler('seekforward', () => this.seekBy(15));
		navigator.mediaSession.setActionHandler('previoustrack', () => this.step(-1));
		navigator.mediaSession.setActionHandler('nexttrack', () => this.step(1));
	}
}
