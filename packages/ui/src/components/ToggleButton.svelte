<!--
  A pressed / not-pressed button (bits-ui Toggle): EN·LA, the evening paper, a family recording.
-->
<script lang="ts">
	import { Toggle } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import { cn, type ClassValue } from '../cn.js';
	import { buttonVariants, type ButtonSize, type ButtonVariant } from './button-variants.js';

	interface Props {
		pressed?: boolean;
		onPressedChange?: (pressed: boolean) => void;
		variant?: ButtonVariant;
		size?: ButtonSize;
		class?: ClassValue;
		disabled?: boolean;
		children?: Snippet;
		[key: string | symbol]: unknown;
	}
	let { pressed = $bindable(false), onPressedChange, variant = 'icon', size = 'sm', class: className, children, ...rest }: Props = $props();
</script>

<Toggle.Root
	bind:pressed={() => pressed, (v) => {
		pressed = v;
		onPressedChange?.(v);
	}}
	class={cn(buttonVariants({ variant, size }), 'data-[state=on]:border-gold data-[state=on]:bg-surface data-[state=on]:text-ink', className)}
	data-ui="toggle"
	{...rest}
>
	{@render children?.()}
</Toggle.Root>
