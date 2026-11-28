<!-- A single-value slider (bits-ui Slider), e.g. the chant's volume. -->
<script lang="ts">
	import { Slider } from 'bits-ui';
	import { cn, type ClassValue } from '../cn.js';

	interface Props {
		value: number;
		onValueChange?: (value: number) => void;
		min?: number;
		max?: number;
		step?: number;
		label: string;
		class?: ClassValue;
		[key: string | symbol]: unknown;
	}
	let { value = $bindable(), onValueChange, min = 0, max = 100, step = 1, label, class: className, ...rest }: Props = $props();
</script>

<Slider.Root
	type="single"
	bind:value={() => value, (v) => {
		value = v;
		onValueChange?.(v);
	}}
	{min}
	{max}
	{step}
	class={cn('relative flex h-8 w-full touch-none items-center select-none', className)}
	data-ui="slider"
	{...rest}
>
	<span class="relative h-1.5 w-full grow overflow-hidden rounded-full bg-well">
		<Slider.Range class="absolute h-full bg-gold" />
	</span>
	<Slider.Thumb
		index={0}
		aria-label={label}
		class="block size-5 cursor-grab rounded-full border-2 border-gold bg-surface shadow-gold transition-transform hover:scale-110 active:cursor-grabbing focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
	/>
</Slider.Root>
