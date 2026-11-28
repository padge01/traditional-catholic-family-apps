<!-- The TV's reading options (▼ on a story page): a tv-kit sheet, a history entry, so Back closes it. -->
<script lang="ts">
	import { closeOverlay, goHome, TvDialog, tvItem } from '@family/tv-kit';
	import { Button } from '@family/ui';
	import { BookOpen, Library, Moon, Music, Pause, Play } from '@lucide/svelte';
	import { prefs, setEvening } from '#lib/prefs.svelte.js';
	import type { Reading } from '#lib/server/books.js';

	interface Props {
		playing: boolean;
		readings: Reading[];
		voice: string;
		hasMusic: boolean;
		musicOn: boolean;
		onToggle: () => void;
		onVoice: (id: string) => void;
		onMusic: () => void;
		onTitle: () => void;
	}
	let { playing, readings, voice, hasMusic, musicOn, onToggle, onVoice, onMusic, onTitle }: Props = $props();
	const pill = 'h-12 px-5 text-[17px]';
</script>

<TvDialog id="options" label="Reading options" placement="sheet">
	<div class="flex flex-wrap items-center justify-center gap-2.5">
		<Button
			variant="primary"
			class={pill}
			onclick={() => {
				onToggle();
				closeOverlay();
			}}
			{@attach tvItem({ id: 'read' })}
		>
			{#if playing}<Pause size={18} aria-hidden="true" /> Pause{:else}<Play size={18} aria-hidden="true" /> Read to me{/if}
		</Button>
		{#if readings.length > 1}
			<span class="contents" role="radiogroup" aria-label="Narrator">
				{#each readings as r (r.id)}
					<Button class={pill} role="radio" aria-checked={voice === r.id} onclick={() => onVoice(r.id)} {@attach tvItem({ id: `voice-${r.id}` })}>
						{r.label}
					</Button>
				{/each}
			</span>
		{/if}
		{#if hasMusic}
			<Button class={pill} aria-pressed={musicOn} onclick={onMusic} {@attach tvItem({ id: 'music' })}>
				<Music size={17} aria-hidden="true" /> Music
			</Button>
		{/if}
		<Button class={pill} aria-pressed={prefs.evening} onclick={() => setEvening(!prefs.evening)} {@attach tvItem({ id: 'paper' })}>
			<Moon size={17} aria-hidden="true" /> Evening
		</Button>
		<Button
			class={pill}
			onclick={() => {
				closeOverlay();
				onTitle();
			}}
			{@attach tvItem({ id: 'title' })}
		>
			<BookOpen size={17} aria-hidden="true" /> Title page
		</Button>
		<Button class={pill} onclick={() => goHome()} {@attach tvItem({ id: 'shelf' })}>
			<Library size={17} aria-hidden="true" /> Shelf
		</Button>
	</div>
</TvDialog>
