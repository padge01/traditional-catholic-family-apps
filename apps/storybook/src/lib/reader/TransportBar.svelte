<!--
  The reader's audio transport, at the foot: turn back, read to me / pause, where you are, background music,
  turn on. On the TV there is nothing to aim at: just the page count and a thin line of progress.
-->
<script lang="ts">
	import { Button } from '@family/ui';
	import { ChevronLeft, ChevronRight, Music, Pause, Play } from '@lucide/svelte';

	interface Props {
		title: string;
		/** The slide shown; `count` is The End. */
		at: number;
		count: number;
		ready: boolean;
		playing: boolean;
		music?: { label: string };
		musicOn: boolean;
		tv: boolean;
		onPrev: () => void;
		onNext: () => void;
		onToggle: () => void;
		onMusic: () => void;
	}
	let { title, at, count, ready, playing, music, musicOn, tv, onPrev, onNext, onToggle, onMusic }: Props = $props();
	const where = $derived(at === 0 ? 'Title page' : at >= count ? 'The end' : `Page ${at} of ${count - 1}`);
	const short = $derived(at === 0 ? 'Title' : at >= count ? 'The end' : `${at} / ${count - 1}`);
	const frac = $derived(count ? Math.min(1, at / count) : 0);
</script>

{#if tv}
	<div class="pointer-events-none fixed inset-x-0 bottom-0 z-10" aria-live="polite">
		<span class="absolute right-5 bottom-3 text-lg text-soft">{#if ready}{where}{/if}</span>
		<span class="block h-[3px] bg-rule"><span class="block h-full bg-gold transition-[width] duration-300 ease-paper" style:width="{frac * 100}%"></span></span>
	</div>
{:else}
	<footer class="relative shrink-0 border-t border-rule bg-page/85 backdrop-blur-md safe-bottom">
		<span class="absolute inset-x-0 -top-px block h-0.5" aria-hidden="true">
			<span class="block h-full bg-gold transition-[width] duration-300 ease-paper" style:width="{frac * 100}%"></span>
		</span>
		<div class="mx-auto flex h-15 max-w-[1500px] items-center gap-2 px-3 sm:gap-3 sm:px-5 md:px-[clamp(20px,4vw,64px)]">
			<Button variant="icon" size="icon" class="size-10" onclick={onPrev} disabled={at === 0} aria-label="Previous page">
				<ChevronLeft size={22} aria-hidden="true" />
			</Button>
			<Button
				variant={playing ? 'secondary' : 'primary'}
				size="sm"
				class="h-10 w-10 px-0 sm:w-auto sm:px-4 sm:text-[15.5px]"
				onclick={onToggle}
				aria-label={playing ? 'Pause' : 'Read to me'}
			>
				{#if playing}<Pause size={18} aria-hidden="true" />{:else}<Play size={18} aria-hidden="true" />{/if}
				<span class="hidden sm:inline">{playing ? 'Pause' : 'Read to me'}</span>
			</Button>

			<div class="flex min-w-0 flex-1 items-baseline justify-center gap-3 sm:justify-start" aria-live="polite">
				<span class="hidden min-w-0 truncate font-sc text-[16.5px] tracking-[0.03em] text-soft md:inline">{title}</span>
				{#if ready}
					<span class="text-[15.5px] whitespace-nowrap text-faint tabular-nums"><span class="sm:hidden">{short}</span><span class="hidden sm:inline">{where}</span></span>
				{/if}
			</div>

			{#if music}
				<Button variant="icon" size="icon" class="size-10 aria-pressed:border-gold aria-pressed:bg-surface aria-pressed:text-ink lg:w-auto lg:px-3.5" aria-pressed={musicOn} onclick={onMusic} aria-label={`Background music: ${music.label}`}>
					<Music size={18} aria-hidden="true" /><span class="hidden lg:inline">Music</span>
				</Button>
			{/if}
			<Button variant="icon" size="icon" class="size-10" onclick={onNext} disabled={at >= count} aria-label="Next page">
				<ChevronRight size={22} aria-hidden="true" />
			</Button>
		</div>
	</footer>
{/if}
