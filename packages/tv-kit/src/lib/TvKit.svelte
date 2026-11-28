<!--
  Put once in each app's root layout:  <TvKit home="/" tv={tv} />
  It starts spatial navigation, runs the Back policy for keys and for the Android shell, puts focus
  where it belongs after each navigation, and shows the loading indicator and the key hint.
-->
<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { onMount, tick } from 'svelte';
	import { configureBack, exitGuardMessage, handleBack, noteNavigation, returnFocus } from './back.svelte.js';
	import { flashKeyHints } from './hints.svelte.js';
	import KeyHintBar from './KeyHintBar.svelte';
	import Loading from './Loading.svelte';
	import { isBackKey, isEditable } from './policy.js';
	import { ensureFocus, focusableItems, restoreFocus, setSpatial, settled, startSpatial } from './spatial.js';

	interface Props {
		/** The home screen's path. Back exits the app only from here. */
		home?: string;
		/** TV mode: the remote's arrows move focus, and TV sizes and hints apply. */
		tv?: boolean;
		/**
		 * The id of the menu bar's tvArea, for an app whose screens are its tabs. On TV, Back in a page
		 * then goes up to the menu bar, and Back on the menu bar goes to the home tab.
		 */
		menu?: string;
	}
	let { home = '/', tv = false, menu = '' }: Props = $props();

	$effect.pre(() => configureBack({ home, menu, tv }));
	$effect(() => {
		startSpatial({ spatial: tv });
		setSpatial(tv);
		document.documentElement.toggleAttribute('data-tv', tv);
	});

	onMount(() => {
		// The Android shell asks the page first; 'exit' lets it close the app. The remote-walk tests
		// (testing/walk.ts) use items and focus to stand on every item in turn.
		window.familyTv = { back: handleBack, items: focusableItems, focus: restoreFocus };
		return () => delete window.familyTv;
	});

	afterNavigate(async (nav) => {
		noteNavigation(nav.type, nav.type === 'popstate' ? nav.delta : null);
		if (!tv) return;
		await tick();
		await settled();
		ensureFocus();
	});

	// An overlay that closes (by any kind of Back) hands focus back to where it was opened from.
	let overlay: string | undefined;
	$effect(() => {
		const now = page.state.tvOverlay;
		const was = overlay;
		overlay = now;
		if (!tv || !was || now) return;
		tick()
			.then(settled)
			.then(() => returnFocus(was));
	});

	function onkeydown(e: KeyboardEvent) {
		if (tv) flashKeyHints();
		if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !isBackKey(e.key)) return;
		if (e.key === 'Backspace' && isEditable(e.target)) return;
		if (handleBack() === 'handled') e.preventDefault();
	}
</script>

<svelte:window {onkeydown} />

<Loading active={Boolean(navigating.to)} />
{#if exitGuardMessage()}
	<p class="tv-exit-guard" role="status" aria-live="polite">{exitGuardMessage()}</p>
{/if}
{#if tv}<KeyHintBar />{/if}
