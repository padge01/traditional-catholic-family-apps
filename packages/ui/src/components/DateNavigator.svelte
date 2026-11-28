<!--
  A rock-solid three-zone date bar: ‹ on the left; the date over the season (with the day's colour) in
  the middle, on two clean lines with no dangling separators; Today and › on the right. Every control
  is shrink-0 and centred inside its border.
-->
<script lang="ts">
	import { ChevronLeft, ChevronRight } from '@lucide/svelte';
	import type { Attachment } from 'svelte/attachments';
	import { cn, type ClassValue } from '../cn.js';
	import Button from './Button.svelte';

	interface Props {
		/** The full date ("Thursday, November 26, 2026"), from 640px up. */
		label: string;
		/** The compact date ("Thu, Nov 26, 2026") on a phone. */
		shortLabel?: string;
		/** The second line: the season. */
		season?: string;
		/** The day's liturgical colour: a dot and its name. */
		color?: { accent: string; name: string };
		showToday?: boolean;
		onPrev: () => void;
		onNext: () => void;
		onToday?: () => void;
		prevAttach?: Attachment<HTMLElement>;
		nextAttach?: Attachment<HTMLElement>;
		todayAttach?: Attachment<HTMLElement>;
		class?: ClassValue;
		[key: string | symbol]: unknown;
	}
	let {
		label,
		shortLabel,
		season,
		color,
		showToday = false,
		onPrev,
		onNext,
		onToday,
		prevAttach,
		nextAttach,
		todayAttach,
		class: className,
		...rest
	}: Props = $props();
</script>

<div
	class={cn('grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-full border border-rule bg-surface/75 p-1 shadow-[0_1px_0_rgb(255_255_255/0.04)_inset]', className)}
	data-ui="date-navigator"
	{...rest}
>
	<Button variant="icon" size="icon" class="border-transparent" onclick={onPrev} aria-label="Previous day" {@attach prevAttach}>
		<ChevronLeft size={18} aria-hidden="true" />
	</Button>

	<p class="m-0 flex min-w-0 flex-col items-center justify-center gap-1 text-center" aria-live="polite">
		<span class="max-w-full truncate font-serif text-[15px] leading-none font-semibold text-ink">
			{#if shortLabel}<span class="sm:hidden">{shortLabel}</span><span class="hidden sm:inline">{label}</span>{:else}{label}{/if}
		</span>
		{#if season || color}
			<span class="flex max-w-full min-w-0 items-center justify-center gap-2 font-serif text-[12.5px] leading-none text-faint">
				{#if season}<span class="min-w-0 truncate italic">{season}</span>{/if}
				{#if color}
					<span class="inline-flex shrink-0 items-center gap-1">
						<span class="size-2 rounded-full ring-1 ring-black/10" style:background={color.accent} aria-hidden="true"></span>
						<span>{color.name}</span>
					</span>
				{/if}
			</span>
		{/if}
	</p>

	<div class="flex shrink-0 items-center gap-1">
		{#if showToday}
			<Button variant="outline" size="xs" class="px-3" onclick={onToday} {@attach todayAttach}>Today</Button>
		{/if}
		<Button variant="icon" size="icon" class="border-transparent" onclick={onNext} aria-label="Next day" {@attach nextAttach}>
			<ChevronRight size={18} aria-hidden="true" />
		</Button>
	</div>
</div>
