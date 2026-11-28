<!--
  The one top bar, on every page: the name, the sections, and the Evening paper. It never changes height
  or position between pages (AppShell holds it outside the scrolling body). On a phone the sections are
  the tab bar at the foot instead. On the remote it is one tv-kit area, entered only by ▲ from the content.
-->
<script lang="ts">
	import type { Component } from 'svelte';
	import { url } from '@family/web-shell/paths';
	import { tvArea, tvItem } from '@family/tv-kit';
	import { Button, ToggleButton } from '@family/ui';
	import { BookHeart, Check, Download, Moon } from '@lucide/svelte';
	import { prefs, setEvening } from '#lib/prefs.svelte.js';

	interface Section {
		id: string;
		href: string;
		label: string;
		icon: Component<{ size?: number; 'aria-hidden'?: 'true' }>;
		active: boolean;
	}
	let {
		sections,
		tv,
		offlineAvailable = false,
		offlineInstalled = false,
		onOffline
	}: {
		sections: Section[];
		tv: boolean;
		offlineAvailable?: boolean;
		offlineInstalled?: boolean;
		onOffline?: () => void;
	} = $props();
	const q = $derived(tv ? '?tv' : '');
</script>

<header
	class="z-20 border-b border-rule bg-page safe-top"
	{@attach tvArea({ id: 'topbar', stop: ['up', 'left', 'right'] })}
>
	<div class="mx-auto flex h-13 max-w-[1340px] items-center gap-3 px-4 md:h-14 md:px-[clamp(16px,3.5vw,40px)] tv:h-13 tv:max-w-none tv:px-8">
		<a
			href={url(`/${q}`)}
			class="inline-flex shrink-0 items-center gap-2 rounded-full px-1.5 py-1 font-sc text-[23px] leading-none font-medium tracking-[0.05em] text-ink no-underline md:text-[25px] tv:text-[22px]"
			aria-label="Storybook, the bookshelf"
			data-app-title
			{@attach tvItem({ id: 'brand' })}
		>
			<BookHeart size={20} class="text-gold" aria-hidden="true" />
			<span>Storybook</span>
		</a>

		<nav class="hidden min-w-0 flex-1 items-center justify-center gap-1 md:flex lg:gap-2 tv:flex tv:gap-3" aria-label="Storybook sections">
			{#each sections as s (s.id)}
				<a
					href={url(`${s.href}${q}`)}
					aria-current={s.active ? 'page' : undefined}
					class="relative inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-[16.5px] leading-none font-medium whitespace-nowrap text-soft no-underline transition-colors duration-150 ease-paper after:absolute after:inset-x-3.5 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-gold after:opacity-0 after:transition-opacity hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-ink aria-[current=page]:after:opacity-100 lg:text-[17px] tv:h-9 tv:text-base"
					{@attach tvItem({ id: s.id })}
				>
					<s.icon size={17} aria-hidden="true" />
					{s.label}
				</a>
			{/each}
		</nav>

		<div class="ml-auto flex shrink-0 items-center gap-1.5 md:ml-0 tv:gap-2.5">
			<ToggleButton
				pressed={prefs.evening}
				onPressedChange={(v) => setEvening(v)}
				size="icon"
				class="lg:w-auto lg:px-3.5 tv:w-auto tv:px-3.5"
				aria-label="Evening paper"
				{@attach tvItem({ id: 'paper' })}
			>
				<Moon size={16} aria-hidden="true" />
				<span class="hidden lg:inline tv:inline">Evening</span>
			</ToggleButton>
			{#if offlineAvailable && onOffline}
				<Button
					variant="icon"
					size="icon"
					class={[offlineInstalled && 'border-gold text-gold']}
					onclick={onOffline}
					aria-label={offlineInstalled ? 'Offline library saved' : 'Download for offline use'}
					{@attach tvItem({ id: 'offline' })}
				>
					{#if offlineInstalled}<Check size={16} aria-hidden="true" />{:else}<Download size={16} aria-hidden="true" />{/if}
				</Button>
			{/if}
		</div>
	</div>
</header>
