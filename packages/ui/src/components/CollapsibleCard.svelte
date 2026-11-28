<!--
  A card that opens and closes (bits-ui Collapsible): Today's Mass Collect, the Seasonal Hymn.
-->
<script lang="ts">
	import { Collapsible } from 'bits-ui';
	import { ChevronDown } from '@lucide/svelte';
	import type { Component, Snippet } from 'svelte';
	import { slide } from 'svelte/transition';
	import { cn, type ClassValue } from '../cn.js';

	interface Props {
		title: string;
		/** A small label above the title. */
		eyebrow?: string;
		/** Quiet words after the title, e.g. "(Collect)". */
		hint?: string;
		icon?: Component<{ size?: number | string; class?: string; 'aria-hidden'?: boolean | 'true' }>;
		open?: boolean;
		class?: ClassValue;
		contentClass?: ClassValue;
		children: Snippet;
		[key: string | symbol]: unknown;
	}
	let { title, eyebrow, hint, icon: Icon, open = $bindable(false), class: className, contentClass, children, ...rest }: Props = $props();
</script>

<Collapsible.Root bind:open class={cn('group/cc overflow-hidden rounded-2xl border border-rule bg-surface/80', className)} data-ui="collapsible">
	<Collapsible.Trigger
		class="flex min-h-13 w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left font-serif text-ink transition-colors hover:bg-well/60"
		{...rest}
	>
		{#if Icon}
			<span class="grid size-8 shrink-0 place-items-center rounded-full bg-gold/12 text-gold"><Icon size={16} aria-hidden="true" /></span>
		{/if}
		<span class="flex min-w-0 flex-1 flex-col gap-0.5">
			{#if eyebrow}<span class="font-sc text-[12.5px] leading-none tracking-[0.06em] text-faint">{eyebrow}</span>{/if}
			<span class="text-[16px] leading-snug font-semibold">
				{title}{#if hint}<span class="ml-1.5 font-normal text-faint">{hint}</span>{/if}
			</span>
		</span>
		<ChevronDown size={18} aria-hidden="true" class="shrink-0 text-faint transition-transform duration-200 group-data-[state=open]/cc:rotate-180" />
	</Collapsible.Trigger>
	<Collapsible.Content forceMount>
		{#snippet child({ props, open: isOpen })}
			{#if isOpen}
				<div {...props} transition:slide={{ duration: 200 }}>
					<div class={cn('border-t border-rule px-4 pt-3 pb-4', contentClass)}>
						{@render children()}
					</div>
				</div>
			{/if}
		{/snippet}
	</Collapsible.Content>
</Collapsible.Root>
