<!--
  A segmented switch (bits-ui ToggleGroup, single): Rosary mysteries, Calendar Month / Wheel.
  One solid gold indicator on the chosen segment, never a second tick. bits-ui's own arrow-key roving
  is off, so tv-kit's spatial navigation stays the one thing that moves focus on the remote.

    <SegmentedControl bind:value items={[{ value: 'month', label: 'Month', icon: CalendarDays }]}
      label="Calendar view" itemAttach={(v) => tvItem({ id: v })} {@attach tvArea({ id: 'views' })} />
-->
<script lang="ts" generics="T extends string">
	import { ToggleGroup } from 'bits-ui';
	import type { Component } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { tv } from 'tailwind-variants';
	import { cn, type ClassValue } from '../cn.js';

	interface Item {
		value: T;
		label: string;
		icon?: Component<{ size?: number | string; 'aria-hidden'?: boolean | 'true' }>;
	}
	interface Props {
		value: T;
		onValueChange?: (value: T) => void;
		items: Item[];
		/** What the choice is, for screen readers. */
		label: string;
		size?: 'sm' | 'md';
		block?: boolean;
		class?: ClassValue;
		itemClass?: ClassValue;
		/** An attachment for each segment, e.g. tv-kit's tvItem. */
		itemAttach?: (value: T) => Attachment<HTMLElement> | undefined;
		/** Extra attributes for each segment (e.g. data-tv-preferred on the chosen one). */
		itemProps?: (value: T) => Record<string, unknown>;
		[key: string | symbol]: unknown;
	}
	let {
		value = $bindable(),
		onValueChange,
		items,
		label,
		size = 'md',
		block = false,
		class: className,
		itemClass,
		itemAttach,
		itemProps,
		...rest
	}: Props = $props();

	const seg = tv({
		slots: {
			root: [
				'tv-tight inline-flex max-w-full items-center gap-1 rounded-full border border-rule bg-surface p-1 tv:gap-1.5',
				'[--tv-selected-bg:var(--gold)] [--tv-selected-fg:#17120c]'
			],
			item: [
				'no-tv-tick inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap leading-none select-none',
				'rounded-full border border-transparent font-serif font-medium text-soft cursor-pointer',
				'transition-[color,background-color,box-shadow] duration-150 ease-paper hover:text-ink',
				'data-[state=on]:border-gold data-[state=on]:bg-gold data-[state=on]:font-semibold data-[state=on]:text-on-gold data-[state=on]:shadow-gold',
				'[&_svg]:shrink-0'
			]
		},
		variants: {
			size: {
				sm: { item: 'h-8 px-3 text-[14px] pointer-coarse:h-9' },
				md: { item: 'h-9 px-4 text-[15px] pointer-coarse:h-10' }
			},
			block: { true: { root: 'flex w-full', item: 'flex-1' } }
		}
	});
	const s = $derived(seg({ size, block }));
</script>

<ToggleGroup.Root
	type="single"
	rovingFocus={false}
	aria-label={label}
	bind:value={() => value, (v) => {
		// A tap on the chosen segment would clear it: a segmented switch always has one chosen.
		if (!v || v === value) return;
		value = v as T;
		onValueChange?.(v as T);
	}}
	class={cn(s.root(), className)}
	data-ui="segmented"
	{...rest}
>
	{#each items as it (it.value)}
		<ToggleGroup.Item value={it.value} class={cn(s.item(), itemClass)} data-ui="segment" {...itemProps?.(it.value)} {@attach itemAttach?.(it.value)}>
			{#if it.icon}<it.icon size={size === 'sm' ? 15 : 16} aria-hidden="true" />{/if}
			<span>{it.label}</span>
		</ToggleGroup.Item>
	{/each}
</ToggleGroup.Root>
