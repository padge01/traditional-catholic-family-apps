<!--
  One illustrated page spread, a slide in the reader's carousel: the picture on its leaf of paper (the leaf
  keeps the picture's own shape at the largest size that fits) and the words beside it, or below it on an
  upright screen. Pages that aren't shown are inert, so neither Tab nor the remote can reach their buttons.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Page } from '#lib/server/books.js';
	import { fit } from './fit.js';
	import StoryWords from './StoryWords.svelte';

	interface Props {
		page: Page;
		index: number;
		/** Pages in the book (the title page is 0). */
		count: number;
		src: string | undefined;
		shown: boolean;
		said: number;
		showNote: boolean;
		tv: boolean;
		/** Under the words: the title page's choices. */
		actions?: Snippet;
	}
	let { page: p, index, count, src, shown, said, showNote, tv, actions }: Props = $props();
	const ratio = $derived(p.w / p.h);
</script>

<article
	class="h-full min-w-0 flex-[0_0_100%]"
	aria-roledescription="page"
	aria-label={index ? `Page ${index} of ${count - 1}` : 'Title page'}
	inert={!shown}
>
	<div
		data-page={index}
		data-ratio={ratio}
		class={[
			'mx-auto grid h-full w-full max-w-[1500px] grid-cols-[minmax(0,var(--picw,1.2fr))_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] items-center gap-[clamp(24px,4vw,64px)] px-[clamp(24px,5vw,80px)] pt-5 pb-3',
			'portrait:grid-cols-[minmax(0,1fr)] portrait:grid-rows-[minmax(0,var(--pich,50%))_minmax(0,1fr)] portrait:items-stretch portrait:gap-4 portrait:px-5 portrait:pt-3 portrait:pb-0',
			'tv:max-w-none tv:grid-cols-[minmax(0,var(--picw,1.1fr))_minmax(0,1fr)] tv:gap-9 tv:px-11 tv:pt-5 tv:pb-8'
		]}
	>
		<div class="flex h-full min-h-0 items-center justify-center [container-type:size]">
			<div class="aspect-(--r) w-[min(100cqw,calc(100cqh*var(--r)))] rounded-[3px] bg-leaf shadow-leaf" style:--r={ratio}>
				{#if src}
					<img {src} alt="" width={p.w} height={p.h} decoding="async" class="block size-full object-contain [filter:var(--pic-filter)] [mix-blend-mode:var(--pic-blend)]" />
				{/if}
			</div>
		</div>

		<div
			data-words
			class="relative flex max-h-full flex-col justify-center gap-5 overflow-y-auto p-2.5 no-scrollbar portrait:h-full portrait:justify-start portrait:gap-3.5 portrait:pt-1.5"
			{@attach fit(tv)}
		>
			<StoryWords page={p} {said} {showNote} />
			{@render actions?.()}
		</div>
	</div>
</article>
