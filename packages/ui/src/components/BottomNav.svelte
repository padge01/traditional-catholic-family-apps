<!--
  The phone's tab bar: fixed to the foot, frosted, above the home indicator. Hidden from 768px up
  (and never rendered on TV, where the top bar and the remote do this job).
-->
<script lang="ts">
	import type { Component } from 'svelte';
	import { cn, type ClassValue } from '../cn.js';

	export interface BottomNavItem {
		id: string;
		href: string;
		label: string;
		icon: Component<{ size?: number | string; strokeWidth?: number | string; 'aria-hidden'?: boolean | 'true' }>;
		active?: boolean;
	}
	interface Props {
		items: BottomNavItem[];
		label?: string;
		class?: ClassValue;
		[key: string | symbol]: unknown;
	}
	let { items, label = 'Sections', class: className, ...rest }: Props = $props();
</script>

<nav
	aria-label={label}
	class={cn(
		'w-full border-t border-rule bg-page/95 backdrop-blur-md backdrop-saturate-150 safe-bottom md:hidden print:hidden',
		className
	)}
	data-ui="bottom-nav"
	{...rest}
>
	<ul class="mx-auto grid max-w-xl" style:grid-template-columns="repeat({items.length}, minmax(0, 1fr))">
		{#each items as it (it.id)}
			<li class="flex">
				<a
					href={it.href}
					aria-current={it.active ? 'page' : undefined}
					class="group flex h-14 flex-1 flex-col items-center justify-center gap-1 text-faint no-underline select-none aria-[current=page]:text-ink"
				>
					<span
						class="grid h-7 w-12 place-items-center rounded-full transition-colors duration-200 ease-paper group-aria-[current=page]:bg-gold/18 group-aria-[current=page]:text-gold"
					>
						<it.icon size={20} strokeWidth={it.active ? 2.1 : 1.8} aria-hidden="true" />
					</span>
					<span class="font-serif text-[11px] leading-none font-medium tracking-[0.01em] whitespace-nowrap group-aria-[current=page]:font-semibold">{it.label}</span>
				</a>
			</li>
		{/each}
	</ul>
</nav>
