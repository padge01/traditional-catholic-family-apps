<!-- A single choice from a list (bits-ui Select), styled as a pill trigger with a paper popover. -->
<script lang="ts">
	import { Select } from 'bits-ui';
	import { Check, ChevronsUpDown } from '@lucide/svelte';
	import { cn, type ClassValue } from '../cn.js';

	interface Props {
		value: string;
		onValueChange?: (value: string) => void;
		items: { value: string; label: string }[];
		label: string;
		placeholder?: string;
		class?: ClassValue;
	}
	let { value = $bindable(), onValueChange, items, label, placeholder = 'Choose…', class: className }: Props = $props();
	const selected = $derived(items.find((i) => i.value === value)?.label);
</script>

<Select.Root
	type="single"
	{items}
	bind:value={() => value, (v) => {
		value = v;
		onValueChange?.(v);
	}}
>
	<Select.Trigger
		aria-label={label}
		class={cn(
			'inline-flex h-11 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-xl border border-rule bg-surface px-3.5 text-left font-serif text-[16px] text-ink transition-colors hover:border-gold data-[state=open]:border-gold',
			className
		)}
		data-ui="select"
	>
		<span class={cn('min-w-0 truncate', !selected && 'text-faint')}>{selected ?? placeholder}</span>
		<ChevronsUpDown size={16} class="shrink-0 text-faint" aria-hidden="true" />
	</Select.Trigger>
	<Select.Portal>
		<Select.Content
			sideOffset={6}
			class="z-50 max-h-[min(360px,var(--bits-select-content-available-height))] w-(--bits-select-anchor-width) min-w-56 overflow-hidden rounded-xl border border-rule bg-surface p-1 font-serif text-ink shadow-paper animate-pop"
		>
			<Select.Viewport class="max-h-[inherit]">
				{#each items as it (it.value)}
					<Select.Item
						value={it.value}
						label={it.label}
						class="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-[15px] leading-snug outline-none select-none data-highlighted:bg-well data-[selected]:font-semibold"
					>
						{#snippet children({ selected: isSelected })}
							<span class="min-w-0 flex-1">{it.label}</span>
							{#if isSelected}<Check size={16} class="shrink-0 text-gold" aria-hidden="true" />{/if}
						{/snippet}
					</Select.Item>
				{/each}
			</Select.Viewport>
		</Select.Content>
	</Select.Portal>
</Select.Root>
