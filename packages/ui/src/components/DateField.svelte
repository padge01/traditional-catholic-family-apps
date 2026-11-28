<!-- A date typed in segments (bits-ui DateField), as an ISO yyyy-mm-dd string. -->
<script lang="ts">
	import { DateField } from 'bits-ui';
	import { parseDate, type CalendarDate } from '@internationalized/date';
	import { cn, type ClassValue } from '../cn.js';

	interface Props {
		value: string;
		onValueChange?: (value: string) => void;
		label: string;
		class?: ClassValue;
	}
	let { value = $bindable(), onValueChange, label, class: className }: Props = $props();

	function toDate(iso: string): CalendarDate | undefined {
		try {
			return parseDate(iso);
		} catch {
			return undefined;
		}
	}
</script>

<DateField.Root
	bind:value={() => toDate(value), (v) => {
		if (!v) return;
		value = v.toString();
		onValueChange?.(value);
	}}
	locale="en-US"
>
	<div class="flex flex-col gap-1.5">
		<DateField.Label class="font-serif text-[15px] text-soft">{label}</DateField.Label>
		<DateField.Input
			class={cn(
				'flex h-11 w-full items-center gap-0.5 rounded-xl border border-rule bg-surface px-3.5 font-serif text-[16px] text-ink focus-within:border-gold',
				className
			)}
			data-ui="date-field"
		>
			{#snippet children({ segments })}
				{#each segments as { part, value: v }, i (i)}
					{#if part === 'literal'}
						<DateField.Segment {part} class="px-0.5 text-faint">{v}</DateField.Segment>
					{:else}
						<DateField.Segment {part} class="rounded-md px-1 py-0.5 tabular-nums outline-none focus:bg-gold focus:text-on-gold aria-[valuetext=Empty]:text-faint">{v}</DateField.Segment>
					{/if}
				{/each}
			{/snippet}
		</DateField.Input>
	</div>
</DateField.Root>
