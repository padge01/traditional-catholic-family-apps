<script lang="ts">
	import { keyHints } from './hints.svelte.js';
</script>

{#if keyHints.shown && keyHints.items.length}
	<p class="tv-keyhint" role="status">
		{#each keyHints.items as h (h.key + h.label)}
			<span class="tv-keyhint-item"><kbd>{h.key}</kbd> {h.label}</span>
		{/each}
	</p>
{/if}
