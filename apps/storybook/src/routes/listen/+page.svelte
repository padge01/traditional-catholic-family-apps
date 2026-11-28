<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { browser } from '$app/env';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { closeOverlay, focusItem, openOverlay, overlayOpen, setKeyHints, settled } from '@family/tv-kit';
	import { Page } from '@family/ui';
	import { Headphones, Music } from '@lucide/svelte';
	import ListenPlayer from '#lib/listen/ListenPlayer.svelte';
	import ListenSection from '#lib/listen/ListenSection.svelte';
	import { resumeLabel } from '#lib/listen/positions.js';
	import { ListenSession } from '#lib/listen/session.svelte.js';
	import type { ListenBook } from '#lib/server/listen.js';
	import Toast from '#lib/Toast.svelte';

	/**
	 * Listen & Rest: audiobooks and calm music, with slow pictures to look at. The player and the chapter list
	 * are history entries (tv-kit overlays), so every kind of Back closes them one at a time. A link can start
	 * something directly: /listen?play=<id>&chapter=<n> (n counts from 1), as Oremus's Morning Basket does.
	 */
	let { data } = $props();
	const tv = $derived(browser && page.url.searchParams.has('tv'));
	const session = new ListenSession(() => ({ classical: data.classicalGallery, storybook: data.storybookGallery }), () => tv);

	type CardRef = { area: string; id: string };
	let returnTo: CardRef | null = null;
	/** The player's history entry has been seen open; when it is gone again (any kind of Back), the player closes. */
	let sawOverlay = false;
	const inPlayer = $derived(overlayOpen('player') || overlayOpen('chapters'));

	onMount(() => {
		import('media-chrome');
		return session.mount();
	});

	$effect(() =>
		setKeyHints(
			session.book
				? [
						{ key: 'OK', label: session.playing ? 'Pause' : 'Play' },
						{ key: '◀ ▶ ▲ ▼', label: 'Controls' },
						{ key: 'Back', label: 'Close' }
					]
				: [
						{ key: '◀ ▶ ▲ ▼', label: 'Choose' },
						{ key: 'OK', label: 'Listen' },
						{ key: 'Back', label: 'Books' }
					]
		)
	);

	// The player closed by Back (any kind) or the Back button: stop, remember the place, return to the card.
	$effect(() => {
		if (inPlayer) sawOverlay = true;
		else if (session.book && sawOverlay) {
			sawOverlay = false;
			finishClose();
		}
	});

	// A link straight to something to play: /listen?play=<id>&chapter=<n>. The player opens as a new history
	// entry on the address without the query, so closing it (Back) never starts it again.
	let deepLinked = '';
	afterNavigate(({ type }) => {
		if (type === 'popstate') return;
		const want = page.url.searchParams.get('play');
		if (!want || deepLinked === page.url.href) return;
		deepLinked = page.url.href;
		const n = Number(page.url.searchParams.get('chapter'));
		const clean = new URL(page.url.href);
		clean.searchParams.delete('play');
		clean.searchParams.delete('chapter');
		// Picture books' readings have no card here (the shelf has them), but a link can still play one; they are
		// looked through before the music so ?play=<slug> plays the book's reading, not its score.
		for (const [area, list] of [
			['audiobooks', data.audiobooks],
			['audiobooks', data.bookAudio],
			['music', data.music]
		] as const) {
			const idx = list.findIndex((b) => b.id === want || b.id === `book-${want}` || b.id === `music-${want}`);
			if (idx < 0) continue;
			startBook(list, idx, { area, id: list[idx].id }, Number.isInteger(n) && n > 0 ? n - 1 : undefined, clean);
			return;
		}
		session.problem = 'That recording is not in Listen & Rest.';
	});

	function startBook(list: ListenBook[], idx: number, from: CardRef, chapter?: number, at?: URL) {
		returnTo = from;
		if (!inPlayer) {
			if (at) goto(at, { shallow: true, state: { ...page.state, tvOverlay: 'player' } });
			else openOverlay('player');
		}
		session.start(list, idx, chapter);
	}

	/** Stops and closes the player, keeps the place, and puts focus back on the card that was played. */
	async function finishClose() {
		session.close();
		const card = returnTo;
		await tick();
		await settled();
		if (!card) return;
		if (tv) focusItem(card.area, card.id);
		else document.querySelector<HTMLElement>(`[data-card="${CSS.escape(card.id)}"]`)?.focus({ preventScroll: false });
	}

	function keydown(e: KeyboardEvent) {
		if (e.altKey || e.metaKey || e.ctrlKey || !session.book) return;
		const k = e.key;
		const arrow = k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown';
		if (k === 'MediaPlayPause') session.togglePlay();
		else if (k === 'MediaFastForward') session.seekBy(15);
		else if (k === 'MediaRewind') session.seekBy(-15);
		else if (k === 'MediaTrackNext') session.step(1);
		else if (k === 'MediaTrackPrevious') session.step(-1);
		else {
			// Any other key keeps the controls up; an arrow while they are faded brings them back with Play focused.
			if (!overlayOpen('chapters')) session.bumpHud(arrow && !session.hudVisible);
			return;
		}
		e.preventDefault();
	}

	const resume = (b: ListenBook) => resumeLabel(session.resume(b), b.chapters.length);
	const chapterCount = $derived(data.audiobooks.reduce((n, a) => n + a.chapters.length, 0));
</script>

<svelte:head><title>Listen &amp; Rest · Storybook</title></svelte:head>
<svelte:window onkeydown={keydown} onpointermove={() => session.book && session.bumpHud()} />

<Page class="max-w-[1340px] gap-6 tv:gap-4 tv:overflow-y-auto tv:no-scrollbar" data-tv-scroll inert={Boolean(session.book)}>
	<div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 tv:hidden">
		<h1 class="m-0 text-[30px] leading-[1.1] font-semibold tracking-[-0.01em] md:text-[34px]">Listen &amp; Rest</h1>
		<p class="m-0 text-[15.5px] text-faint italic">
			{data.audiobooks.length} audiobooks · {chapterCount} chapters · calm music, with slow pictures to look at
		</p>
	</div>

	{#if session.problem && !session.book}<Toast kind="problem">{session.problem}</Toast>{/if}

	<ListenSection
		title="Audiobooks"
		area="audiobooks"
		icon={Headphones}
		items={data.audiobooks}
		autofocus
		{resume}
		onplay={(idx) => startBook(data.audiobooks, idx, { area: 'audiobooks', id: data.audiobooks[idx].id })}
	/>
	<ListenSection
		title="Calm music & classical"
		area="music"
		icon={Music}
		items={data.music}
		{resume}
		onplay={(idx) => startBook(data.music, idx, { area: 'music', id: data.music[idx].id })}
	/>
</Page>

{#if session.book && session.chapter}
	<ListenPlayer
		{session}
		{tv}
		onBack={() => (inPlayer ? closeOverlay() : finishClose())}
		onChapters={() => openOverlay('chapters')}
		onChoose={(idx) => {
			session.chooseChapter(idx);
			closeOverlay();
		}}
	/>
{/if}
