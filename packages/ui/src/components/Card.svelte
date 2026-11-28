<!-- A paper card: a framed surface for a callout, a preview or a group of actions. -->
<script lang="ts" module>
	import { tv, type VariantProps } from 'tailwind-variants';
	export const cardVariants = tv({
		base: 'rounded-2xl border font-serif',
		variants: {
			tone: {
				surface: 'border-rule bg-surface/80',
				well: 'border-rule bg-well/70',
				gold: 'border-gold/35 bg-gold/8',
				plain: 'border-transparent bg-transparent'
			},
			pad: { none: '', sm: 'p-3', md: 'p-4', lg: 'p-5' }
		},
		defaultVariants: { tone: 'surface', pad: 'md' }
	});
	export type CardTone = VariantProps<typeof cardVariants>['tone'];
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn, type ClassValue } from '../cn.js';

	interface Props {
		tone?: CardTone;
		pad?: 'none' | 'sm' | 'md' | 'lg';
		as?: string;
		class?: ClassValue;
		children: Snippet;
		[key: string | symbol]: unknown;
	}
	let { tone, pad, as = 'div', class: className, children, ...rest }: Props = $props();
</script>

<svelte:element this={as} class={cn(cardVariants({ tone, pad }), className)} data-ui="card" {...rest}>
	{@render children()}
</svelte:element>
