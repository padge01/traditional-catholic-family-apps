<!--
  One consistent page container for every route: identical horizontal padding, max-width, and top
  baseline across Today, Rosary, Prayers, Calendar, Jesse Tree, Stations, and Record so headings
  never jump vertically when moving between pages.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn, type ClassValue } from '../cn.js';

	interface Props {
		children: Snippet;
		narrow?: boolean;
		class?: ClassValue;
		[key: string | symbol]: unknown;
	}

	let { children, narrow = false, class: className, ...rest }: Props = $props();
</script>

<main
	class={cn(
		'mx-auto flex w-full flex-col gap-4 px-4 pt-4 pb-8 sm:px-6 lg:px-[clamp(20px,4vw,48px)] lg:pt-6 lg:pb-10',
		narrow ? 'max-w-[760px]' : 'max-w-[1260px]',
		// On TV a page is at least the screen and grows with what it holds (the shell scrolls it with the
		// remote's focus); the room at its foot keeps the last row's focus ring on screen.
		'tv:min-h-full tv:max-w-none tv:gap-2.5 tv:px-9.5 tv:pt-2.5 tv:pb-6',
		'print:max-w-none print:p-0',
		className
	)}
	data-ui="page"
	{...rest}
>
	{@render children()}
</main>
