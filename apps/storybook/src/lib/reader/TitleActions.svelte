<!--
  The title page's choices: "Read to me" (the recording turns the pages), "I'll read" (a grown-up turns them),
  "Watch film" if the book has one, and, when there is a choice, the narrator and the background music.
  On the remote: one area that takes focus on the title page; ▶ from its last button turns to the first page.
-->
<script lang="ts">
	import type { Direction } from '@family/tv-kit';
	import { tvArea, tvItem } from '@family/tv-kit';
	import { Button, SegmentedControl } from '@family/ui';
	import { ChevronRight, Film, Music, Pause, Play } from '@lucide/svelte';
	import type { Reading } from '#lib/server/books.js';
	import { minutes } from '#lib/time.js';

	interface Props {
		playing: boolean;
		readings: Reading[];
		voice: string;
		music?: { label: string };
		musicOn: boolean;
		film?: { href: string; duration: number };
		onToggle: () => void;
		onSelf: () => void;
		onVoice: (id: string) => void;
		onMusic: () => void;
		/** ▶ on the last button turns the page (tv-kit onArrow). */
		rightTurns: (d: Direction) => boolean;
	}
	let { playing, readings, voice, music, musicOn, film, onToggle, onSelf, onVoice, onMusic, rightTurns }: Props = $props();
</script>

<div class="flex flex-col gap-4 tv:gap-3.5" {@attach tvArea({ id: 'title', autofocus: true })}>
	<div class="flex flex-wrap gap-2.5">
		<Button variant="primary" size="lg" class="h-13 px-6 text-[18px] portrait:h-12 tv:h-12" onclick={onToggle} {@attach tvItem({ id: 'read' })}>
			{#if playing}<Pause size={20} aria-hidden="true" /> Pause{:else}<Play size={20} aria-hidden="true" /> Read to me{/if}
		</Button>
		<Button size="lg" class="h-13 px-6 text-[18px] portrait:h-12 tv:h-12" onclick={onSelf} {@attach tvItem({ id: 'self', onArrow: rightTurns })}>
			I’ll read <ChevronRight size={20} aria-hidden="true" />
		</Button>
		{#if film}
			<Button size="lg" href={film.href} class="h-13 px-6 text-[18px] portrait:h-12 tv:h-12" {@attach tvItem({ id: 'film', onArrow: rightTurns })}>
				<Film size={19} aria-hidden="true" /> Watch film <span class="text-[0.85em] font-normal text-faint">{minutes(film.duration)}</span>
			</Button>
		{/if}
	</div>

	{#if readings.length > 1 || music}
		<div class="flex flex-col gap-3 border-t border-rule pt-3.5">
			{#if readings.length > 1}
				<div class="flex flex-wrap items-center gap-x-3 gap-y-2">
					<span class="text-base text-soft italic">Voice</span>
					<SegmentedControl
						value={voice}
						onValueChange={onVoice}
						label="Narrator"
						items={readings.map((r) => ({ value: r.id, label: `${r.label} · ${minutes(r.duration)}` }))}
						itemAttach={(v) => tvItem({ id: `voice-${v}` })}
					/>
				</div>
			{/if}
			{#if music}
				<div class="flex flex-wrap items-center gap-x-3 gap-y-2">
					<span class="text-base text-soft italic">Background music</span>
					<Button size="sm" aria-pressed={musicOn} onclick={onMusic} {@attach tvItem({ id: 'music' })}>
						<Music size={15} aria-hidden="true" />
						{music.label}
					</Button>
				</div>
			{/if}
		</div>
	{/if}
</div>
