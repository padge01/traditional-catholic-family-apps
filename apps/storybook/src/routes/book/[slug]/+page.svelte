<script lang="ts">
	import { url } from '@family/web-shell/paths';
	import emblaCarouselSvelte from 'embla-carousel-svelte';
	import type { EmblaCarouselType } from 'embla-carousel';
	import { onDestroy, onMount, tick } from 'svelte';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { focusArea, focusItem, goHome, openOverlay, overlayOpen, setKeyHints, settled, tvArea, tvItem, type Direction } from '@family/tv-kit';
	import { Pause, Play } from '@lucide/svelte';
	import { placeOf, savePlace, saveVoice, voiceOf } from '#lib/prefs.svelte.js';
	import EndPage from '#lib/reader/EndPage.svelte';
	import PageSpread from '#lib/reader/PageSpread.svelte';
	import { ReadAlong } from '#lib/reader/read-along.svelte.js';
	import ReaderOptions from '#lib/reader/ReaderOptions.svelte';
	import TitleActions from '#lib/reader/TitleActions.svelte';
	import TransportBar from '#lib/reader/TransportBar.svelte';
	import Toast from '#lib/Toast.svelte';

	/**
	 * A picture book: a big picture and its words on each page. "I'll read": a parent turns the pages (swipe, tap,
	 * or the arrow keys), optionally with gentle background music if the book includes a score. "Read to me":
	 * the recording plays (choosing a narrator when more than one is available) and the pages turn themselves,
	 * the word being read softly marked (ReadAlong). If the book also has a film, "Watch film" opens its room.
	 *
	 * On the remote (tv-kit): on a story page ◀ ▶ turn the page, OK reads aloud or pauses, ▼ opens the reading
	 * options, Back pauses and then goes back to the shelf.
	 */
	let { data } = $props();
	const book = $derived(data.book);
	const pages = $derived(book.pages);
	const N = $derived(pages.length); // the slide after the last page is "The End"
	const tv = $derived(browser && page.url.searchParams.has('tv'));
	const q = $derived(tv ? '?tv' : '');
	const shelf = $derived(url(tv ? '/?tv' : '/'));
	const filmHref = $derived(book.video ? url(`/book/${book.slug}/film${q}`) : undefined);
	const src = (f: string) => url(`/media/${book.slug}/${f}`);
	const reduceMotion = browser && matchMedia('(prefers-reduced-motion: reduce)').matches;

	let api = $state<EmblaCarouselType>();
	let at = $state(0); // the slide shown
	let ready = $state(false);
	let status = $state(''); // a brief word on the TV when reading starts or stops
	let statusTimer: ReturnType<typeof setTimeout>;
	let saveTimer: ReturnType<typeof setTimeout>;

	const reader = new ReadAlong(() => book, {
		at: () => at,
		go: (i) => go(i),
		keepInView,
		say(s) {
			if (!tv) return;
			status = s;
			clearTimeout(statusTimer);
			statusTimer = setTimeout(() => (status = ''), 2500);
		}
	});

	onMount(() => {
		ready = true;
		reader.restoreVoice(voiceOf(book.slug));
		try {
			localStorage.setItem('storybook:last', book.slug);
		} catch {
			/* not remembered */
		}
		reader.mediaSession(src(book.cover), next, prev);
	});

	onDestroy(() => {
		if (typeof window === 'undefined') return; // onDestroy also runs after rendering on the server
		reader.destroy();
	});

	$effect(() =>
		setKeyHints(
			at === 0
				? [
						{ key: '◀ ▶ ▼', label: 'Choose' },
						{ key: 'OK', label: reader.playing ? 'Pause' : 'Select' },
						{ key: 'Back', label: 'Shelf' }
					]
				: at >= N
					? [
							{ key: '◀', label: 'Last page' },
							{ key: 'OK', label: 'Select' },
							{ key: 'Back', label: 'Shelf' }
						]
					: [
							{ key: '◀ ▶', label: 'Turn the page' },
							{ key: 'OK', label: reader.playing ? 'Pause' : 'Read to me' },
							{ key: '▼', label: 'Options' },
							{ key: 'Back', label: reader.playing ? 'Pause' : 'Shelf' }
						]
		)
	);

	// With reduced motion the pages change at once instead of sliding.
	const embla: Parameters<typeof emblaCarouselSvelte>[1] = { options: { duration: reduceMotion ? 0 : 26 }, plugins: [] };

	/** After a page turn on the TV: focus the title page's buttons, The End's, or the story page itself. */
	async function focusForSlide() {
		if (!tv || overlayOpen()) return;
		await tick();
		await settled();
		if (at === 0) focusArea('title');
		else if (at >= N) focusArea('end');
		else focusItem('reader', 'page');
	}

	function init(e: CustomEvent<EmblaCarouselType>) {
		api = e.detail;
		const saved = placeOf(book.slug);
		// Reopen finished books at the title page so a toddler isn't greeted with "The End".
		api.scrollTo(saved >= N ? 0 : Math.min(saved, N), true);
		at = api.selectedScrollSnap();
		focusForSlide();
		api.on('select', () => {
			at = api!.selectedScrollSnap();
			focusForSlide();
			clearTimeout(saveTimer);
			saveTimer = setTimeout(() => savePlace(book.slug, at), 500);
			reader.followTurn(at);
		});
	}

	const go = (i: number) => api?.scrollTo(i, reduceMotion);
	const next = () => (reduceMotion ? go(at + 1) : api?.scrollNext());
	const prev = () => (reduceMotion ? go(at - 1) : api?.scrollPrev());

	/** The words box of a page (they scroll on their own only if they could not be fitted). */
	const wordsOf = (i: number) => document.querySelector<HTMLElement>(`[data-page="${i}"] [data-words]`);

	/**
	 * Keeps the word being read in view when a long page's words scroll. Moves only the words box, never the
	 * carousel (scrollIntoView would also scroll the carousel's frame sideways).
	 */
	function keepInView(p: number, w: number) {
		const box = wordsOf(p);
		const el = box?.querySelector<HTMLElement>(`[data-w="${w}"]`);
		if (!box || !el || box.scrollHeight <= box.clientHeight) return;
		const top = el.offsetTop;
		if (top < box.scrollTop || top + el.offsetHeight > box.scrollTop + box.clientHeight) {
			box.scrollTo({ top: Math.max(0, top - box.clientHeight / 3), behavior: reduceMotion ? 'auto' : 'smooth' });
		}
	}

	function chooseVoice(id: string) {
		saveVoice(book.slug, id);
		reader.chooseVoice(id);
	}

	/** The remote on a story page: ◀ ▶ turn, ▲ ▼ scroll long words, and ▼ at their foot opens the options. */
	function pageArrow(d: Direction): boolean {
		const box = wordsOf(at);
		const step = box ? box.clientHeight * 0.7 : 0;
		if (d === 'left') prev();
		else if (d === 'right') next();
		else if (d === 'down' && box && box.scrollTop + box.clientHeight < box.scrollHeight - 2) box.scrollBy({ top: step });
		else if (d === 'down') openOverlay('options');
		else if (d === 'up' && box) box.scrollBy({ top: -step });
		return false;
	}
	/** The last button on the title page: ▶ turns to the first page. The first on The End: ◀ turns back. */
	const rightTurns = (d: Direction) => (d === 'right' ? (next(), false) : true);
	const leftTurns = (d: Direction) => (d === 'left' ? (prev(), false) : true);

	function toShelf(e: MouseEvent) {
		e.preventDefault();
		goHome();
	}

	/** Keys tv-kit doesn't own: media keys always, and on a keyboard (not the TV) the arrows, space and Enter. */
	function keydown(e: KeyboardEvent) {
		if (e.altKey || e.metaKey || e.ctrlKey) return;
		const k = e.key;
		if (k === 'MediaPlayPause') reader.toggle();
		else if (k === 'MediaPlay') reader.play();
		else if (k === 'MediaPause' || k === 'MediaStop') {
			reader.pause();
			reader.stopMusic();
		} else if (k === 'MediaTrackNext') next();
		else if (k === 'MediaTrackPrevious') prev();
		else if (tv || overlayOpen() || e.defaultPrevented) return;
		else {
			const onControl = (e.target as Element).closest?.('a, button, input, select, textarea, [role="radio"]');
			if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !onControl)) next();
			else if (k === 'ArrowLeft' || k === 'PageUp') prev();
			else if (k === 'Enter' && !onControl) reader.toggle();
			else return;
		}
		e.preventDefault();
	}

	// A tap (not a swipe) on the left third goes back; anywhere else turns on.
	function click(e: MouseEvent) {
		if ((e.target as Element).closest('a, button') || !api) return;
		if (e.clientX < innerWidth / 3) prev();
		else next();
	}

	const near = (i: number) => ready && Math.abs(i - at) <= 2; // only pictures near the one shown are loaded
	const saidOn = (i: number) => (reader.playing && reader.spoken.page === i ? reader.spoken.word : -1);
</script>

<svelte:head><title>{book.title} · Storybook</title></svelte:head>
<svelte:window onkeydown={keydown} />

<audio bind:this={reader.audio} src={src(reader.active.audio)} preload="metadata" {...reader.events}></audio>
{#if book.music}
	<audio bind:this={reader.music} src={src(book.music.audio)} preload="none" loop {...reader.musicEvents}></audio>
{/if}

{#snippet titleActions()}
	<TitleActions
		playing={reader.playing}
		readings={reader.readings}
		voice={reader.active.id}
		music={book.music}
		musicOn={reader.musicOn}
		film={book.video && filmHref ? { href: filmHref, duration: book.video.duration } : undefined}
		onToggle={reader.toggle}
		onSelf={next}
		onVoice={chooseVoice}
		onMusic={() => reader.toggleMusic()}
		{rightTurns}
	/>
{/snippet}

<div class="flex h-full flex-col bg-paper" data-at={at}>
	<!-- svelte-ignore a11y_click_events_have_key_events (the arrow keys turn the page) -->
	<div class="min-h-0 flex-1 cursor-pointer overflow-hidden tv:cursor-none" use:emblaCarouselSvelte={embla} onemblaInit={init} onclick={click} role="presentation">
		<div class="flex h-full touch-pan-y touch-pinch-zoom">
			{#each pages as p, i (i)}
				<PageSpread
					page={p}
					index={i}
					count={N}
					src={near(i) ? src(p.img) : undefined}
					shown={i === at}
					said={saidOn(i)}
					showNote={reader.readings.length === 1}
					{tv}
					actions={p.title ? titleActions : undefined}
				/>
			{/each}
			<EndPage shown={at >= N} credits={book.credits} {filmHref} shelfHref={shelf} onAgain={() => go(0)} onShelf={toShelf} {leftTurns} />
		</div>
	</div>

	<TransportBar
		title={book.title}
		{at}
		count={N}
		{ready}
		playing={reader.playing}
		music={book.music}
		musicOn={reader.musicOn}
		{tv}
		onPrev={prev}
		onNext={next}
		onToggle={reader.toggle}
		onMusic={() => reader.toggleMusic()}
	/>
</div>

{#if tv && ready && at > 0 && at < N}
	<!-- On the TV the story page itself holds focus: OK reads aloud or pauses, the arrows turn and scroll. -->
	<div class="fixed inset-0 z-5" {@attach tvArea({ id: 'reader', autofocus: true })}>
		<button
			class="block size-full cursor-none border-0 bg-transparent p-0 focus-visible:scale-none! focus-visible:shadow-none! focus-visible:outline-none!"
			aria-label={reader.playing ? `Pause. Page ${at} of ${N - 1}` : `Read page ${at} of ${N - 1} aloud`}
			onclick={reader.toggle}
			{@attach tvItem({ id: 'page', onArrow: pageArrow })}
		></button>
	</div>
{/if}

{#if tv && status}
	<Toast>{#if reader.playing}<Play size={22} aria-hidden="true" />{:else}<Pause size={22} aria-hidden="true" />{/if}{status}</Toast>
{/if}
{#if reader.problem}
	<Toast kind="problem">{reader.problem}</Toast>
{/if}

<ReaderOptions
	playing={reader.playing}
	readings={reader.readings}
	voice={reader.active.id}
	hasMusic={Boolean(book.music)}
	musicOn={reader.musicOn}
	onToggle={reader.toggle}
	onVoice={chooseVoice}
	onMusic={() => reader.toggleMusic()}
	onTitle={() => go(0)}
/>
