<!-- The slide after the last page: "The End", what next, and the book's credits. -->
<script lang="ts">
	import type { Direction } from '@family/tv-kit';
	import { tvArea, tvItem } from '@family/tv-kit';
	import { Button } from '@family/ui';
	import { Film, Library, RotateCcw } from '@lucide/svelte';

	interface Props {
		shown: boolean;
		credits: string[];
		filmHref?: string;
		shelfHref: string;
		onAgain: () => void;
		onShelf: (e: MouseEvent) => void;
		/** ◀ on the first button turns back to the last page (tv-kit onArrow). */
		leftTurns: (d: Direction) => boolean;
	}
	let { shown, credits, filmHref, shelfHref, onAgain, onShelf, leftTurns }: Props = $props();
</script>

<article class="grid h-full min-w-0 flex-[0_0_100%] place-items-center overflow-y-auto px-6 py-6 text-center no-scrollbar" aria-roledescription="page" aria-label="The end" inert={!shown}>
	<div class="flex max-w-[46em] flex-col items-center gap-7 portrait:gap-6">
		<p class="m-0 text-[64px] leading-none font-medium italic portrait:text-[48px] tv:text-[56px]">The End</p>
		<div class="flex flex-wrap justify-center gap-2.5" {@attach tvArea({ id: 'end', autofocus: true })}>
			<Button variant="primary" size="lg" class="h-13 px-6 text-[18px] tv:h-12" onclick={onAgain} {@attach tvItem({ id: 'again', onArrow: leftTurns })}>
				<RotateCcw size={20} aria-hidden="true" /> Read again
			</Button>
			{#if filmHref}
				<Button size="lg" href={filmHref} class="h-13 px-6 text-[18px] tv:h-12" {@attach tvItem({ id: 'film' })}>
					<Film size={20} aria-hidden="true" /> Watch film
				</Button>
			{/if}
			<Button size="lg" href={shelfHref} onclick={onShelf} class="h-13 px-6 text-[18px] tv:h-12" {@attach tvItem({ id: 'shelf' })}>
				<Library size={20} aria-hidden="true" /> Back to shelf
			</Button>
		</div>
		<div class="text-[15px] leading-[1.45] text-faint">
			{#each credits as c (c)}<p class="m-0 mb-1.5">{c}</p>{/each}
		</div>
	</div>
</article>
