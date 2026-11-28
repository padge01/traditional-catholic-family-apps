<!-- "Family recording": plays what a grown-up recorded for this saint, Jesse Tree day or prayer. -->
<script lang="ts">
	import { tvItem } from '@family/tv-kit';
	import { ToggleButton, type ClassValue } from '@family/ui';
	import { Mic, Pause } from '@lucide/svelte';
	import { hasRecording, recordingUrl } from '#lib/recordings.svelte.js';

	let { key, id = 'family-recording', class: className }: { key: string | null | undefined; id?: string; class?: ClassValue } = $props();
	let audio = $state<HTMLAudioElement>();
	let playing = $state(false);

	function toggle() {
		if (!audio) return;
		if (audio.paused) audio.play().catch(() => (playing = false));
		else audio.pause();
	}
</script>

{#if key && hasRecording(key)}
	<ToggleButton
		pressed={playing}
		onPressedChange={toggle}
		variant="secondary"
		size="md"
		class={['border-gold data-[state=on]:bg-ink data-[state=on]:text-page', className]}
		{@attach tvItem({ id })}
	>
		{#if playing}<Pause size={16} aria-hidden="true" />{:else}<Mic size={16} aria-hidden="true" />{/if}
		<span class="truncate">{playing ? 'Pause recording' : 'Family recording'}</span>
	</ToggleButton>
	<audio
		bind:this={audio}
		src={recordingUrl(key)}
		preload="none"
		onplay={() => (playing = true)}
		onpause={() => (playing = false)}
		onended={() => (playing = false)}
	></audio>
{/if}
