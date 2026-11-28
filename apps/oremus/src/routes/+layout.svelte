<script lang="ts">
	import '@fontsource-variable/alegreya';
	import '@fontsource-variable/alegreya/wght-italic.css';
	import '@fontsource/alegreya-sc/500.css';
	import '@family/tv-kit/styles.css';
	import '../app.css';
	import { url } from '@family/web-shell/paths';
	import Pwa from '@family/web-shell/Pwa.svelte';
	import { onMount } from 'svelte';
	import { afterNavigate, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { BookHeart, BookOpenText, CalendarDays, Cross, Flower2, Mic, Moon, Sun, Sunrise, TreeDeciduous, VolumeX } from '@lucide/svelte';
	import {
		closeOverlay,
		currentFocus,
		focusArea,
		openOverlay,
		overlayOpen,
		restoreFocus,
		settled,
		TvKit,
		TvStage,
		tvArea,
		tvItem
	} from '@family/tv-kit';
	import { AppShell, BottomNav, Button, cn, Drawer, Slider, ToggleButton } from '@family/ui';
	import Icons from '#lib/Icons.svelte';
	import { bindAudio, music, selectTrack, setVolume, stopMusic } from '#lib/audio.svelte.js';
	import { initPrefs, prefs, setEvening, setLatin } from '#lib/prefs.svelte.js';
	import { loadRecordings, recordingsAvailable } from '#lib/recordings.svelte.js';

	let { data, children } = $props();
	let audioEl = $state<HTMLAudioElement>();
	let scrollEl = $state<HTMLElement | null>(null);
	const tv = $derived(page.url.searchParams.has('tv'));
	afterNavigate(({ from, to }) => {
		if (from?.route.id !== to?.route.id) scrollEl?.scrollTo({ top: 0 });
	});
	const q = $derived(tv ? '?tv' : '');
	const home = url('') || '/';
	// The route, without any base path (BASE_PATH on GitHub Pages).
	const path = $derived(page.route.id ?? page.url.pathname);
	const activeTrack = $derived(data.tracks.find((t) => t.id === music.trackId));
	const SEASONAL_TABS = {
		jesse: { id: 'jesse', href: '/jesse-tree', label: 'Jesse Tree', icon: TreeDeciduous, on: (p: string) => p.startsWith('/jesse-tree') },
		stations: { id: 'stations', href: '/stations', label: 'Stations', icon: Cross, on: (p: string) => p.startsWith('/stations') }
	} as const;

	// Core 4 year-round tabs + the active seasonal devotion (Jesse Tree in Advent, Stations in Lent).
	// Visiting a seasonal route out-of-season (e.g. from Calendar) keeps its tab visible while open.
	// Office (the day's Mass readings and the Breviary) is for a desk or a phone: never on the TV.
	const sections = $derived.by(() => {
		const seasonalId =
			path.startsWith('/jesse-tree')
				? 'jesse'
				: path.startsWith('/stations')
					? 'stations'
					: data.seasonalNav?.id ?? null;
		const base = [
			{ id: 'today', href: '/', label: 'Today', icon: Sunrise, on: (p: string) => p === '/' },
			...(seasonalId ? [SEASONAL_TABS[seasonalId]] : []),
			{ id: 'rosary', href: '/rosary', label: 'Rosary', icon: Flower2, on: (p: string) => p.startsWith('/rosary') },
			...(tv ? [] : [{ id: 'office', href: '/office', label: 'Office', icon: BookOpenText, on: (p: string) => p.startsWith('/office') }]),
			{ id: 'prayers', href: '/prayers', label: 'Prayers', icon: BookHeart, on: (p: string) => p.startsWith('/prayers') },
			{ id: 'calendar', href: '/calendar', label: 'Calendar', icon: CalendarDays, on: (p: string) => p.startsWith('/calendar') }
		];
		return base;
	});
	const tabs = $derived(sections.map((s) => ({ id: s.id, href: url(s.href), label: s.label, icon: s.icon, active: s.on(path) })));
	const musicOpen = $derived(overlayOpen('music'));
	let returnTo: string | undefined;

	onMount(() => {
		initPrefs();
		if (tv && !localStorage.getItem('oremus:paper')) setEvening(true);
		loadRecordings();
		// Past midnight, "today" moves on by itself.
		let lastDay = new Date().toDateString();
		const timer = setInterval(() => {
			const nowDay = new Date().toDateString();
			if (nowDay !== lastDay) {
				lastDay = nowDay;
				invalidateAll();
			}
		}, 60_000);
		return () => clearInterval(timer);
	});

	$effect(() => bindAudio(audioEl));

	function toggleMusic() {
		if (musicOpen) return closeOverlay();
		returnTo = currentFocus() || undefined;
		openOverlay('music');
	}

	const tool = 'lg:w-auto lg:px-3 tv:w-auto tv:px-3.5 tv:text-[17px]';
</script>

<!-- Everything is inside the stage: in a window that is not the TV's size, the app is shown scaled in a frame. -->
<TvStage {tv}>
<Pwa />
<TvKit {home} {tv} menu="topbar" />

<!-- Background chant: Back leaves it playing (it is not "what you are watching"). -->
<div data-tv-back-ignore hidden>
	<audio
		bind:this={audioEl}
		loop
		preload="none"
		onplay={() => (music.playing = true)}
		onpause={() => (music.playing = false)}
	></audio>
</div>

<AppShell
	bind:scrollRef={scrollEl}
	{tv}
	class="bg-[radial-gradient(ellipse_80%_34%_at_50%_0%,var(--lit-wash),transparent_68%)] bg-no-repeat"
	style="--lit-accent: {data.litColor.accent}; --lit-wash: {data.litColor.wash};"
>
	{#snippet header()}
		<header
			class="z-20 border-b border-rule bg-page/90 backdrop-blur-md backdrop-saturate-150 safe-top tv:bg-transparent tv:backdrop-blur-none"
			{@attach tvArea({ id: 'topbar', stop: ['up', 'left', 'right'] })}
		>
			<div class="mx-auto flex h-13 max-w-[1320px] items-center gap-3 px-3 md:h-14 md:gap-2 md:px-[clamp(16px,3.5vw,40px)] lg:gap-3 tv:h-13 tv:max-w-none tv:gap-3 tv:px-8.5">
				<a
					class="inline-flex shrink-0 items-center gap-2 rounded-full px-1.5 py-1 font-sc text-[21px] leading-none font-medium tracking-[0.06em] text-ink no-underline md:text-2xl tv:text-[21px]"
					href={url(`/${q}`)}
					aria-label="Oremus, today"
					{@attach tvItem({ id: 'brand' })}
				>
					<span class="inline-flex text-gold"><Icons name="cross" size={18} /></span>
					<span>Oremus</span>
				</a>

				<!-- Six tabs (the five, and Office off the TV) still fit a 768px tablet: tighter until 1024px. -->
				<nav class="tv-tight hidden min-w-0 flex-1 items-center justify-center gap-0 md:flex lg:gap-2 tv:flex tv:gap-1.5 tv:lg:gap-2" aria-label="Sections">
					{#each sections as s (s.id)}
						<a
							href={url(`${s.href}${q}`)}
							aria-current={s.on(path) ? 'page' : undefined}
							class="relative inline-flex h-9 items-center rounded-full px-2 text-[15.5px] leading-none font-medium whitespace-nowrap text-soft no-underline transition-colors duration-150 ease-paper after:absolute after:inset-x-2 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-gold after:opacity-0 after:transition-opacity hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-ink aria-[current=page]:after:opacity-100 lg:px-3 lg:text-[17px] lg:after:inset-x-3 tv:px-3 tv:text-lg tv:after:inset-x-3"
							{@attach tvItem({ id: s.id })}>{s.label}</a
						>
					{/each}
				</nav>

				<div class="tv-tight ml-auto flex shrink-0 items-center gap-1.5 md:ml-0">
					<Button
						variant="icon"
						size="icon"
						class={[tool, music.playing && 'border-gold bg-surface text-ink']}
						onclick={toggleMusic}
						aria-haspopup="dialog"
						aria-expanded={musicOpen}
						aria-label="Sacred music"
						{@attach tvItem({ id: 'music' })}
					>
						{#if music.playing}<Icons name="volume" size={16} />{:else}<Icons name="music" size={16} />{/if}
						<span class="hidden lg:inline tv:inline">{activeTrack && music.playing ? 'Playing' : 'Chant'}</span>
					</Button>
					<ToggleButton
						pressed={prefs.latin}
						onPressedChange={(v) => setLatin(v)}
						size="icon"
						class="text-[13.5px] font-semibold tracking-[0.02em]"
						aria-label="Latin prayers"
						{@attach tvItem({ id: 'latin' })}
					>
						{prefs.latin ? 'LA' : 'EN'}
					</ToggleButton>
					<Button
						variant="icon"
						size="icon"
						onclick={() => setEvening(!prefs.evening)}
						aria-label={prefs.evening ? 'Morning parchment' : 'Evening candlelight'}
						{@attach tvItem({ id: 'paper' })}
					>
						{#if prefs.evening}<Sun size={16} aria-hidden="true" />{:else}<Moon size={16} aria-hidden="true" />{/if}
					</Button>
					{#if recordingsAvailable && !tv}
						<Button
							variant="icon"
							size="icon"
							href={url('/record')}
							class="aria-[current=page]:border-gold aria-[current=page]:text-ink"
							aria-label="Record a family reading"
							aria-current={path.startsWith('/record') ? 'page' : undefined}
							{@attach tvItem({ id: 'record' })}
						>
							<Mic size={16} aria-hidden="true" />
						</Button>
					{/if}
				</div>
			</div>
		</header>
	{/snippet}

	{@render children()}

	{#snippet footer()}
		<BottomNav items={tabs} />
	{/snippet}
</AppShell>

<!-- The music drawer: a bits-ui Dialog that is also a tv-kit overlay (a history entry), so every
     kind of Back closes it. Escape is bits-ui's (it marks the key handled, so tv-kit's Back does
     not also go back); the remote's other Back keys reach tv-kit, which closes the overlay. -->
<Drawer
	open={musicOpen}
	onOpenChange={(open) => {
		if (!open && overlayOpen('music')) closeOverlay();
	}}
	title="Sacred Chant & Polyphony"
	onOpenAutoFocus={(e) => {
		if (!tv) return;
		e.preventDefault();
		settled().then(() => focusArea('dialog-music'));
	}}
	onCloseAutoFocus={(e) => {
		if (!tv) return;
		e.preventDefault();
		restoreFocus(returnTo);
	}}
	closeAttach={tvItem({ id: 'close' })}
	{@attach tvArea({ id: 'dialog-music', stop: 'all' })}
>
	{#snippet children()}
		{@const row =
			'flex w-full cursor-pointer items-start gap-3 rounded-xl border-[1.5px] border-transparent px-3 py-2.5 text-left text-ink transition-colors hover:bg-well aria-pressed:border-gold aria-pressed:bg-well scroll-m-3 [&_svg]:mt-0.5 [&_svg]:shrink-0'}
		<button type="button" class={cn(row, 'no-tv-tick')} aria-pressed={!music.trackId} data-tv-preferred={music.trackId ? undefined : ''} onclick={() => stopMusic()} {@attach tvItem({ id: 'silence' })}>
			<VolumeX size={16} aria-hidden="true" />
			<span><strong class="block text-base leading-tight">Silence</strong><small class="mt-0.5 block text-[13.5px] text-faint">Pray quietly without music</small></span>
		</button>
		{#each data.tracks as t (t.id)}
			<button
				type="button"
				class={cn(row, 'no-tv-tick')}
				aria-pressed={music.trackId === t.id && music.playing}
				data-tv-preferred={music.trackId === t.id ? '' : undefined}
				onclick={() => selectTrack(t.id, data.tracks)}
				{@attach tvItem({ id: t.id })}
			>
				<Icons name="music" size={16} />
				<span class="min-w-0 flex-1"><strong class="block text-base leading-tight">{t.label}</strong><small class="mt-0.5 block text-[13.5px] text-faint">{t.subtitle}</small></span>
				<!-- In words too: the fill alone looks much like the remote's highlight. -->
				{#if music.trackId === t.id && music.playing}<span class="shrink-0 self-center text-[13.5px] font-semibold">Playing</span>{/if}
			</button>
		{/each}
	{/snippet}
	{#snippet footer()}
		{#if music.trackId && !tv}
			<div class="flex items-center gap-3 text-sm text-soft">
				<span class="shrink-0">Volume</span>
				<Slider value={music.volume} onValueChange={(v) => setVolume(v)} min={0.08} max={0.9} step={0.02} label="Volume" />
			</div>
		{:else}
			<p class="m-0 text-[13.5px] text-faint italic">Chant plays quietly under everything, until you choose Silence.</p>
		{/if}
	{/snippet}
</Drawer>
</TvStage>
