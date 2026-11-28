<!--
  The TV screen, whatever the window. TV screens are drawn for one size (960 × 540, what a TV's
  browser reports); on anything else (a large monitor, a small or odd-shaped window, a TV that
  reports another size) the app is shown as that same screen, scaled to fit, in a frame of itself.

    <TvStage {tv}> …the whole app… </TvStage>

  The window around the frame stays in step with it: keys and Back go to the screen inside, and the
  address follows it, so a reload returns to the same screen.
-->
<script lang="ts">
	import { onMount, untrack, type Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	interface Props {
		tv: boolean;
		width?: number;
		height?: number;
		children: Snippet;
	}
	let { tv, width = 960, height = 540, children }: Props = $props();

	const browser = typeof window !== 'undefined';
	/** This is the screen inside the frame. */
	const framed = browser && window.self !== window.top;
	const about = (size: number, wanted: number) => Math.abs(size / wanted - 1) <= 0.1;
	// Decided once, as the app opens: changing it later would start the app again.
	const staged = untrack(() => {
		if (!browser || !tv || framed || !window.innerWidth || !window.innerHeight) return false;
		return !(about(window.innerWidth, width) && about(window.innerHeight, height));
	});

	let w = $state(0);
	let h = $state(0);
	let frame = $state<HTMLIFrameElement>();
	const scale = $derived(Math.min(w / width, h / height) || 1);
	const inner = () => frame?.contentWindow ?? undefined;
	const hand = () => inner()?.focus();

	onMount(() => {
		if (!staged) return;
		// The Android shell and the tests ask the window they are given; the screen inside answers.
		window.familyTv = {
			back: () => inner()?.familyTv?.back() ?? 'exit',
			items: () => inner()?.familyTv?.items() ?? [],
			focus: (key) => inner()?.familyTv?.focus(key)
		};
		return () => delete window.familyTv;
	});

	// The screen inside says where it is; the window's address follows.
	$effect(() => {
		const href = page.url.href;
		if (framed) window.parent.postMessage({ tvStage: href }, window.location.origin);
	});
	function onmessage(e: MessageEvent) {
		if (!staged || e.origin !== window.location.origin || e.source !== inner()) return;
		const href = (e.data as { tvStage?: unknown } | null)?.tvStage;
		if (typeof href === 'string' && href !== window.location.href) goto(href, { shallow: true, replace: true, state: page.state });
	}
	// A click beside the screen must not take the keys away from it.
	function onmousedown(e: MouseEvent) {
		if (!staged) return;
		e.preventDefault();
		hand();
	}
</script>

<svelte:window bind:innerWidth={w} bind:innerHeight={h} onfocus={hand} onkeydown={hand} {onmousedown} {onmessage} />

{#if staged}
	<div class="tv-stage">
		<iframe
			bind:this={frame}
			title="The TV screen"
			src={window.location.href}
			{width}
			{height}
			style:transform="translate(-50%, -50%) scale({scale})"
			allow="autoplay; fullscreen"
			onload={hand}
		></iframe>
	</div>
{:else}
	{@render children()}
{/if}
