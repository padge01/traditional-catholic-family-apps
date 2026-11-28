<!--
  Text a page at a time, for the TV: it fills its box, and what does not fit flows on to further
  pages, as the litany's rows do (CSS columns, one to a page, so no line is ever cut through).
  The screen turns them: ◀ ▶, a page and then the next prayer.

    <Pages page={n} bind:count>…the prayer…</Pages>
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { cn, type ClassValue } from '@family/ui';

	interface Props {
		/** The page shown, from 0. */
		page: number;
		/** How many pages the text takes here, measured on the real screen. */
		count?: number;
		class?: ClassValue;
		children: Snippet;
	}
	let { page, count = $bindable(1), class: className, children }: Props = $props();

	const GAP = 40;
	let flow = $state<HTMLElement>();

	/** The page a piece of the text is on (the line a recording is saying). */
	export function pageOf(el: HTMLElement): number {
		return flow?.clientWidth ? Math.floor((el.offsetLeft + 2) / (flow.clientWidth + GAP)) : 0;
	}

	const measure: Attachment<HTMLElement> = (node) => {
		const run = () => {
			if (node.clientWidth) count = Math.max(1, Math.round((node.scrollWidth + GAP) / (node.clientWidth + GAP)));
		};
		run();
		const resized = new ResizeObserver(run);
		const changed = new MutationObserver(run);
		resized.observe(node);
		changed.observe(node, { childList: true, characterData: true, subtree: true });
		document.fonts?.ready.then(run);
		return () => {
			resized.disconnect();
			changed.disconnect();
		};
	};
</script>

<div class={cn('min-h-0 overflow-hidden', className)}>
	<div bind:this={flow} class="flow" style:--page={Math.max(0, Math.min(page, count - 1))} style:--gap="{GAP}px" {@attach measure}>
		{@render children()}
	</div>
</div>

<style>
	.flow {
		position: relative;
		height: 100%;
		column-count: 1;
		column-gap: var(--gap);
		column-fill: auto;
		transform: translateX(calc(var(--page, 0) * -1 * (100% + var(--gap))));
	}
</style>
