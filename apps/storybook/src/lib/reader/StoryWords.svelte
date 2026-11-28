<!--
  A page's words, each its own span (data-w) so the read-along can mark the one being read: a soft tint and
  a thin underline, quiet enough to ignore. The type size is set here; fit() may step it down per page.
-->
<script lang="ts">
	import type { Page } from '#lib/server/books.js';
	import { blocks } from '#lib/words.js';

	interface Props {
		page: Page;
		/** The word being read on this page, or -1. */
		said: number;
		/** Printed notes are shown only when there is one narrator (they describe that recording). */
		showNote: boolean;
	}
	let { page: p, said, showNote }: Props = $props();
</script>

<div
	data-story
	class={[
		'text-[34px] leading-normal text-pretty [hyphens:manual] [&>:last-child]:mb-0 portrait:text-[25px] tv:text-[30px] tv:leading-[1.44]',
		'[&_[data-w]]:rounded-[3px] [&_[data-w]]:transition-[background-color,box-shadow] [&_[data-w]]:duration-[120ms] [&_[data-w]]:ease-linear',
		'[&_[data-said]]:bg-mark [&_[data-said]]:shadow-[inset_0_-2px_0_var(--mark-line)]'
	]}
>
	{#each blocks(p) as b, bi (bi)}
		{@const cls =
			b.kind === 'heading'
				? p.title
					? 'mb-[0.3em] text-[1.6em] leading-[1.15] font-medium text-balance'
					: 'mb-[0.5em] font-sc text-[1.05em] leading-[1.25] font-semibold tracking-[0.02em] text-balance text-soft'
				: b.kind === 'moral'
					? 'mb-[0.55em] pt-[0.2em] text-center text-soft italic'
					: ['mb-[0.55em]', p.title && 'text-soft italic', p.verse && 'leading-[1.4]']}
		<svelte:element this={b.kind === 'heading' ? (p.title ? 'h1' : 'h2') : 'p'} class={['m-0', cls]}>
			{#each b.lines as line, li (li)}
				{#if li}<br />{/if}
				{#each line as w, wi (w.i)}{#if wi}{' '}{/if}<span data-w={w.i} data-said={said === w.i ? '' : undefined}>{w.w}</span>{/each}
			{/each}
		</svelte:element>
	{/each}
	{#if p.note && showNote}<p class="m-0 text-[0.65em] text-faint italic">{p.note}</p>{/if}
</div>
