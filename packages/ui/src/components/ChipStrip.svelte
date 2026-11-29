<!--
  One horizontal, scrollable row of pills (Calendar quick-jumps and similar filters). It bleeds to the
  screen edge on a phone, so the row reads as "more this way" instead of wrapping into sparse lines.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn, type ClassValue } from '../cn.js';

	interface Props {
		label?: string;
		/** Element: 'nav' for links, 'div' for buttons. */
		as?: 'nav' | 'div';
		/** Bleed to the page edge by this padding class pair (default matches px-4). */
		bleed?: boolean;
		class?: ClassValue;
		children: Snippet;
		[key: string | symbol]: unknown;
	}
	let { label, as = 'nav', bleed = true, class: className, children, ...rest }: Props = $props();
</script>

<svelte:element
	this={as}
	aria-label={label}
	class={cn(
		'flex shrink-0 snap-x snap-proximity items-center gap-2 overflow-x-auto no-scrollbar py-1 scroll-px-4',
		bleed && '-mx-4 px-4 sm:mx-0 sm:px-0',
		// On TV: room on every side for the ring, which a scrolling row would otherwise cut off, and no
		// snapping, which pulled the strip back and left the focused pill half off the screen.
		'tv-tight tv:snap-none tv:-mx-1.5 tv:px-1.5 tv:pt-1.5',
		className
	)}
	data-ui="chip-strip"
	{...rest}
>
	{@render children()}
</svelte:element>
