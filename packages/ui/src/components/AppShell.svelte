<!--
  The application frame: a fixed-height non-bouncing top bar, one dedicated scroll region (with a
  stable scrollbar gutter so switching between short and tall pages never shifts the header), and
  an optional bottom navigation bar on phones. On print, collapses to normal document flow.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn, type ClassValue } from '../cn.js';

	interface Props {
		header: Snippet;
		footer?: Snippet;
		children: Snippet;
		tv?: boolean;
		scrollRef?: HTMLElement | null;
		class?: ClassValue;
		style?: string;
		[key: string | symbol]: unknown;
	}

	let {
		header,
		footer,
		children,
		tv = false,
		scrollRef = $bindable<HTMLElement | null>(null),
		class: className,
		style,
		...rest
	}: Props = $props();
</script>

<div
	class={cn(
		'flex h-dvh flex-col overflow-hidden bg-page font-serif text-ink print:h-auto print:overflow-visible print:bg-none',
		tv && 'tv cursor-none',
		className
	)}
	{style}
	data-ui="app-shell"
	{...rest}
>
	<div class="shrink-0 print:hidden">
		{@render header()}
	</div>

	<div
		bind:this={scrollRef}
		class={cn(
			'min-h-0 flex-1 overscroll-y-contain print:overflow-visible',
			// On TV the page scrolls with the remote's focus (tv-kit), with no scrollbar to look at.
			tv ? 'overflow-y-auto no-scrollbar' : 'overflow-y-auto [scrollbar-gutter:stable]'
		)}
	>
		{@render children()}
	</div>

	{#if footer && !tv}
		<div class="shrink-0 print:hidden">
			{@render footer()}
		</div>
	{/if}
</div>
