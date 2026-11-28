<!--
  The film room's control bar (media-chrome parts and @family/ui buttons). It hides itself while the film
  plays; hidden, it is inert, so OK can never press something unseen.
-->
<script lang="ts">
	import { tvItem } from '@family/tv-kit';
	import { Button, cn } from '@family/ui';
	import { ArrowLeft, RotateCcw } from '@lucide/svelte';
	import { mediaButton, mediaPlayButton, nightButton } from '#lib/night.js';

	interface Props {
		title: string;
		visible: boolean;
		captions: boolean;
		backHref: string;
		onRestart: () => void;
		onBack: (e: Event) => void;
	}
	let { title, visible, captions, backHref, onRestart, onBack }: Props = $props();
	const btn = cn(nightButton, 'max-sm:[&>span]:hidden max-sm:px-3');
</script>

<!-- noautohide: this bar hides itself; media-chrome must not fade it while focus is on it. -->
<div
	data-hud
	noautohide
	inert={!visible}
	class={[
		'absolute inset-x-[clamp(10px,3vw,40px)] bottom-[max(16px,env(safe-area-inset-bottom))] z-30 flex flex-col gap-2 rounded-2xl border-[1.5px] border-night-ink/30 bg-[rgb(20_16_12/0.92)] px-3 py-2.5 shadow-[0_18px_48px_rgb(0_0_0/0.65)] transition-[opacity,translate] duration-300 sm:px-4 sm:py-3',
		!visible && 'pointer-events-none translate-y-2.5 opacity-0'
	]}
>
	<div class="flex items-baseline justify-between gap-3">
		<span class="truncate font-sc text-lg leading-tight font-medium tracking-[0.03em] text-night-ink">{title}</span>
		<media-time-display showduration class="flex-none bg-transparent p-0 text-[#e6dccb] tabular-nums"></media-time-display>
	</div>

	<div class="px-1 py-0.5">
		<!-- Not a remote stop: the ±10 s buttons seek on the TV. A mouse, touch or Tab still uses it. -->
		<media-time-range aria-label="Film timeline" class="h-7 w-full rounded-full bg-transparent px-1.5"></media-time-range>
	</div>

	<media-control-bar class="flex w-full items-center justify-center gap-2 bg-transparent p-1 sm:gap-2.5">
		<Button class={btn} onclick={onRestart} aria-label="Restart" {@attach tvItem({ id: 'restart' })}>
			<RotateCcw size={17} aria-hidden="true" /><span>Restart</span>
		</Button>
		<media-seek-backward-button seekoffset="10" notooltip class={mediaButton} {@attach tvItem({ id: 'rew' })}></media-seek-backward-button>
		<media-play-button notooltip data-tv-preferred class={cn(mediaButton, mediaPlayButton)} {@attach tvItem({ id: 'play' })}></media-play-button>
		<media-seek-forward-button seekoffset="10" notooltip class={mediaButton} {@attach tvItem({ id: 'fwd' })}></media-seek-forward-button>
		{#if captions}
			<media-captions-button notooltip class={mediaButton} {@attach tvItem({ id: 'captions' })}></media-captions-button>
		{/if}
		<Button class={cn(btn, 'sm:ml-auto')} href={backHref} onclick={onBack} aria-label="Back to book" {@attach tvItem({ id: 'book' })}>
			<ArrowLeft size={17} aria-hidden="true" /><span>Back to book</span>
		</Button>
	</media-control-bar>
</div>
