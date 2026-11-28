<!--
  A button, or a link when given href. Attachments (tv-kit's tvItem) and every attribute pass through.

    <Button variant="primary" href="/rosary" {@attach tvItem({ id: 'rosary' })}><Icon /> Pray</Button>
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
	import { cn, type ClassValue } from '../cn.js';
	import { buttonVariants, type ButtonSize, type ButtonVariant } from './button-variants.js';

	type Props = Omit<HTMLButtonAttributes, 'class' | 'type'> &
		Omit<HTMLAnchorAttributes, 'class' | 'type' | 'href'> & {
			variant?: ButtonVariant;
			size?: ButtonSize;
			block?: boolean;
			href?: string;
			type?: 'button' | 'submit' | 'reset';
			class?: ClassValue;
			ref?: HTMLElement | null;
			children?: Snippet;
		};

	let {
		variant,
		size,
		block,
		href,
		type = 'button',
		class: className,
		ref = $bindable(null),
		children,
		...rest
	}: Props = $props();
	const classes = $derived(cn(buttonVariants({ variant, size, block }), className));
</script>

{#if href !== undefined}
	<a bind:this={ref} {href} class={classes} data-ui="button" {...rest as HTMLAnchorAttributes}>{@render children?.()}</a>
{:else}
	<button bind:this={ref} {type} class={classes} data-ui="button" {...rest as HTMLButtonAttributes}>{@render children?.()}</button>
{/if}
