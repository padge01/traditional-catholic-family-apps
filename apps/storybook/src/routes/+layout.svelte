<script lang="ts">
	import '@fontsource-variable/alegreya/wght.css';
	import '@fontsource-variable/alegreya/wght-italic.css';
	import '@fontsource/alegreya-sc/500.css';
	import '@family/tv-kit/styles.css';
	import '../app.css';
	import { onMount } from 'svelte';
	import { browser } from '$app/env';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { url } from '@family/web-shell/paths';
	import Pwa from '@family/web-shell/Pwa.svelte';
	import { closeOverlay, openOverlay, TvDialog, TvKit, tvItem } from '@family/tv-kit';
	import { AppShell, BottomNav } from '@family/ui';
	import { BookOpen, Download, Headphones, Mic, Trash2 } from '@lucide/svelte';
	import AppHeader from '#lib/AppHeader.svelte';
	import { hydrateServer, refreshFromServer } from '#lib/prefs.svelte.js';

	let { data, children } = $props();
	let scrollEl = $state<HTMLElement | null>(null);
	// ?tv: the remote's arrows move focus (tv-kit) and TV sizes apply. Read in the browser only, because the
	// offline build prerenders every page once for all devices.
	const tv = $derived(browser && page.url.searchParams.has('tv'));
	const home = url('') || '/';
	// The route, without any base path (BASE_PATH on GitHub Pages).
	const route = $derived(page.route.id ?? '');
	// Reading a book or watching its film: the whole body is the book, so the phone's tab bar steps aside.
	const immersive = $derived(route.startsWith('/book/'));
	// The shell's own colour shows in the scrollbar gutter: the reader's paper, or the film room's dark.
	const shellBg = $derived(route.endsWith('/film') ? 'bg-[#0d0a08]' : immersive ? 'bg-paper' : undefined);
	// Family recording is a home-only tool: only on a home server (DATA set), never on the TV.
	const recording = $derived(Boolean(data.recordingEnabled) && !tv);

	const sections = $derived([
		{ id: 'books', href: '/', label: 'Books', icon: BookOpen, active: route === '/' || route.startsWith('/book/') },
		{ id: 'listen', href: '/listen', label: 'Listen', icon: Headphones, active: route.startsWith('/listen') },
		...(recording ? [{ id: 'record', href: '/record', label: 'Record', icon: Mic, active: route.startsWith('/record') }] : [])
	]);
	const tabs = $derived(sections.map((s) => ({ ...s, href: url(s.href) })));

	afterNavigate(({ from, to }) => {
		if (from?.route.id !== to?.route.id) scrollEl?.scrollTo({ top: 0 });
	});

	interface OfflinePackState {
		available: boolean;
		installed: boolean;
		downloading: boolean;
		progress: number;
		phase: string;
		error: string | null;
	}
	let offlinePack = $state<OfflinePackState>({
		available: false,
		installed: false,
		downloading: false,
		progress: 0,
		phase: 'idle',
		error: null
	});
	let packPoll: ReturnType<typeof setInterval> | null = null;

	async function pollOfflinePack() {
		try {
			const res = await fetch(url('/api/offline-pack'));
			if (!res.ok) return;
			const next = (await res.json()) as OfflinePackState;
			offlinePack = next;
			if (!next.downloading && packPoll) {
				clearInterval(packPoll);
				packPoll = null;
			}
		} catch {}
	}

	async function startOfflineDownload() {
		try {
			const res = await fetch(url('/api/offline-pack/download'), { method: 'POST' });
			if (res.ok) offlinePack = (await res.json()) as OfflinePackState;
			if (!packPoll) packPoll = setInterval(pollOfflinePack, 500);
		} catch {}
	}

	async function removeOfflinePack() {
		try {
			const res = await fetch(url('/api/offline-pack/remove'), { method: 'POST' });
			if (res.ok) offlinePack = (await res.json()) as OfflinePackState;
		} catch {}
	}

	onMount(() => {
		if (data.serverState) hydrateServer(data.serverState);
		if (import.meta.env.VITE_OFFLINE === '1') pollOfflinePack();
		const onVisible = () => {
			if (document.visibilityState === 'visible') refreshFromServer();
		};
		const onFocus = () => refreshFromServer();
		document.addEventListener('visibilitychange', onVisible);
		window.addEventListener('focus', onFocus);
		return () => {
			document.removeEventListener('visibilitychange', onVisible);
			window.removeEventListener('focus', onFocus);
			if (packPoll) clearInterval(packPoll);
		};
	});

	/**
	 * tv-kit focuses without scrolling (so a carousel is never yanked sideways). In a page that scrolls
	 * (marked data-tv-scroll), the remote's focus is brought into view gently instead.
	 */
	function onfocusin(e: FocusEvent) {
		if (!tv) return;
		const el = (e.target as Element | null)?.closest?.('[data-tv-item]');
		if (el && el.closest('[data-tv-scroll]')) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	}
</script>

<svelte:document {onfocusin} />

<Pwa />
<TvKit {home} {tv} />

{#snippet bottomNav()}
	<BottomNav items={tabs} label="Storybook sections" />
{/snippet}

{#if route === '/tv'}
	<!-- The TV Downloader page stands alone: no app shell. -->
	{@render children()}
{:else}
	<AppShell bind:scrollRef={scrollEl} {tv} class={shellBg} footer={immersive ? undefined : bottomNav}>
		{#snippet header()}
			<AppHeader
				{sections}
				{tv}
				offlineAvailable={offlinePack.available}
				offlineInstalled={offlinePack.installed}
				onOffline={() => openOverlay('offline')}
			/>
		{/snippet}

		{@render children()}
	</AppShell>

	{#if offlinePack.available}
		<TvDialog id="offline" label="Offline Library">
			<div class="flex w-[min(92vw,540px)] flex-col gap-4 font-serif text-ink">
				<div class="flex flex-col gap-1">
					<span class="font-sc text-[14px] tracking-[0.06em] text-gold">
						{offlinePack.installed ? 'Offline Ready' : offlinePack.downloading ? 'Downloading…' : 'Streaming Mode'}
					</span>
					<h2 class="m-0 text-[26px] leading-tight font-semibold">
						{offlinePack.installed ? 'Saved for Offline Use' : 'Download for Offline Use'}
					</h2>
					<p class="m-0 text-[17px] leading-snug text-soft">
						{offlinePack.installed
							? 'All 17 picture books, 8 audiobooks, and classical lullabies are saved on this TV. Storybook works with no Wi-Fi.'
							: 'Save all 17 illustrated read-aloud picture books, 8 chaptered audiobooks, and classical music so Storybook works anywhere with no Wi-Fi.'}
					</p>
				</div>

				{#if offlinePack.downloading}
					<div class="flex flex-col gap-2">
						<div class="h-3 w-full overflow-hidden rounded-full bg-well">
							<div class="h-full rounded-full bg-gold transition-[width] duration-300" style="width: {offlinePack.progress}%"></div>
						</div>
						<p class="m-0 text-[15.5px] text-soft tabular-nums">
							{offlinePack.phase === 'extracting' ? 'Unpacking library…' : 'Downloading offline library…'} {offlinePack.progress}%
						</p>
					</div>
				{:else if offlinePack.error}
					<p class="m-0 text-[15.5px] text-rubric">{offlinePack.error}</p>
				{/if}

				<div class="flex flex-wrap gap-2.5">
					{#if !offlinePack.installed && !offlinePack.downloading}
						<button
							type="button"
							class="flex h-[48px] cursor-pointer items-center gap-2 rounded-full border border-gold bg-gold px-5 font-serif text-[18px] font-semibold text-on-gold [--tv-focus-lift:1]"
							data-tv-preferred
							onclick={startOfflineDownload}
							{@attach tvItem({ id: 'download' })}
						>
							<Download size={18} aria-hidden="true" />
							<span>Download Offline Library</span>
						</button>
					{/if}
					{#if offlinePack.installed && !offlinePack.downloading}
						<button
							type="button"
							class="flex h-[48px] cursor-pointer items-center gap-2 rounded-full border border-rule bg-surface px-5 font-serif text-[18px] text-ink [--tv-focus-lift:1] focus-visible:border-gold focus-visible:bg-gold focus-visible:text-on-gold"
							onclick={removeOfflinePack}
							{@attach tvItem({ id: 'remove' })}
						>
							<Trash2 size={18} aria-hidden="true" />
							<span>Remove Offline Files</span>
						</button>
					{/if}
					<button
						type="button"
						class="flex h-[48px] cursor-pointer items-center gap-2 rounded-full border border-rule bg-surface px-5 font-serif text-[18px] text-ink [--tv-focus-lift:1] focus-visible:border-gold focus-visible:bg-gold focus-visible:text-on-gold"
						data-tv-preferred={offlinePack.installed || offlinePack.downloading ? '' : undefined}
						onclick={() => closeOverlay()}
						{@attach tvItem({ id: 'done' })}
					>
						<span>Close</span>
					</button>
				</div>
			</div>
		</TvDialog>
	{/if}
{/if}
