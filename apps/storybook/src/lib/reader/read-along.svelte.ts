/**
 * The read-along engine: the recording (and, optionally, a narrator chosen from several), the book's
 * background music, and the word being read. It never turns pages itself: it asks its host to (go), and the
 * host tells it when the reader turned by hand (followTurn). Narration and music never play together.
 */
import { tick } from 'svelte';
import type { Book, Reading } from '#lib/server/books.js';
import { pageAt, wordAt, type Timing } from './timing.js';

export interface ReadAlongHost {
	/** The slide shown (pages.length is "The End"). */
	at(): number;
	/** Turn to a slide. */
	go(i: number): void;
	/** Keep the word being read in view, if the page's words scroll. */
	keepInView(page: number, word: number): void;
	/** Brief words on the TV ("Reading to you", "Paused"). */
	say(s: string): void;
}

export class ReadAlong {
	audio = $state<HTMLAudioElement>();
	music = $state<HTMLAudioElement>();
	voiceId = $state('');
	playing = $state(false);
	musicOn = $state(false);
	/** The word being read. */
	spoken = $state({ page: -1, word: -1 });
	/** Shown when the recording or the music can't be played. */
	problem = $state('');

	readonly readings: Reading[] = $derived.by(() => {
		const b = this.book();
		return b.readings?.length ? b.readings : [{ id: 'default', label: b.author, audio: b.audio, duration: b.duration }];
	});
	readonly active: Reading = $derived(this.readings.find((r) => r.id === this.voiceId) ?? this.readings[0]);
	readonly timings: Timing[] = $derived(this.book().pages.map((p, i) => this.active.pages?.[i] ?? p));

	#raf = 0;
	#book: () => Book;
	#host: ReadAlongHost;

	constructor(book: () => Book, host: ReadAlongHost) {
		this.#book = book;
		this.#host = host;
	}

	private book() {
		return this.#book();
	}

	/** The remembered narrator, if this book still has it. */
	restoreVoice(saved: string | null) {
		this.voiceId = saved && this.readings.some((r) => r.id === saved) ? saved : this.readings[0].id;
	}

	pageAt(t: number) {
		return pageAt(this.timings, t);
	}

	async play() {
		const audio = this.audio;
		if (!audio) return;
		this.stopMusic();
		const at = this.#host.at();
		const n = this.timings.length;
		if (at >= n) {
			this.#host.go(0);
			audio.currentTime = this.timings[0].start;
		} else {
			const start = this.timings[at].start;
			if (this.pageAt(audio.currentTime) !== at || audio.currentTime < start || audio.ended) audio.currentTime = start;
		}
		try {
			await audio.play();
		} catch (e) {
			// NotAllowedError: the browser wants a tap first, and the button is there. AbortError: paused again at once.
			const name = (e as Error).name;
			if (name !== 'NotAllowedError' && name !== 'AbortError') this.problem = 'The reading could not be played.';
		}
	}

	pause() {
		this.audio?.pause();
	}

	toggle = () => (this.playing ? this.pause() : this.play());

	/** Turned by hand while reading aloud: the reading follows to the new page (or stops at The End). */
	followTurn(at: number) {
		const audio = this.audio;
		if (!this.playing || !audio || at === this.pageAt(audio.currentTime)) return;
		if (at >= this.timings.length) audio.pause();
		else audio.currentTime = this.timings[at].start;
	}

	async chooseVoice(id: string) {
		if (id === this.active.id) return;
		const wasPlaying = this.playing;
		this.audio?.pause();
		this.voiceId = id;
		this.problem = '';
		await tick();
		if (this.audio) {
			this.audio.load();
			if (wasPlaying) await this.play();
		}
	}

	stopMusic() {
		if (!this.music) return;
		this.music.pause();
		this.musicOn = false;
	}

	async toggleMusic() {
		const track = this.book().music;
		if (!this.music || !track) return;
		if (this.musicOn) {
			this.stopMusic();
			this.#host.say('Music off');
			return;
		}
		this.audio?.pause();
		this.music.volume = 0.26;
		try {
			await this.music.play();
			this.musicOn = true;
			this.problem = '';
			this.#host.say(`Music: ${track.label}`);
		} catch (e) {
			this.musicOn = false;
			if ((e as Error).name !== 'NotAllowedError') this.problem = 'The music could not be played.';
		}
	}

	/** Each frame while reading: turn to the page being read and mark its word. */
	#follow = () => {
		const audio = this.audio;
		if (!audio) return;
		const t = audio.currentTime;
		const p = this.pageAt(t);
		if (p !== this.#host.at()) this.#host.go(p);
		const w = wordAt(this.timings[p].times, t);
		if (w !== this.spoken.word || p !== this.spoken.page) {
			this.#host.keepInView(p, w);
			this.spoken = { page: p, word: w };
		}
		if (this.playing) this.#raf = requestAnimationFrame(this.#follow);
	};

	/** The recording's own events (bind them on the <audio>). */
	readonly events = {
		onplay: () => {
			this.stopMusic();
			this.playing = true;
			this.problem = '';
			this.#host.say(this.readings.length > 1 ? `Reading: ${this.active.label}` : 'Reading to you');
			cancelAnimationFrame(this.#raf);
			this.#raf = requestAnimationFrame(this.#follow);
		},
		onpause: () => {
			this.playing = false;
			cancelAnimationFrame(this.#raf);
			if (!this.audio?.ended) this.#host.say('Paused');
		},
		onended: () => {
			setTimeout(() => this.#host.go(this.timings.length), 1200); // then "The End"
		},
		onerror: () => {
			this.playing = false;
			this.problem = 'This reading could not be loaded. Please check the connection and try again.';
		}
	};

	readonly musicEvents = {
		onpause: () => (this.musicOn = false),
		onerror: () => {
			this.musicOn = false;
			this.problem = 'The music could not be loaded.';
		}
	};

	/** The lock screen's and headphones' controls. */
	mediaSession(artwork: string, next: () => void, prev: () => void) {
		if (!('mediaSession' in navigator)) return;
		const b = this.book();
		navigator.mediaSession.metadata = new MediaMetadata({ title: b.title, artist: b.author, artwork: [{ src: artwork }] });
		navigator.mediaSession.setActionHandler('play', () => this.play());
		navigator.mediaSession.setActionHandler('pause', () => this.pause());
		navigator.mediaSession.setActionHandler('nexttrack', next);
		navigator.mediaSession.setActionHandler('previoustrack', prev);
	}

	destroy() {
		cancelAnimationFrame(this.#raf);
		this.audio?.pause();
		this.music?.pause();
	}
}
