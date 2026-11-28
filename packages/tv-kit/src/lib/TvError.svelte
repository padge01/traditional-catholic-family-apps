<!--
  The shared error page. Each app's src/routes/+error.svelte is just:  <TvError />
  "Back home" has focus, so OK on the remote is always a way out.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { goHome } from './back.svelte.js';
	import { tvArea, tvItem } from './spatial.js';

	interface Props {
		homeLabel?: string;
	}
	let { homeLabel = 'Back home' }: Props = $props();
	const missing = $derived(page.status === 404);
</script>

<svelte:head><title>{missing ? 'Not found' : 'Something went wrong'}</title></svelte:head>

<main class="tv-error" {@attach tvArea({ id: 'tv-error', autofocus: true, stop: 'all' })}>
	<p class="tv-error-code">{page.status}</p>
	<h1>{missing ? "This page isn't here" : 'Something went wrong'}</h1>
	<p class="tv-error-text">
		{missing ? 'It may have moved, or the link was mistyped.' : (page.error?.message ?? 'Please try again.')}
	</p>
	<!-- svelte-ignore a11y_autofocus -->
	<button class="tv-button" autofocus onclick={() => goHome()} {@attach tvItem({ id: 'home' })}>{homeLabel}</button>
</main>
