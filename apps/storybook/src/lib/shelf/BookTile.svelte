<!--
  One book on the shelf: its cover (all covers the same shape), title, author, where the family got to,
  and how long the reading is. Every tile is the same height whatever the title's length.
-->
<script lang="ts">
	import { url } from '@family/web-shell/paths';
	import { tvItem } from '@family/tv-kit';
	import { Badge } from '@family/ui';
	import { Check, Film, Headphones } from '@lucide/svelte';
	import { minutes } from '#lib/time.js';

	export interface ShelfBook {
		slug: string;
		title: string;
		author: string;
		cover: string;
		coverThumb?: string;
		coverW: number;
		coverH: number;
		duration: number;
		pages: number;
		hasVideo: boolean;
		collection?: string;
	}
	interface Props {
		book: ShelfBook;
		/** Where the family got to (null until the browser knows). */
		place: { text: string; done: boolean; frac: number } | null;
		href: string;
		eager?: boolean;
		preferred?: boolean;
	}
	let { book, place, href, eager = false, preferred = false }: Props = $props();
	/** Portrait covers fill the card from the top (titles are printed there); wide or square ones are shown whole. */
	const whole = $derived(book.coverW / book.coverH > 0.95);
</script>

<a
	{href}
	class="tv-card group flex h-full w-full flex-col gap-2.5 rounded-2xl border-2 border-transparent p-2 text-inherit no-underline transition-colors duration-150 ease-paper hover:border-rule hover:bg-surface max-sm:gap-2 max-sm:p-1 tv:scroll-m-6 tv:gap-2 tv:p-1.5 tv:hover:border-transparent tv:hover:bg-transparent tv:focus-visible:bg-surface"
	data-tv-preferred={preferred ? '' : undefined}
	{@attach tvItem({ id: book.slug })}
>
	<span class="relative block aspect-[4/5] flex-none overflow-hidden rounded-lg bg-cover-bg shadow-lift transition-shadow duration-200 group-hover:shadow-lift-high">
		<img
			src={url(`/media/${book.slug}/${book.coverThumb ?? book.cover}`)}
			alt=""
			width={book.coverW}
			height={book.coverH}
			class={[
				'block size-full [filter:var(--cover-filter)]',
				whole ? 'object-contain object-center' : 'object-cover object-top'
			]}
			loading={eager ? 'eager' : 'lazy'}
			decoding="async"
		/>
		{#if book.hasVideo}
			<Badge class="absolute top-2 right-2 border-transparent bg-[rgb(20_16_12/0.86)] font-semibold text-night-ink tv:text-[13.5px]">
				<Film size={13} aria-hidden="true" /> Film
			</Badge>
		{/if}
	</span>

	<span class="flex min-w-0 flex-1 flex-col gap-0.5">
		<!-- Two lines are always kept for the title, so short and long titles leave the cards the same height. -->
		<span class="line-clamp-2 min-h-[2.36em] text-[19px] leading-[1.18] font-semibold max-sm:text-[17px] tv:text-base">{book.title}</span>
		<span class="truncate text-[15px] text-soft italic tv:hidden">{book.author}</span>
		<span class="mt-auto flex min-w-0 items-center gap-1.5 overflow-hidden pt-0.5 text-[15px] text-faint max-sm:text-sm">
			{#if place}
				<span class={['inline-flex items-center gap-1 whitespace-nowrap', place.done && 'font-semibold text-soft']}>
					{#if place.done}<Check size={14} strokeWidth={2.5} aria-hidden="true" />{/if}{place.text}
				</span>
				<span class="flex-none" aria-hidden="true">·</span>
			{/if}
			<span class="inline-flex items-center gap-1 whitespace-nowrap"><Headphones size={14} aria-hidden="true" />{minutes(book.duration)}</span>
		</span>
		<span class="mt-1.5 block h-[3px] overflow-hidden rounded-full bg-rule" aria-hidden="true">
			<span class="block h-full rounded-full bg-gold transition-[width] duration-300" style:width="{(place?.frac ?? 0) * 100}%"></span>
		</span>
	</span>
</a>
