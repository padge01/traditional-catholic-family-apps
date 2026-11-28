<script lang="ts">
	import { url } from '@family/web-shell/paths';
	import { onDestroy, onMount, tick, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { BookOpen, ChevronLeft, ChevronRight, Crown, Pause, Play, RotateCcw, RotateCw, SkipBack, SkipForward } from '@lucide/svelte';
	import { closeOverlay, focusItem, setKeyHints, settled, tvArea, tvItem } from '@family/tv-kit';
	import { Badge, Button, Page, SegmentedControl, Select, Slider, ToggleButton, cn } from '@family/ui';
	import AfterRosary from '#lib/AfterRosary.svelte';
	import Keys from '#lib/Keys.svelte';
	import Pages from '#lib/Pages.svelte';
	import Icons from '#lib/Icons.svelte';
	import RosaryStart from '#lib/RosaryStart.svelte';
	import { dialogOpen } from '#lib/dialogs.js';
	import { music, pauseMusic, selectTrack } from '#lib/audio.svelte.js';
	import { prefs, setLatin } from '#lib/prefs.svelte.js';
	import { loadVoiceCues } from '#lib/rosaryCueFiles.js';
	import { afterRosary, monthName, orderOfRosary } from '#lib/core/afterRosary.js';
	import type { RosarySetId } from '#lib/core/ordo.js';
	import { isEastertide } from '#lib/core/prayers.js';
	import { clock, flattenCues, follow, seekTarget, stepStart, type VoiceCues } from '#lib/core/rosaryCues.js';
	import { buildScript, chapterStart, chapters, planSteps, stepFrom, type Chapter, type Lang } from '#lib/core/rosaryScript.js';
	import { pickVoice, voicesFrom, type RosaryAudioManifest } from '#lib/core/rosaryVoices.js';

	const SET_IDS: RosarySetId[] = ['joyful', 'sorrowful', 'glorious'];
	const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
	const ORDINALS = ['First', 'Second', 'Third', 'Fourth', 'Fifth'];

	let { data } = $props();
	const tv = $derived(page.url.searchParams.has('tv'));
	let chosenSet = $state<RosarySetId | null>(null);
	const setId = $derived<RosarySetId>(chosenSet ?? data.setId);
	const set = $derived(data.sets[setId]);
	const script = $derived(buildScript(set));
	const chaps = $derived(chapters(script));
	const lang = $derived<Lang>(prefs.latin ? 'la' : 'en');
	const latin = $derived(prefs.latin ? 'la' : undefined);
	const isToday = $derived(setId === data.day.rosarySet);
	const todayWhy = $derived(data.day.rosaryReason.split(' · ')[0]);
	const recommendedTrack = $derived(data.tracks.find((t) => t.id === set.recommendedTrack) ?? data.tracks[0]);

	// The prayer room is a history entry (page.state.rosaryMode), so every kind of Back leaves it; so are
	// the prayers after the Hail Holy Queen, which take the room's place when all five decades are said.
	const mode = $derived(page.state.rosaryMode ?? 'choose');
	const inRoom = $derived(mode === 'one' || mode === 'full');

	// The chapel card's order for the day: a litany in its months, the Regina Caeli in Eastertide.
	const month = $derived(Number(data.day.date.slice(5, 7)));
	const eastertide = $derived(isEastertide(data.day.seasonCode));
	const after = $derived(afterRosary(month, eastertide));
	/** The decade prayed in "One Decade". */
	let decade = $state(0);
	const plan = $derived(planSteps(script, mode === 'one' ? { kind: 'decade', mystery: decade } : { kind: 'full' }));
	/** Where the room is: a step of the script, and the line being said (-1: none lit). */
	let step = $state(0);
	let line = $state(-1);
	/** What the recording is saying that is not on the page ('' when it has no name); null otherwise. */
	let extra = $state<string | null>(null);
	const current = $derived(script[step] ?? script[0]);
	const mystery = $derived(current.stage === 'mystery' ? set.mysteries[current.mystery] : null);
	const chapter = $derived(chaps.find((c) => c.stage === current.stage && c.mystery === current.mystery) ?? chaps[0]);
	const canPrev = $derived(stepFrom(plan, step, -1) !== null);
	const atEnd = $derived(stepFrom(plan, step, 1) === null);
	/** What the last bead leads to. */
	const ending = $derived(mode === 'full' ? 'After the Rosary' : 'Finish');

	// ---- Who prays aloud: the media pack's recordings, and the cues that let the room follow them.
	let fetchedManifest = $state<RosaryAudioManifest | null>(null);
	const voices = $derived(voicesFrom(fetchedManifest ?? data.manifest));
	let savedVoice = $state<string | null>(null);
	const voice = $derived(pickVoice(voices, savedVoice));
	const audioSrc = $derived(voice.files[setId] ? url(`/media/${voice.files[setId]}`) : '');
	let loaded = $state<{ id: string; cues: VoiceCues | null } | null>(null);
	const setCues = $derived(loaded?.id === voice.id ? loaded.cues?.[setId] : undefined);
	const cues = $derived(flattenCues(script, setCues));

	$effect(() => {
		const id = voice.id;
		if (untrack(() => loaded?.id) === id) return;
		loadVoiceCues(id).then((c) => {
			if (voice.id === id) loaded = { id, cues: c };
		});
	});

	let audio = $state<HTMLAudioElement>();
	let playing = $state(false);
	/** The chosen voice has a recording of this set, and it loaded. */
	let failedSrc = $state('');
	const available = $derived(Boolean(audioSrc) && failedSrc !== audioSrc);
	/** The recording leads: the page follows it, and a tap on a bead moves it. */
	let following = $state(false);
	let time = $state(0);
	let duration = $state(0);
	const length = $derived(duration || setCues?.duration || 0);

	/** Where each recording was left, by voice and set (seconds). */
	let positions = $state<Record<string, number>>({});
	const positionKey = (voiceId: string, id: RosarySetId) => `oremus:rosary:${voiceId}:${id}`;
	const resumeAt = $derived(positions[positionKey(voice.id, setId)] ?? 0);

	/** Only all five decades keep a place to carry on from; one decade is prayed on its own. */
	let keepsPlace = false;

	function savePosition() {
		if (!audio || !following || !keepsPlace) return;
		const key = positionKey(voice.id, setId);
		const t = audio.currentTime;
		const done = audio.duration > 0 && t > audio.duration - 5;
		const keep = !done && t >= 5;
		positions = { ...positions, [key]: keep ? t : 0 };
		try {
			if (keep) localStorage.setItem(key, String(Math.round(t)));
			else localStorage.removeItem(key);
		} catch {}
	}

	function clearPosition() {
		const key = positionKey(voice.id, setId);
		positions = { ...positions, [key]: 0 };
		try {
			localStorage.removeItem(key);
		} catch {}
	}

	onMount(() => {
		try {
			savedVoice = localStorage.getItem('oremus:rosary:voice');
			quiet = localStorage.getItem('oremus:rosary:quiet') === '1';
		} catch {}
		if (!data.manifest) {
			fetch(url('/media/audio/rosary.json'))
				.then((r) => (r.ok ? (r.json() as Promise<RosaryAudioManifest>) : null))
				.then((m) => (fetchedManifest = m))
				.catch(() => {});
		}
		if (audio?.error) failedSrc = audioSrc;
		if ('mediaSession' in navigator) {
			navigator.mediaSession.setActionHandler('play', () => void play());
			navigator.mediaSession.setActionHandler('pause', () => audio?.pause());
			navigator.mediaSession.setActionHandler('seekbackward', () => seekBy(-15));
			navigator.mediaSession.setActionHandler('seekforward', () => seekBy(15));
			navigator.mediaSession.setActionHandler('nexttrack', () => next());
			navigator.mediaSession.setActionHandler('previoustrack', () => prev());
		}
	});

	// The places saved for the pack's voices.
	$effect(() => {
		const saved: Record<string, number> = {};
		try {
			for (const v of voices) {
				for (const id of SET_IDS) {
					const n = Number(localStorage.getItem(positionKey(v.id, id)));
					if (n > 5) saved[positionKey(v.id, id)] = n;
				}
			}
		} catch {}
		untrack(() => (positions = { ...saved, ...positions }));
	});

	onDestroy(() => {
		if (typeof window === 'undefined') return;
		cancelAnimationFrame(raf);
		savePosition();
		audio?.pause();
	});

	$effect(() => {
		if (music.playing && playing) audio?.pause();
	});

	// Leaving the room (any kind of Back) pauses the recording and keeps its place.
	$effect(() => {
		if (inRoom) return;
		untrack(() => {
			savePosition();
			audio?.pause();
			following = false;
		});
	});

	$effect(() => {
		// Every TV screen in Rosary (the start, the beads, and the prayers after) shows its hints
		// inline rather than in tv-kit's fixed bottom bar, so nothing ever covers the transport rail.
		if (tv) return setKeyHints([]);
	});

	/** The remote's focus is in the transport bar. */
	let inControls = $state(false);
	/** On the TV's start screen "no voice" is one of the voices: each recording in turn, then none. */
	let quiet = $state(false);
	// On the TV a prayer longer than its card (the Creed) is read a page at a time, as the litany is:
	// ◀ ▶ or OK turn the page, then go on to the next bead. A recording turns the pages itself.
	let textPage = $state(0);
	let textPages = $state(1);
	let pager = $state<Pages>();
	const morePages = $derived(textPage < textPages - 1);
	const roomHints = $derived<[string, string][]>(
		inControls
			? [['OK', 'Choose'], ['▲', 'Prayer']]
			: [
					['OK', following ? (playing ? 'Pause' : 'Play') : morePages ? 'Next page' : atEnd ? ending : 'Next bead'],
					['◀ ▶', textPages > 1 && !following ? 'Page, then bead' : 'Bead'],
					['▼', 'Controls']
				]
	);
	/** Whether to show the audio player in the transport bar (hidden on TV when Voice is None). */
	const showPlayer = $derived(available && !(tv && quiet));

	// ---- Following the recording
	let raf = 0;

	/** Moves the page to where the recording is. */
	function sync() {
		if (!audio || !following) return;
		const t = audio.currentTime;
		if (Math.abs(t - time) >= 0.25) time = t;
		if (!cues.length) return;
		const at = follow(cues, plan, t + 0.05);
		if (at.seek !== undefined) {
			// The recording has run past what is being prayed (one decade): on to the closing prayers, or stop.
			if (at.seek === null) {
				audio.pause();
				endOfRecording();
			} else audio.currentTime = at.seek;
			return;
		}
		if (!at.cue) return;
		if (at.cue.step !== step) step = at.cue.step;
		if (at.cue.line !== line) line = at.cue.line;
		const said = at.cue.line < 0 ? (at.cue.extra ?? '') : null;
		if (said !== extra) extra = said;
	}

	function loop() {
		sync();
		if (playing) raf = requestAnimationFrame(loop);
	}

	/** Seeks once the recording's length is known (setting currentTime earlier is unreliable). */
	function whenReady(fn: () => void) {
		if (!audio) return;
		if (audio.readyState >= 1) fn();
		else audio.addEventListener('loadedmetadata', fn, { once: true });
	}

	async function play(at?: number | null) {
		if (!audio || !available) return;
		pauseMusic();
		if (at === undefined && (!following || audio.ended)) at = seekTarget(cues, step);
		following = true;
		if (typeof at === 'number') {
			const t = at;
			time = t;
			whenReady(() => audio && (audio.currentTime = t));
		}
		try {
			await audio.play();
		} catch {
			// The browser wants a tap first: the Play button is on the page.
		}
	}

	const toggle = () => (playing ? audio?.pause() : play());

	function seekBy(delta: number) {
		if (!audio || !following) return;
		audio.currentTime = Math.max(0, Math.min(audio.duration || 0, audio.currentTime + delta));
		sync();
	}

	/** The timeline, in whole seconds (so the slider never rounds it and hands the rounding back as a seek). */
	const timelineAt = $derived(Math.min(Math.floor(time), Math.floor(length)));

	/** The timeline was dragged or clicked. */
	function scrub(t: number) {
		if (t !== timelineAt) seekTo(t);
	}

	function seekTo(t: number) {
		if (!audio || !available) return;
		following = true;
		time = t;
		whenReady(() => {
			if (!audio) return;
			audio.currentTime = t;
			sync();
		});
	}

	/** The recording is over: carry on quietly with anything it leaves unsaid (a Salve Regina it does not have). */
	function endOfRecording() {
		clearPosition();
		following = false;
		line = -1;
		extra = null;
		const unsaid = plan.find((s) => s > step && stepStart(cues, s) === null);
		if (unsaid !== undefined) step = unsaid;
		else if (mode === 'full') toAfter();
	}

	// ---- Moving through the beads
	function goTo(i: number) {
		step = i;
		extra = null;
		if (following && audio) {
			const t = stepStart(cues, i);
			if (t === null && cues.length) {
				// The recording does not say this prayer: it waits while the family says it.
				audio.pause();
				following = false;
			} else if (t !== null) {
				audio.currentTime = t;
				time = t;
			}
		}
		line = following && cues.length ? 0 : -1;
		updateMediaSession();
	}

	function next() {
		if (!inRoom) return;
		const n = stepFrom(plan, step, 1);
		if (n === null) {
			if (following) clearPosition();
			following = false;
			// All five decades end with the card's closing prayers; one decade ends where it began.
			if (mode === 'full') toAfter();
			else exitToChooser();
		} else goTo(n);
	}

	function prev() {
		const p = stepFrom(plan, step, -1);
		if (inRoom && p !== null) goTo(p);
	}

	function goToChapter(c: Chapter) {
		const first = c.steps.find((s) => plan.includes(s));
		if (first !== undefined) goTo(first);
	}

	const stepTitle = $derived(
		current.stage === 'mystery' && mystery ? `Mystery ${mystery.number}, ${mystery.title}. ${current.name}` : current.name
	);
	const announcement = $derived(inRoom && !playing ? stepTitle : '');

	function updateMediaSession() {
		if (!('mediaSession' in navigator)) return;
		navigator.mediaSession.metadata = new MediaMetadata({
			title: mystery ? `${mystery.title} · ${current.name}` : `${current.name} · ${set.name}`,
			artist: voice.label,
			artwork: [{ src: plateSrc }]
		});
	}

	// ---- Entering and leaving the room
	async function enterRoom(as: 'one' | 'full') {
		// From a dialog (which decade?) the room takes the dialog's place, so Back leaves to the start.
		await goto(page.url.href, { shallow: true, replace: Boolean(page.state.tvOverlay), state: { ...page.state, tvOverlay: 'room', rosaryMode: as } });
		await settled();
		if (tv) focusItem('room', 'surface');
	}

	/** After the Hail Holy Queen: the litany of the month and the closing prayers take the room's place. */
	function toAfter() {
		savePosition();
		audio?.pause();
		return goto(page.url.href, { shallow: true, replace: true, state: { tvOverlay: 'after', rosaryMode: 'after' } });
	}

	/** All five decades. `listen`: with the recording, from the beginning or from where it was left. */
	function startFull(listen: boolean, resume = false) {
		keepsPlace = true;
		step = 0;
		line = -1;
		extra = null;
		following = false;
		if (!resume) clearPosition();
		const at = resume ? resumeAt : seekTarget(cues, 0);
		enterRoom('full');
		if (listen && available) play(at ?? 0);
		else audio?.pause();
	}

	/** One decade, then the closing prayers; with the recording when there is one. */
	function startDecade(idx: number) {
		keepsPlace = false;
		decade = idx;
		step = chapterStart(script, 'mystery', idx);
		line = -1;
		extra = null;
		following = false;
		const at = stepStart(cues, step);
		enterRoom('one');
		if (available && at !== null && !(tv && quiet)) play(at);
		else audio?.pause();
	}

	function exitToChooser() {
		savePosition();
		audio?.pause();
		closeOverlay();
	}

	function chooseSet(id: RosarySetId) {
		savePosition();
		audio?.pause();
		following = false;
		chosenSet = id;
	}

	/** Another voice carries on from the same bead. */
	async function chooseVoice(id: string) {
		if (id === voice.id || !voices.some((v) => v.id === id)) return;
		const wasPlaying = playing;
		const wasFollowing = following;
		savePosition();
		audio?.pause();
		savedVoice = id;
		try {
			localStorage.setItem('oremus:rosary:voice', id);
		} catch {}
		loaded = { id, cues: await loadVoiceCues(id) };
		await tick();
		if (!inRoom || !wasFollowing) return;
		const at = seekTarget(cues, step);
		if (wasPlaying) play(at ?? 0);
		else if (at !== null) seekTo(at);
	}

	function setQuiet(on: boolean) {
		quiet = on;
		try {
			if (on) localStorage.setItem('oremus:rosary:quiet', '1');
			else localStorage.removeItem('oremus:rosary:quiet');
		} catch {}
	}
	function cycleVoice() {
		const at = voices.findIndex((v) => v.id === voice.id);
		if (quiet) {
			setQuiet(false);
			if (voices[0].id === voice.id) {
				if (inRoom) {
					const t = seekTarget(cues, step);
					if (t !== null) seekTo(t);
				}
			} else {
				chooseVoice(voices[0].id);
			}
		} else if (at === voices.length - 1) {
			audio?.pause();
			following = false;
			setQuiet(true);
		} else {
			chooseVoice(voices[at + 1].id);
		}
	}
	const cycleSet = () => chooseSet(SET_IDS[(SET_IDS.indexOf(setId) + 1) % SET_IDS.length]);

	function toggleChant() {
		if (music.playing) return pauseMusic();
		audio?.pause();
		selectTrack(recommendedTrack.id, data.tracks);
	}

	// ---- Keys
	/** On to the next page of a long prayer, then the next bead; back the same way. */
	function turn(d: 1 | -1) {
		if (!following && d > 0 && morePages) textPage++;
		else if (!following && d < 0 && textPage > 0) textPage--;
		else if (d > 0) next();
		else prev();
	}

	/** The prayer itself, on the remote: ◀ ▶ turn pages and step through the beads; ▲ ▼ leave for the chapters and the controls. */
	function onSurfaceArrow(dir: 'up' | 'down' | 'left' | 'right') {
		if (dir === 'left') turn(-1);
		else if (dir === 'right') turn(1);
		else return true;
		return false;
	}

	function onSurfaceKey(e: KeyboardEvent) {
		if (e.key !== 'Enter' && e.key !== ' ') return;
		e.preventDefault();
		if (following) toggle();
		else turn(1);
	}

	function keydown(e: KeyboardEvent) {
		if (e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented) return;
		const k = e.key;
		if (k === 'MediaPlayPause') {
			e.preventDefault();
			if (mode === 'choose') startFull(!(tv && quiet), resumeAt > 0);
			else if (inRoom) toggle();
		} else if (k === 'MediaFastForward') {
			e.preventDefault();
			seekBy(15);
		} else if (k === 'MediaRewind') {
			e.preventDefault();
			seekBy(-15);
		} else if (inRoom && !tv && !dialogOpen()) {
			// Keyboard on a computer: ◀ ▶ (or Page Up/Down) step through the beads, Space plays, outside form controls.
			const target = e.target as Element | null;
			if (target?.closest?.('input, select, textarea, [role="slider"], [role="listbox"], [role="combobox"]')) return;
			if (k === 'ArrowRight' || k === 'PageDown') {
				e.preventDefault();
				next();
			} else if (k === 'ArrowLeft' || k === 'PageUp') {
				e.preventDefault();
				prev();
			} else if (k === ' ' && available && !target?.closest?.('button, a')) {
				e.preventDefault();
				toggle();
			}
		}
	}

	// ---- The page
	const CORONATION = { art: 'glorious-5-coronation.jpg', title: 'The Coronation of the Virgin', credit: 'Diego Velázquez · Coronation of the Virgin' };
	const plate = $derived(
		current.stage === 'closing'
			? CORONATION
			: (() => {
					const m = mystery ?? set.mysteries[0];
					return { art: m.art, title: m.title, credit: m.artCredit };
				})()
	);
	const plateSrc = $derived(url(`/media/art/${plate.art}`));
	const eyebrow = $derived(
		current.stage === 'opening'
			? 'Opening Prayers'
			: current.stage === 'closing'
				? 'Closing Prayers'
				: `The ${ORDINALS[current.mystery]} ${set.name.replace('The ', '').replace(' Mysteries', '')} Mystery`
	);
	/** Long prayers (the Creed, the Salve Regina) are set a little smaller so the page still fits a television. */
	const long = $derived(current.lines.length > 6);
	/** Lines light up as they are said, when the recording's cues are that fine. */
	const litLines = $derived(following && cues.length > 0 && !setCues?.beadsOnly);

	/**
	 * Keeps the line being said in view: within the prayer's own page where that scrolls (a television,
	 * a computer), and on a phone, where the whole room scrolls, clear of the transport bar.
	 */
	let linesEl = $state<HTMLElement>();
	let saidEl = $state<HTMLElement>();
	$effect(() => {
		void step;
		const at = line;
		const el = at >= 0 ? saidEl?.querySelector<HTMLElement>(`[data-line="${at}"]`) : null;
		if (tv) {
			// A new prayer starts on its first page; the line being said brings its page with it.
			textPage = el ? (untrack(() => pager)?.pageOf(el) ?? 0) : 0;
			return;
		}
		const box = linesEl;
		if (!box) return;
		if (box.scrollHeight <= box.clientHeight + 1) {
			if (el && untrack(() => litLines)) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
			return;
		}
		const top = el ? Math.max(0, el.offsetTop - box.offsetTop - box.clientHeight / 3) : 0;
		box.scrollTo({ top, behavior: 'smooth' });
	});

	const voiceItems = $derived(voices.map((v) => ({ value: v.id, label: v.detail ? `${v.label} · ${v.detail}` : v.label })));
	const voiceNames = $derived(voices.map((v) => ({ value: v.id, label: v.label })));
	const minutes = $derived(length ? `${Math.round(length / 60)} min` : '');

	const bead =
		'grid shrink-0 cursor-pointer place-items-center rounded-full border-[1.5px] border-rule bg-surface font-serif leading-none font-medium text-soft tabular-nums transition-[transform,background-color,border-color,color] duration-200 ease-paper hover:border-gold';
	const beadDone = 'border-gold/70 bg-gold/20 text-ink';
	const beadNow = 'scale-110 border-gold bg-gold font-bold text-on-gold shadow-[0_0_14px_rgb(210_170_88/0.5)] motion-reduce:scale-100';
	const round = 'size-11 p-0 tv:size-11';
</script>

<svelte:head><title>{set.name} · Oremus</title></svelte:head>
<svelte:window onkeydown={keydown} />

<!-- The recording. It stays out of sight: the transport bar in the room is its controls. -->
<audio
	bind:this={audio}
	data-rosary-voice={voice.id}
	src={audioSrc || undefined}
	preload="metadata"
	onplay={() => {
		pauseMusic();
		playing = true;
		following = true;
		updateMediaSession();
		cancelAnimationFrame(raf);
		raf = requestAnimationFrame(loop);
	}}
	onpause={() => {
		playing = false;
		cancelAnimationFrame(raf);
		savePosition();
	}}
	onended={() => {
		playing = false;
		endOfRecording();
	}}
	onloadedmetadata={() => (duration = audio?.duration || 0)}
	onemptied={() => {
		duration = 0;
		time = 0;
	}}
	onerror={() => (failedSrc = audioSrc)}
	ontimeupdate={sync}
	onseeked={sync}
></audio>

{#snippet voicePicker(compact: boolean)}
	{#if available && (tv || voices.length > 1)}
		{#if tv}
			<Button size="sm" class="max-w-[19rem]" onclick={cycleVoice} aria-label="Voice: {quiet ? 'None' : voice.label}. Change voice" {@attach tvItem({ id: 'voice' })}>
				<Icons name="headphones" size={15} />
				<span class="truncate">{quiet ? 'No voice' : voice.label}</span>
			</Button>
		{:else}
			<Select
				value={voice.id}
				onValueChange={chooseVoice}
				items={compact ? voiceNames : voiceItems}
				label="Voice"
				class={cn('h-9 rounded-full px-3.5 text-[14.5px] pointer-coarse:h-10', compact ? 'w-auto max-w-[13rem] min-w-0' : 'w-[19rem] max-w-full')}
			/>
		{/if}
	{/if}
{/snippet}

{#snippet options()}
	{@render voicePicker(true)}
	<ToggleButton
		pressed={music.playing}
		onPressedChange={toggleChant}
		variant="secondary"
		size="sm"
		aria-label="Sung chant: {recommendedTrack.label}"
		{@attach tvItem({ id: 'chant' })}
	>
		<Icons name="music" size={15} />
		<span>Chant</span>
	</ToggleButton>
	<ToggleButton
		pressed={prefs.latin}
		onPressedChange={(v) => setLatin(v)}
		variant="secondary"
		size="sm"
		class="px-3 font-semibold tracking-[0.02em]"
		aria-label="Latin prayers"
		{@attach tvItem({ id: 'latin' })}
	>
		{prefs.latin ? 'LA' : 'EN'}
	</ToggleButton>
{/snippet}

{#snippet chapterDots()}
	<ol
		class="m-0 flex w-full list-none items-center gap-0.5 px-1 py-0 sm:w-auto sm:gap-1.5 sm:px-0"
		aria-label="Mysteries"
		{@attach tvArea({ id: 'chapters', stop: 'row' })}
	>
		{#each chaps as c, i (i)}
			{@const now = c === chapter}
			{@const done = c.steps[c.steps.length - 1] < step}
			{@const off = !c.steps.some((s) => plan.includes(s))}
			{@const name = c.stage === 'opening' ? 'Opening prayers' : c.stage === 'closing' ? 'Closing prayers' : `Mystery ${c.mystery + 1}: ${set.mysteries[c.mystery].title}`}
			{#if i > 0}<li class={cn('h-px min-w-1 flex-1 sm:w-3.5 sm:flex-none', done || now ? 'bg-gold/70' : 'bg-rule')} aria-hidden="true"></li>{/if}
			<li class="contents">
				<button
					type="button"
					class={cn(bead, 'no-tv-tick size-8 text-[12.5px] pointer-coarse:size-9 tv:size-9 tv:text-sm', done && beadDone, now && beadNow, off && 'cursor-default opacity-35 hover:border-rule')}
					disabled={off}
					aria-current={now ? 'step' : undefined}
					aria-label={name}
					title={name}
					onclick={() => goToChapter(c)}
					{@attach tvItem({ id: `c${i}`, disabled: off })}
				>
					{#if c.stage === 'opening'}<Icons name="cross" size={15} />{:else if c.stage === 'closing'}<Crown size={15} aria-hidden="true" />{:else}{ROMAN[c.mystery]}{/if}
				</button>
			</li>
		{/each}
	</ol>
{/snippet}

{#if mode === 'after'}
	<AfterRosary prayers={after} month={monthName(month)} {lang} {tv} />
{:else if tv && !inRoom}
	<RosaryStart
		{set}
		today={isToday ? todayWhy : ''}
		order={orderOfRosary(month, eastertide)}
		voice={available && !quiet ? voice.label : ''}
		voices={available}
		{resumeAt}
		onSet={cycleSet}
		onVoice={cycleVoice}
		onBegin={(resume) => startFull(!quiet, resume)}
		onDecade={startDecade}
	/>
{:else}
<Page class={cn(inRoom && 'min-h-full pb-0 lg:h-full lg:pb-4 tv:h-full tv:pb-2')}>
	<p class="sr-only" aria-live="polite" aria-atomic="true">{announcement}</p>

	{#if !inRoom}
		<section class="flex flex-1 flex-col gap-4 md:gap-5 tv:justify-center tv:gap-3.5" {@attach tvArea({ id: 'choose', autofocus: true })}>
			<div class="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-4 tv:flex-row tv:items-end tv:justify-between">
				<div class="flex flex-col gap-1.5">
					<h1 class="m-0 text-[30px] leading-[1.08] font-semibold tracking-[-0.015em] md:text-[clamp(28px,3.4vw,42px)] tv:text-[34px]">{set.name}</h1>
					<p class="m-0 flex flex-wrap items-center gap-2 text-base text-soft italic">
						{#if isToday}<Badge variant="gold" size="md" class="not-italic">Today · {todayWhy}</Badge>{/if}
						<span>{set.days}</span>
					</p>
				</div>
				<SegmentedControl
					value={setId}
					onValueChange={chooseSet}
					label="Mysteries"
					block={!tv}
					class="md:w-auto"
					itemClass="md:flex-none"
					items={SET_IDS.map((id) => ({ value: id, label: data.sets[id].name.replace('The ', '').replace(' Mysteries', '') }))}
					itemAttach={(id) => tvItem({ id })}
					{@attach tvArea({ id: 'sets', stop: 'row' })}
				/>
			</div>

			<div
				class="flex flex-col gap-3 rounded-2xl border border-gold/30 bg-gold/8 p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3 sm:p-4 tv:flex-row tv:flex-wrap tv:items-center tv:px-4 tv:py-3"
				{@attach tvArea({ id: 'actions' })}
			>
				{#if available}
					<Button
						variant="primary"
						size="lg"
						class="h-13 w-full gap-2.5 px-7 text-[18px] sm:w-auto tv:h-12 tv:w-auto"
						onclick={() => startFull(true, resumeAt > 0)}
						data-tv-preferred
						{@attach tvItem({ id: 'listen' })}
					>
						<Icons name="headphones" size={20} />
						{#if resumeAt > 0}
							<span>Resume · {clock(resumeAt)}</span>
						{:else}
							<span>Listen &amp; Pray</span>
							{#if minutes}<span class="text-[14.5px] font-medium opacity-75">{minutes}</span>{/if}
						{/if}
					</Button>
				{/if}
				<div class="grid grid-cols-2 gap-2 sm:contents tv:contents [&>*]:min-w-0 [&>*:last-child:nth-child(odd)]:col-span-2">
					{#if available && resumeAt > 0}
						<Button class="w-full sm:w-auto tv:w-auto" onclick={() => startFull(true)} {@attach tvItem({ id: 'restart' })}>
							<RotateCcw size={16} aria-hidden="true" />
							<span class="truncate">Start Over</span>
						</Button>
					{/if}
					<Button class="w-full sm:w-auto tv:w-auto" onclick={() => startDecade(0)} {@attach tvItem({ id: 'one' })}>
						<Icons name="rosary" size={16} />
						<span class="truncate">One Decade</span>
					</Button>
					<Button
						variant={available ? 'secondary' : 'primary'}
						class="w-full sm:w-auto tv:w-auto"
						onclick={() => startFull(false)}
						data-tv-preferred={available ? undefined : ''}
						{@attach tvItem({ id: 'quiet' })}
					>
						<BookOpen size={16} aria-hidden="true" />
						<span class="truncate">Read Quietly</span>
					</Button>
					<Button class={cn('w-full sm:w-auto tv:w-auto', music.playing && 'border-gold')} onclick={toggleChant} aria-pressed={music.playing} {@attach tvItem({ id: 'chant' })}>
						<Icons name="music" size={16} />
						<span class="truncate">{music.playing ? 'Chant Playing' : 'Sung Chant'}</span>
					</Button>
				</div>
				{#if voices.length > 1 && available}
					<div class="flex items-center gap-2 sm:ml-auto tv:ml-auto">
						<span class="font-sc text-[13.5px] tracking-[0.05em] text-soft tv:text-[15px]">Voice</span>
						{@render voicePicker(false)}
					</div>
				{/if}
			</div>

			<div class="grid grid-cols-1 gap-2 md:grid-cols-5 md:gap-3 md:p-1 tv:grid-cols-5 tv:gap-3 tv:p-1" {@attach tvArea({ id: 'mysteries' })}>
				{#each set.mysteries as m, i (m.number)}
					<button
						type="button"
						class="tv-card flex scroll-m-4 items-center gap-3 rounded-2xl border-2 border-rule/0 bg-surface/70 p-2 text-left font-serif text-ink transition-colors hover:border-gold hover:bg-surface md:flex-col md:items-stretch md:gap-2 md:bg-transparent md:p-[7px] tv:flex-col tv:items-stretch tv:gap-2 tv:bg-transparent tv:p-[7px]"
						onclick={() => startDecade(i)}
						{@attach tvItem({ id: String(m.number) })}
					>
						<span class="block aspect-square w-16 shrink-0 overflow-hidden rounded-lg border border-gold/30 bg-well md:aspect-[4/5] md:w-auto tv:aspect-[4/5] tv:w-auto">
							<img src={url(`/media/art/${m.art}`)} alt="" class="size-full object-cover" />
						</span>
						<span class="min-w-0">
							<strong class="block text-[16px] leading-tight md:text-[16.5px] tv:text-[17px]">{m.number}. {m.title}</strong>
							<small class="mt-0.5 block text-[13px] text-faint italic md:text-[14px] tv:text-[14.5px]">{m.fruit}</small>
						</span>
					</button>
				{/each}
			</div>
		</section>
	{:else}
		<!-- The room's own bar: the way back, and where we are among the mysteries. -->
		<div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 tv:flex-nowrap">
			{#if !tv}
				<div class="flex min-w-0 flex-1 items-center gap-2 lg:flex-none">
					<Button size="sm" variant="ghost" class="-ml-2 px-2.5" onclick={exitToChooser}>
						<ChevronLeft size={16} aria-hidden="true" /> Mysteries
					</Button>
					<span class="hidden h-4 w-px bg-rule sm:block" aria-hidden="true"></span>
					<span class="hidden truncate font-sc text-sm tracking-[0.05em] text-soft sm:block">{set.name}</span>
				</div>
				<!-- Chant and Latin are in the header just above; on a wide window all three are in the transport bar. -->
				<div class="flex min-w-0 items-center lg:hidden">{@render voicePicker(true)}</div>
			{:else}
				<h1 class="m-0 truncate font-sc text-[15px] leading-tight font-medium tracking-[0.06em] text-soft">{set.name}</h1>
			{/if}
			<div class="flex w-full justify-center lg:w-auto tv:w-auto">{@render chapterDots()}</div>
		</div>

		<section
			class="grid flex-1 grid-cols-1 gap-4 lg:min-h-0 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-stretch lg:gap-[clamp(24px,3.6vw,48px)] tv:min-h-0 tv:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] tv:items-stretch tv:gap-8"
			{@attach tvArea({ id: 'room', autofocus: tv })}
		>
			<!-- Left leaf: the painting, framed. It turns with the mysteries. -->
			<figure class="m-0 flex min-w-0 flex-col items-center justify-center gap-2.5 lg:min-h-0 tv:min-h-0">
				<div class="w-fit max-w-full rounded-[14px] border border-gold/55 bg-[linear-gradient(145deg,rgb(214_178_98/0.5),rgb(150_112_44/0.3)_45%,rgb(222_190_116/0.5))] p-[5px] shadow-paper tv:min-h-0">
					<div class="rounded-[10px] border border-gold/40 bg-surface p-1.5 sm:p-2">
						{#key plateSrc}
							<img
								src={plateSrc}
								alt={plate.title}
								class="block h-auto max-h-[200px] w-auto max-w-full animate-fade-in rounded-[5px] object-contain sm:max-h-[300px] lg:max-h-[min(54vh,560px)] tv:max-h-[49vh] motion-reduce:animate-none"
							/>
						{/key}
					</div>
				</div>
				<figcaption class="flex flex-col items-center gap-0.5 text-center">
					{#if mystery}
						<span class="font-sc text-[13.5px] tracking-[0.05em] text-soft tv:text-[15px]">Fruit of the mystery · {mystery.fruit}</span>
					{/if}
					<span class="text-[13px] text-faint italic tv:text-[15px]">{plate.credit}</span>
				</figcaption>
			</figure>

			<!-- Right leaf: the prayer being said, line by line, and the beads. -->
			<div class="flex min-w-0 flex-col gap-3 rounded-2xl border border-rule bg-surface/75 p-4 shadow-paper sm:p-6 lg:min-h-0 lg:gap-4 lg:px-8 lg:py-7 tv:min-h-0 tv:gap-3 tv:px-7 tv:py-5">
				<!-- On TV the prayer is the remote's target: OK plays or pauses (or says the next bead), ◀ ▶ move along the beads. -->
				<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
				<div
					class="flex min-h-0 flex-1 flex-col gap-2.5 rounded-xl outline-none [--tv-focus-lift:1] [--tv-focus-shadow:0_0_0_0_transparent] [--tv-focus-width:3px] [--tv-focus:var(--gold)] lg:gap-3 tv:-m-3 tv:gap-2 tv:p-3"
					role={tv ? 'group' : undefined}
					aria-label={tv ? 'Prayer' : undefined}
					tabindex={tv ? 0 : undefined}
					onkeydown={tv ? onSurfaceKey : undefined}
					data-tv-preferred={tv ? '' : undefined}
					{@attach tvItem({ id: 'surface', onArrow: onSurfaceArrow, disabled: !tv })}
				>
					<header class="flex flex-col gap-1">
						<p class="m-0 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-sc text-[14.5px] leading-tight tracking-[0.05em] text-gold tv:text-base">
							<span>{eyebrow}</span>
							{#if playing}<Badge variant="gold" class="hidden font-serif tracking-normal sm:inline-flex">Praying with {voice.label}</Badge>{/if}
							{#if tv && textPages > 1}
								<span class="ml-auto flex items-center gap-2 font-serif text-[15px] tracking-normal whitespace-nowrap text-soft">
									Page {textPage + 1} of {textPages}
									<span class="inline-flex gap-1.5" aria-hidden="true">
										{#each { length: textPages }, i (i)}
											<i class={cn('h-[9px] rounded-full border-[1.5px]', i === textPage ? 'w-[22px] border-gold bg-gold' : 'w-[9px] border-faint')}></i>
										{/each}
									</span>
								</span>
							{/if}
						</p>
						<h2 class="m-0 text-[26px] leading-[1.1] font-semibold tracking-[-0.015em] md:text-[clamp(26px,2.8vw,36px)] tv:text-[32px]">
							{mystery ? mystery.title : current.name}
						</h2>
						{#if mystery}
							<p class="m-0 mt-1 font-sc text-[14px] leading-none tracking-[0.05em] text-rubric tv:text-[15.5px]">{current.name}</p>
						{/if}
					</header>

					{#snippet said()}
						<div bind:this={saidEl} class="flex flex-col gap-0.5 tv:block" lang={latin}>
							{#each current.lines as l, i (i)}
								{@const lit = litLines && i === line}
								{@const marker = (l.role === 'V' || l.role === 'R') && current.lines[i - 1]?.role !== l.role ? l.role : ''}
								<p
									class={cn(
										'm-0 grid scroll-mt-3 scroll-mb-[140px] break-inside-avoid grid-cols-[1.7em_minmax(0,1fr)] rounded-r-lg border-l-[3px] border-transparent py-1 pr-2 pl-[5px] text-ink transition-[background-color,border-color,color] duration-300 ease-paper sm:pr-3 sm:pl-[9px] tv:py-[3px]',
										l.role === 'title' && 'text-[0.9em] text-soft italic',
										litLines && line >= 0 && i > line && 'text-soft',
										lit && 'border-gold bg-gold/18 text-ink'
									)}
									data-line={i}
									aria-current={lit ? 'true' : undefined}
								>
									<span class="pt-[0.12em] font-sc text-[0.76em] tracking-[0.04em] text-rubric not-italic" aria-hidden="true">{marker ? `${marker}.` : ''}</span>
									<span>
										{#if l.role === 'title' && mystery}<span lang="en">{mystery.toddlerLine}</span>{:else}{l[lang]}{/if}
									</span>
								</p>
							{/each}
							{#if extra !== null}
								<p class="m-0 mt-1 ml-[calc(1.7em+8px)] w-fit animate-fade-in break-inside-avoid rounded-full border border-gold/40 bg-gold/12 px-3 py-1 text-[0.72em] leading-snug text-soft italic sm:ml-[calc(1.7em+12px)]" lang="en">
									{extra ? `The recording adds: ${extra}` : 'The recording continues…'}
								</p>
							{/if}
						</div>
					{/snippet}
					{#if tv}
						<Pages bind:this={pager} page={textPage} bind:count={textPages} class={cn('-mx-2 flex-1', long ? 'text-[19px] leading-[1.36]' : 'text-[22px] leading-[1.42]')}>
							{@render said()}
						</Pages>
						<div class="pt-0.5">
							<Keys hints={roomHints} />
						</div>
					{:else}
						<div
							bind:this={linesEl}
							class={cn(
								'relative -mx-2 sm:-mx-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:mask-b-from-[calc(100%-1.75rem)] lg:pb-7 lg:no-scrollbar',
								long ? 'text-[18px] leading-[1.42] md:text-[clamp(18px,1.55vw,20px)]' : 'text-[19px] leading-[1.45] md:text-[clamp(19px,1.8vw,22.5px)]'
							)}
						>
							{@render said()}
						</div>
					{/if}
				</div>

				<!-- The beads of this chapter: tap one to pray from there (the recording follows). On TV, ◀ ▶ on the prayer. -->
				<ol
					class={cn(
						'm-0 list-none items-center gap-x-1.5 gap-y-2 border-t border-rule p-0 pt-3.5 tv:gap-x-2 tv:pt-3',
						current.stage === 'mystery' ? 'grid grid-cols-6 justify-items-center sm:flex sm:flex-wrap' : 'flex flex-wrap'
					)}
					aria-label="Beads"
				>
					{#each chapter.steps as si (si)}
						{@const s = script[si]}
						{@const pill = s.short.length > 2}
						<li class="contents">
							<button
								type="button"
								class={cn(
									bead,
									pill
										? 'h-[38px] px-3.5 text-[13.5px] pointer-coarse:h-11 tv:h-11 tv:px-4 tv:text-[15px]'
										: s.big
											? 'size-[38px] text-xs pointer-coarse:size-11 tv:size-11 tv:text-sm'
											: 'size-8 text-[13.5px] pointer-coarse:size-10 tv:size-10 tv:text-base',
									si < step && beadDone,
									si === step && beadNow
								)}
								aria-current={si === step ? 'step' : undefined}
								aria-label={s.name}
								tabindex={tv ? -1 : 0}
								onclick={() => goTo(si)}
							>{#if s.id === 'o:sign'}<Icons name="cross" size={16} />{:else}{s.short}{/if}</button>
						</li>
					{/each}
				</ol>
			</div>
		</section>

		<!-- The transport: the recording's controls and the way through the beads. It stays at the foot of the room. -->
		<div
			class="tv-tight sticky bottom-0 z-10 -mx-4 mt-auto border-t border-rule bg-page/95 px-4 py-2.5 backdrop-blur-md sm:-mx-6 sm:px-6 lg:bottom-3 lg:mx-0 lg:rounded-2xl lg:border lg:bg-surface/95 lg:px-5 lg:py-3 lg:shadow-paper tv:static tv:mx-0 tv:rounded-2xl tv:border tv:bg-surface/90 tv:px-5 tv:py-2.5"
			role="group"
			aria-label="Recording and beads"
			onfocusin={() => (inControls = true)}
			onfocusout={() => (inControls = false)}
			{@attach tvArea({ id: 'transport', stop: 'row' })}
		>
			<div class="flex flex-col gap-1.5 lg:flex-row lg:items-center lg:gap-5 tv:flex-row tv:items-center tv:gap-5">
				{#if showPlayer}
					<div class="flex items-center gap-2.5 lg:order-2 lg:flex-1 tv:order-2 tv:flex-1">
						<span class="w-11 shrink-0 text-right text-[13.5px] text-soft tabular-nums tv:text-[15px]">{clock(time)}</span>
						<Slider
							value={timelineAt}
							min={0}
							max={Math.max(1, Math.floor(length))}
							step={1}
							label="Place in the recording"
							onValueChange={scrub}
							class="h-7"
						/>
						<span class="w-11 shrink-0 text-[13.5px] text-faint tabular-nums tv:text-[15px]">{clock(length)}</span>
					</div>
				{/if}
				<div class="flex items-center justify-center gap-2 lg:order-1 tv:order-1">
					<Button variant="icon" class={round} onclick={prev} disabled={!canPrev} aria-label="Previous bead" {@attach tvItem({ id: 'prev', disabled: !canPrev })}>
						<SkipBack size={18} aria-hidden="true" />
					</Button>
					{#if showPlayer}
						<Button variant="icon" class={round} onclick={() => seekBy(-15)} disabled={!following} aria-label="Back 15 seconds" {@attach tvItem({ id: 'rew', disabled: !following })}>
							<RotateCcw size={18} aria-hidden="true" />
						</Button>
						<Button
							variant="primary"
							class="size-13 p-0 tv:size-12"
							onclick={toggle}
							aria-label={playing ? 'Pause' : 'Play'}
							data-tv-preferred
							{@attach tvItem({ id: 'play' })}
						>
							{#if playing}<Pause size={22} aria-hidden="true" />{:else}<Play size={22} class="translate-x-px" aria-hidden="true" />{/if}
						</Button>
						<Button variant="icon" class={round} onclick={() => seekBy(15)} disabled={!following} aria-label="Forward 15 seconds" {@attach tvItem({ id: 'fwd', disabled: !following })}>
							<RotateCw size={18} aria-hidden="true" />
						</Button>
						<Button variant="icon" class={round} onclick={next} aria-label={atEnd ? ending : 'Next bead'} {@attach tvItem({ id: 'next' })}>
							<SkipForward size={18} aria-hidden="true" />
						</Button>
					{:else}
						<Button variant="primary" class="min-w-40 flex-1 sm:flex-none" onclick={next} data-tv-preferred {@attach tvItem({ id: 'next' })}>
							<span>{atEnd ? ending : 'Next Bead'}</span>
							<ChevronRight size={18} aria-hidden="true" />
						</Button>
					{/if}
				</div>
				<div class={cn('hidden items-center gap-2 lg:order-3 lg:flex tv:order-3 tv:flex', !showPlayer && 'lg:ml-auto tv:ml-auto')}>
					{@render options()}
					{#if tv}
						<Button size="sm" variant="ghost" onclick={exitToChooser} {@attach tvItem({ id: 'mysteries' })}>Mysteries</Button>
					{/if}
				</div>
			</div>
		</div>
	{/if}
</Page>
{/if}
