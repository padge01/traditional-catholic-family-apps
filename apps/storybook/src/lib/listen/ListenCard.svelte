<!-- One audiobook or piece of music in Listen & Rest: its picture, title, and where it was left. -->
<script lang="ts">
	import type { Component } from 'svelte';
	import { tvItem } from '@family/tv-kit';
	import { Badge } from '@family/ui';
	import type { ListenBook } from '#lib/server/listen.js';
	import { minutes } from '#lib/time.js';

	interface Props {
		item: ListenBook;
		resume: string | null;
		icon: Component<{ size?: number; 'aria-hidden'?: 'true' }>;
		onplay: () => void;
	}
	let { item, resume, icon: Icon, onplay }: Props = $props();
</script>

<button
	type="button"
	class="tv-card flex min-h-[84px] w-full cursor-pointer items-center gap-3.5 rounded-2xl border border-rule bg-surface/85 p-2.5 pr-3.5 text-left text-ink shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-[border-color,box-shadow,background-color] duration-150 ease-paper hover:border-gold hover:bg-surface hover:shadow-lift tv:min-h-[74px] tv:scroll-m-6 tv:p-2 tv:hover:border-rule tv:hover:shadow-none"
	data-card={item.id}
	onclick={onplay}
	{@attach tvItem({ id: item.id })}
>
	<span class="grid size-16 flex-none place-items-center overflow-hidden rounded-xl border border-rule bg-cover-bg text-soft tv:size-14">
		{#if item.thumb || item.cover}
			<img src={item.thumb ?? item.cover} alt="" loading="lazy" decoding="async" class="block size-full object-cover object-top [filter:var(--cover-filter)]" />
		{:else}
			<Icon size={24} aria-hidden="true" />
		{/if}
	</span>
	<span class="flex min-w-0 flex-1 flex-col gap-0.5">
		<strong class="line-clamp-2 text-[17px] leading-[1.2] font-semibold tv:text-[16.5px]">{item.title}</strong>
		<small class="line-clamp-2 text-[15px] leading-[1.25] text-soft italic">{item.subtitle}</small>
		<span class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14.5px] text-faint">
			{#if item.chapters.length > 1}<Badge class="tv:text-[13.5px]">{item.chapters.length} chapters</Badge>{/if}
			{#if item.totalDuration}<span>{minutes(item.totalDuration)}</span>{/if}
			{#if resume}<span class="font-semibold text-ink">{resume}</span>{/if}
		</span>
	</span>
</button>
