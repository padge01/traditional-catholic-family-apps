<!--
  A calm loading indicator. TvKit shows it while SvelteKit navigates (after a short delay, so quick
  pages don't flicker). Screens can also use it for their own waits: <Loading active={waiting} label="Fetching the recording…" />
-->
<script lang="ts">
	interface Props {
		active: boolean;
		label?: string;
		/** Wait this long before showing, so quick loads don't flash. */
		delay?: number;
		/** Inline in the page instead of fixed at the top of the screen. */
		inline?: boolean;
	}
	let { active, label = 'Loading…', delay = 250, inline = false }: Props = $props();
	let shown = $state(false);

	$effect(() => {
		if (!active) {
			shown = false;
			return;
		}
		const t = setTimeout(() => (shown = true), delay);
		return () => clearTimeout(t);
	});
</script>

{#if shown}
	<div class="tv-loading" class:inline role="status" aria-live="polite">
		<span class="tv-spinner" aria-hidden="true"></span>
		<span>{label}</span>
	</div>
{/if}
