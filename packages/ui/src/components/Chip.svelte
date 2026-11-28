<!-- A pill in a ChipStrip: a link (href) or a button. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn, type ClassValue } from '../cn.js';

	interface Props {
		href?: string;
		active?: boolean;
		class?: ClassValue;
		children: Snippet;
		[key: string | symbol]: unknown;
	}
	let { href, active = false, class: className, children, ...rest }: Props = $props();
	const classes = $derived(
		cn(
			'inline-flex h-9 shrink-0 snap-start items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 font-serif text-[14.5px] leading-none no-underline select-none',
			'transition-colors duration-150 ease-paper cursor-pointer',
			active ? 'border-gold bg-gold text-on-gold font-semibold' : 'border-rule bg-surface text-soft hover:border-gold hover:text-ink',
			className
		)
	);
</script>

{#if href !== undefined}
	<a {href} class={classes} data-ui="chip" {...rest}>{@render children()}</a>
{:else}
	<button type="button" class={classes} data-ui="chip" {...rest}>{@render children()}</button>
{/if}
