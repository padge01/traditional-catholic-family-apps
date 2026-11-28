<!--
  Listen & Rest's transport (media-chrome, whose controller is also the remote's 'player' area): what is
  playing, the timeline, and the controls (chapters, ±15 s, play, art, sleep). The controls fade on the TV
  while it plays; faded, they are inert and the player itself holds focus (OK plays or pauses).
-->
<script lang="ts">
	import { tvItem, tvMedia } from '@family/tv-kit';
	import { Button, cn } from '@family/ui';
	import { ArrowLeft, Clock, Image as ImageIcon, ListMusic, RotateCcw, SkipBack, SkipForward, Sparkles } from '@lucide/svelte';
	import { mediaButton, mediaPlayButton, mediaVars, nightButton, quietFocus } from '#lib/night.js';
	import { clock } from '#lib/time.js';
	import type { ListenSession } from './session.svelte.js';

	interface Props {
		session: ListenSession;
		onBack: () => void;
		onChapters: () => void;
	}
	let { session: s, onBack, onChapters }: Props = $props();
	const book = $derived(s.book!);
	const chapter = $derived(s.chapter!);
	const btn = cn(nightButton, 'max-md:px-3 max-md:[&>span]:hidden');
</script>

<media-controller audio nohotkeys class={cn('mx-auto block w-full max-w-[980px] flex-none bg-transparent', mediaVars, quietFocus)} {@attach tvMedia({ id: 'player', autofocus: true })}>
	<audio slot="media" bind:this={s.audio} preload="metadata" {...s.events}></audio>

	<div
		data-hud
		noautohide
		inert={!s.hudVisible}
		class={[
			'flex flex-col gap-2 rounded-2xl border-[1.5px] border-night-ink/25 bg-[rgb(24_19_14/0.92)] px-3 py-3 shadow-[0_18px_48px_rgb(0_0_0/0.55)] md:px-4',
			!s.hudVisible && 'opacity-15 transition-opacity duration-500'
		]}
	>
		<div class="flex items-center gap-3">
			<Button class={cn(nightButton, 'flex-none')} onclick={onBack} {@attach tvItem({ id: 'close' })}>
				<ArrowLeft size={18} aria-hidden="true" /><span>Back</span>
			</Button>
			<div class="min-w-0 flex-1">
				<strong class="block truncate text-lg leading-tight font-semibold text-night-ink">{book.title}</strong>
				<span class="block truncate text-[15px] text-night-soft italic">
					{#if s.multi}Chapter {s.chapterIdx + 1} of {book.chapters.length} · {chapter.title}{:else}{book.subtitle}{/if}
				</span>
			</div>
			<media-time-display showduration class="flex-none bg-transparent p-0 text-[#e6dccb] tabular-nums"></media-time-display>
		</div>

		<div class="px-1 py-0.5">
			<!-- Not a remote stop: ±15 s seek on the TV. A mouse, touch or Tab still uses it. -->
			<media-time-range aria-label="Audio timeline" class="h-6.5 w-full rounded-full bg-transparent px-1.5"></media-time-range>
		</div>

		{#if s.problem}<p class="m-0 rounded-lg border-l-4 border-night-ink bg-white/8 px-3.5 py-2 font-semibold text-night-ink" role="alert">{s.problem}</p>{/if}

		<media-control-bar class="flex w-full flex-wrap items-center justify-center gap-2 bg-transparent p-1 md:flex-nowrap">
			<Button class={btn} onclick={() => s.step(-1)} aria-label={s.multi ? 'Previous chapter' : 'Previous'} {@attach tvItem({ id: 'prev' })}>
				<SkipBack size={17} aria-hidden="true" /><span>{s.multi ? 'Prev ch.' : 'Prev'}</span>
			</Button>
			<media-seek-backward-button seekoffset="15" notooltip class={mediaButton} {@attach tvItem({ id: 'rew' })}></media-seek-backward-button>
			<media-play-button notooltip data-tv-preferred class={cn(mediaButton, mediaPlayButton)} {@attach tvItem({ id: 'play' })}></media-play-button>
			<media-seek-forward-button seekoffset="15" notooltip class={mediaButton} {@attach tvItem({ id: 'fwd' })}></media-seek-forward-button>
			<Button class={btn} onclick={() => s.step(1)} aria-label={s.multi ? 'Next chapter' : 'Next'} {@attach tvItem({ id: 'next' })}>
				<SkipForward size={17} aria-hidden="true" /><span>{s.multi ? 'Next ch.' : 'Next'}</span>
			</Button>
			<Button class={cn(nightButton, 'w-11 px-0')} onclick={s.restart} aria-label="Restart" {@attach tvItem({ id: 'restart' })}>
				<RotateCcw size={16} aria-hidden="true" />
			</Button>
			{#if s.multi}
				<Button class={btn} onclick={onChapters} {@attach tvItem({ id: 'chapters' })}>
					<ListMusic size={17} aria-hidden="true" /><span>Chapters</span>
				</Button>
			{/if}
			<Button class={btn} onclick={s.cycleArt} aria-label="Pictures: {s.artLabel}" {@attach tvItem({ id: 'art' })}>
				{#if s.artMode === 'candle'}<Sparkles size={16} aria-hidden="true" />{:else}<ImageIcon size={16} aria-hidden="true" />{/if}
				<span>{s.artLabel}</span>
			</Button>
			<Button
				class={cn(nightButton, 'tabular-nums aria-pressed:border-night-ink aria-pressed:bg-night-ink/15')}
				aria-pressed={Boolean(s.sleepEndsAt)}
				aria-label={s.sleepEndsAt ? `Sleep timer: ${Math.ceil(s.sleepLeft / 60)} minutes left. Press for longer or off.` : 'Sleep timer: off'}
				onclick={s.cycleSleep}
				{@attach tvItem({ id: 'sleep' })}
			>
				<Clock size={16} aria-hidden="true" />
				<span>{s.sleepEndsAt ? `Sleep ${clock(s.sleepLeft)}` : 'Sleep'}</span>
			</Button>
		</media-control-bar>
	</div>
</media-controller>
