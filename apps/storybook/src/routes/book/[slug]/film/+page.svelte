<script lang="ts">
	import { url } from '@family/web-shell/paths';
	import { onDestroy, onMount, tick } from 'svelte';
	import { browser } from '$app/env';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { focusArea, focusItem, goBack, setKeyHints, settled, tvArea, tvItem, tvMedia } from '@family/tv-kit';
	import { Button, cn } from '@family/ui';
	import { ArrowLeft, Pause, Play, RotateCcw } from '@lucide/svelte';
	import FilmControls from '#lib/film/FilmControls.svelte';
	import { mediaVars, nightTv, quietFocus } from '#lib/night.js';
	import { filmPlaceOf, saveFilmPlace } from '#lib/prefs.svelte.js';
	import { clock } from '#lib/time.js';
	import Toast from '#lib/Toast.svelte';

	/**
	 * A calm, distraction-free film room (media-chrome). The bar of controls hides itself while the film plays;
	 * while it is hidden its buttons are inert, so OK can never press something unseen: OK plays or pauses
	 * (tv-kit's tvMedia), and any arrow brings the bar back. Back pauses first, then returns to the book.
	 */
	let { data } = $props();
	const book = $derived(data.book);
	const video = $derived(data.video);
	const tv = $derived(browser && page.url.searchParams.has('tv'));
	const bookPath = $derived(url(`/book/${book.slug}`));
	const backHref = $derived(`${bookPath}${tv ? '?tv' : ''}`);
	const media = (f: string) => url(`/media/${book.slug}/${f}`);

	let vid = $state<HTMLVideoElement>();
	let playing = $state(false);
	let ended = $state(false);
	let hudVisible = $state(true);
	let status = $state('');
	let problem = $state('');
	let hudTimer: ReturnType<typeof setTimeout> | null = null;
	let statusTimer: ReturnType<typeof setTimeout> | null = null;
	let lastSaved = 0;
	let cameFromBook = false;

	afterNavigate(({ from }) => {
		if (from?.url.pathname === bookPath) cameFromBook = true;
	});

	$effect(() =>
		setKeyHints([
			{ key: 'OK', label: playing ? 'Pause' : 'Play' },
			{ key: '◀ ▶', label: 'Choose' },
			{ key: 'Back', label: playing ? 'Pause' : 'Book' }
		])
	);

	function say(msg: string) {
		status = msg;
		if (statusTimer) clearTimeout(statusTimer);
		statusTimer = setTimeout(() => (status = ''), 2000);
	}

	/** Shows the bar (and, on the TV, puts focus on Play), then hides it again after a while if the film plays. */
	async function wakeHud(focusPlay = false) {
		hudVisible = true;
		if (hudTimer) clearTimeout(hudTimer);
		hudTimer = setTimeout(hideHud, 5500);
		if (focusPlay && tv) {
			await customElements.whenDefined('media-play-button'); // media-chrome loads after the page opens
			await tick();
			await settled();
			focusItem('film', 'play');
		}
	}

	function hideHud() {
		if (!playing || ended) return;
		const inside = document.activeElement?.closest('[data-hud]');
		hudVisible = false;
		// Focus rests on the player itself: OK plays or pauses, an arrow wakes the bar.
		if (tv && inside) tick().then(() => focusArea('film'));
	}

	onMount(() => {
		import('media-chrome');
		if (vid) {
			const saved = filmPlaceOf(book.slug);
			// Resume, unless that was in the closing credits (the last tenth): then start again.
			if (saved > 5 && saved < video.duration * 0.9) vid.currentTime = saved;
			vid.play().catch(() => {});
		}
		if ('mediaSession' in navigator) {
			navigator.mediaSession.metadata = new MediaMetadata({
				title: book.title,
				artist: book.author,
				artwork: [{ src: media(video.poster ?? book.cover) }]
			});
			navigator.mediaSession.setActionHandler('play', () => vid?.play().catch(() => {}));
			navigator.mediaSession.setActionHandler('pause', () => vid?.pause());
			navigator.mediaSession.setActionHandler('seekbackward', () => seekBy(-10));
			navigator.mediaSession.setActionHandler('seekforward', () => seekBy(10));
		}
		wakeHud(true);
	});

	onDestroy(() => {
		if (hudTimer) clearTimeout(hudTimer);
		if (statusTimer) clearTimeout(statusTimer);
		if (vid && !vid.ended && vid.currentTime > 2) saveFilmPlace(book.slug, vid.currentTime);
	});

	function togglePlay() {
		if (!vid) return;
		if (vid.ended) restart();
		else if (vid.paused) vid.play().catch(() => {});
		else vid.pause();
		wakeHud();
	}

	function restart() {
		if (!vid) return;
		vid.currentTime = 0;
		ended = false;
		saveFilmPlace(book.slug, 0);
		vid.play().catch(() => {});
		say('Restarted');
		wakeHud(true);
	}

	function seekBy(delta: number) {
		if (!vid) return;
		const total = vid.duration || video.duration || 0;
		const next = Math.max(0, Math.min(total, vid.currentTime + delta));
		vid.currentTime = next;
		ended = false;
		say(`${clock(next)} / ${clock(total)}`);
		wakeHud();
	}

	function ontimeupdate() {
		if (!vid) return;
		const t = vid.currentTime;
		if (Math.abs(t - lastSaved) >= 5) {
			lastSaved = t;
			saveFilmPlace(book.slug, t);
		}
	}

	async function onended() {
		playing = false;
		ended = true;
		hudVisible = true;
		saveFilmPlace(book.slug, 0);
		await tick();
		await settled();
		if (tv) focusArea('ended');
	}

	/**
	 * Back to the book without adding a history entry: step back if we came from it, else replace this one.
	 * So the browser's Back can never reopen (and replay) the film.
	 */
	function toBook(e?: Event) {
		e?.preventDefault();
		if (cameFromBook) goBack();
		else goto(backHref, { replace: true });
	}

	function keydown(e: KeyboardEvent) {
		if (e.altKey || e.metaKey || e.ctrlKey) return;
		const k = e.key;
		const arrow = k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown';
		if (k === 'MediaPlayPause') togglePlay();
		else if (k === 'MediaPlay') {
			vid?.play().catch(() => {});
			wakeHud();
		} else if (k === 'MediaPause' || k === 'MediaStop') {
			vid?.pause();
			wakeHud();
		} else if (k === 'MediaFastForward') seekBy(15);
		else if (k === 'MediaRewind') seekBy(-15);
		else if (tv) {
			// tv-kit moves focus; here any key keeps the bar up, and an arrow while it is hidden brings it back.
			if (!ended) wakeHud(arrow && !hudVisible);
			return;
		} else if (!ended && !(e.target as Element).closest?.('button, a, [role="button"], media-time-range, [tabindex]')) {
			// A keyboard with nothing in particular focused: space plays or pauses, the arrows skip.
			if (k === ' ') togglePlay();
			else if (k === 'ArrowLeft') seekBy(-10);
			else if (k === 'ArrowRight') seekBy(10);
			else return;
		} else return;
		e.preventDefault();
	}

	const big = 'h-13 px-6 text-[18px]';
</script>

<svelte:head><title>{book.title} (Film) · Storybook</title></svelte:head>
<svelte:window onkeydown={keydown} onpointermove={() => !ended && wakeHud()} />

<div class={cn('relative h-full w-full overflow-hidden bg-[#0d0a08] text-night-ink', nightTv, tv && 'cursor-none')}>
	<media-controller nohotkeys class={cn('block size-full bg-[#0d0a08]', mediaVars, '[--media-button-icon-height:22px] [--media-button-icon-width:22px]', quietFocus)} {@attach tvMedia({ id: 'film', autofocus: true })}>
		<!-- svelte-ignore a11y_media_has_caption (captions are added below when the book provides a .vtt) -->
		<video
			slot="media"
			bind:this={vid}
			src={media(video.file)}
			poster={video.poster ? media(video.poster) : undefined}
			playsinline
			preload="metadata"
			class="size-full bg-black object-contain"
			onclick={() => {
				if (!tv) togglePlay();
			}}
			onplay={() => {
				playing = true;
				ended = false;
				problem = '';
				wakeHud();
			}}
			onpause={() => {
				playing = false;
				if (hudTimer) clearTimeout(hudTimer);
				// Paused from the player itself: show the bar with Play focused.
				wakeHud(document.activeElement?.localName === 'media-controller');
			}}
			onerror={() => (problem = 'The film could not be loaded. Please check the connection and try again.')}
			{ontimeupdate}
			{onended}
		>
			{#if video.captions}
				<track kind="captions" srclang="en" label="English" src={media(video.captions)} default />
			{/if}
		</video>

		{#if ended}
			<div class="absolute inset-0 z-40 flex flex-wrap items-center justify-center gap-4 bg-[rgb(20_17_14/0.8)]" noautohide {@attach tvArea({ id: 'ended', stop: 'all' })}>
				<Button variant="primary" class={big} onclick={restart} {@attach tvItem({ id: 'again' })}><RotateCcw size={22} aria-hidden="true" /> Watch again</Button>
				<Button class={cn(big, 'border-night-ink/50 bg-transparent text-night-ink hover:border-night-ink')} href={backHref} onclick={toBook} {@attach tvItem({ id: 'book' })}>
					<ArrowLeft size={22} aria-hidden="true" /> Back to book
				</Button>
			</div>
		{:else if !playing && !hudVisible}
			<button
				class="absolute top-1/2 left-1/2 z-25 grid size-22 -translate-1/2 cursor-pointer place-items-center rounded-full border-2 border-night-ink/65 bg-[rgb(20_16_12/0.72)] text-night-ink"
				noautohide
				onclick={togglePlay}
				aria-label="Play film"><Play size={44} aria-hidden="true" /></button
			>
		{/if}

		{#if !ended}
			<FilmControls title={book.title} visible={hudVisible} captions={Boolean(video.captions)} {backHref} onRestart={restart} onBack={toBook} />
		{/if}
	</media-controller>

	{#if status}
		<Toast night>{#if playing}<Play size={18} aria-hidden="true" />{:else}<Pause size={18} aria-hidden="true" />{/if}{status}</Toast>
	{/if}
	{#if problem}
		<Toast kind="problem" night>{problem}</Toast>
	{/if}
</div>
