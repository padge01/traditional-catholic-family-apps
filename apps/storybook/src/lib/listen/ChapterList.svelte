<!-- An audiobook's chapters (a tv-kit dialog, a history entry; dark like the player around it). -->
<script lang="ts">
	import { closeOverlay, TvDialog, tvItem } from '@family/tv-kit';
	import { Badge, Button, cn } from '@family/ui';
	import { RotateCcw } from '@lucide/svelte';
	import { nightButton } from '#lib/night.js';
	import type { ListenBook } from '#lib/server/listen.js';
	import { minutes } from '#lib/time.js';

	interface Props {
		book: ListenBook;
		current: number;
		onChoose: (idx: number) => void;
	}
	let { book, current, onChoose }: Props = $props();
</script>

<TvDialog id="chapters" label="Choose a chapter">
	<div class="mb-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-night-ink/20 pb-2.5">
		<div>
			<h2 class="m-0 text-[21px] leading-tight font-semibold text-night-ink">{book.title}</h2>
			<p class="m-0 mt-0.5 text-[15px] text-night-soft">{book.chapters.length} chapters · {minutes(book.totalDuration)}</p>
		</div>
		<div class="flex gap-2">
			<Button class={nightButton} onclick={() => onChoose(0)} {@attach tvItem({ id: 'first' })}>
				<RotateCcw size={15} aria-hidden="true" /><span>Start Ch. 1</span>
			</Button>
			<Button class={nightButton} onclick={() => closeOverlay()} {@attach tvItem({ id: 'close' })}>Close</Button>
		</div>
	</div>
	<ol class="m-0 flex max-h-[min(62dvh,520px)] list-none flex-col gap-2 overflow-y-auto px-2.5 pt-2 pb-2.5" data-tv-scroll>
		{#each book.chapters as ch, idx (ch.id)}
			<li>
				<button
					type="button"
					class={cn(
						'grid min-h-12 w-full cursor-pointer scroll-m-3.5 grid-cols-[auto_1fr_auto] items-center gap-3 rounded-xl border-[1.5px] border-night-ink/20 bg-white/3 px-3.5 py-2.5 text-left text-[16.5px] leading-tight font-medium text-night-ink transition-colors hover:bg-white/8',
						idx === current && 'border-night-ink bg-night-ink/10 font-semibold'
					)}
					aria-current={idx === current ? 'true' : undefined}
					onclick={() => onChoose(idx)}
					{@attach tvItem({ id: ch.id })}
				>
					<span class="font-semibold whitespace-nowrap text-[#e6dccb] tabular-nums">Ch. {ch.number}</span>
					<span class="min-w-0 truncate">{ch.title}</span>
					{#if idx === current}
						<Badge size="md" class="border-night-ink/70 bg-night-ink/15 font-semibold text-night-ink">✓ Playing</Badge>
					{:else}
						<span class="text-[15px] whitespace-nowrap text-night-soft">{minutes(ch.duration)}</span>
					{/if}
				</button>
			</li>
		{/each}
	</ol>
</TvDialog>
