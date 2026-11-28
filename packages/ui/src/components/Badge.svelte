<!-- A small semantic pill: a rank, a Holy Day, a colour of the day. -->
<script lang="ts" module>
	import { tv, type VariantProps } from 'tailwind-variants';
	export const badgeVariants = tv({
		base: 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border font-serif font-medium leading-none',
		variants: {
			variant: {
				default: 'border-rule bg-well text-soft',
				gold: 'border-gold/45 bg-gold/12 text-gold',
				rubric: 'border-rubric/40 bg-rubric/10 text-rubric',
				outline: 'border-rule bg-transparent text-soft'
			},
			size: {
				sm: 'h-6 px-2.5 text-[12.5px]',
				md: 'h-7 px-3 text-[13.5px]'
			}
		},
		defaultVariants: { variant: 'default', size: 'sm' }
	});
	export type BadgeVariant = VariantProps<typeof badgeVariants>['variant'];
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn, type ClassValue } from '../cn.js';

	interface Props {
		variant?: BadgeVariant;
		size?: 'sm' | 'md';
		/** A colour dot before the words (the liturgical colour). */
		dot?: string;
		class?: ClassValue;
		children?: Snippet;
		[key: string]: unknown;
	}
	let { variant, size, dot, class: className, children, ...rest }: Props = $props();
</script>

<span class={cn(badgeVariants({ variant, size }), className)} data-ui="badge" {...rest}>
	{#if dot}<span class="size-2 shrink-0 rounded-full ring-1 ring-black/10" style:background={dot} aria-hidden="true"></span>{/if}
	{@render children?.()}
</span>
