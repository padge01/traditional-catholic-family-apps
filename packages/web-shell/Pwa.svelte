<!--
	Once, in the root layout. Links the web manifest; on the Pages build (PAGES=1) it registers the
	service worker, so the site works offline. An update is applied quietly when the next screen
	opens or the app is put away, never in front of someone reading. It never asks to be installed:
	Chrome's install prompt is turned down (installing from the browser's menu still works).
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { url } from './paths.js';
	import { registerServiceWorker } from './register.js';

	let update: (() => Promise<void>) | undefined;
	let waiting = false;

	onMount(() => {
		const quiet = (e: Event) => e.preventDefault();
		addEventListener('beforeinstallprompt', quiet);
		if (import.meta.env.VITE_PWA === '1') {
			registerServiceWorker(() => (waiting = true)).then((apply) => (update = apply));
		}
		return () => removeEventListener('beforeinstallprompt', quiet);
	});

	// Apply a waiting update quietly: when the next screen opens, or when the app is put away (its
	// place is saved, so it reopens where it was). A fresh launch picks it up by itself.
	afterNavigate(({ type }) => {
		if (waiting && type !== 'enter') update?.();
	});
	function onVisibility() {
		if (waiting && document.visibilityState === 'hidden') update?.();
	}
</script>

<svelte:document onvisibilitychange={onVisibility} />

<svelte:head>
	<link rel="manifest" href={url('/manifest.webmanifest')} />
</svelte:head>
