<!-- A shelf in Listen & Rest (the audiobooks, the music): a heading and a grid of cards, one remote area. -->
<script lang="ts">
	import type { Component } from 'svelte';
	import { tvArea } from '@family/tv-kit';
	import type { ListenBook } from '#lib/server/listen.js';
	import ListenCard from './ListenCard.svelte';

	interface Props {
		title: string;
		area: string;
		icon: Component<{ size?: number; 'aria-hidden'?: 'true' }>;
		items: ListenBook[];
		autofocus?: boolean;
		resume: (item: ListenBook) => string | null;
		onplay: (idx: number) => void;
	}
	let { title, area, icon: Icon, items, autofocus = false, resume, onplay }: Props = $props();
</script>

<section class="flex flex-col gap-3 tv:gap-2">
	<h2 class="m-0 flex items-center gap-2 border-b border-rule pb-2 font-sc text-[20px] leading-tight font-medium tracking-[0.04em] text-soft tv:text-lg">
		<Icon size={18} aria-hidden="true" />
		{title}
		<span class="ml-auto font-serif text-[15px] tracking-normal text-faint italic">{items.length}</span>
	</h2>
	<div class="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(290px,1fr))] tv:grid-cols-2 tv:gap-x-4 tv:gap-y-3 tv:p-1.5" {@attach tvArea({ id: area, stop: 'row', autofocus })}>
		{#each items as item, idx (item.id)}
			<ListenCard {item} resume={resume(item)} icon={Icon} onplay={() => onplay(idx)} />
		{/each}
	</div>
</section>
