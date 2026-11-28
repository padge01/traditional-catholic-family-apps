<!--
  An overlay (dialog, sheet, drawer or player view) that is a history entry, so every kind of Back
  closes it. A native modal <dialog>: focus stays inside, the page behind is inert.

    <button onclick={() => openOverlay('browse')}>Browse</button>
    <TvDialog id="browse" label="Browse stories"> … </TvDialog>
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { closeOverlay } from './back.svelte.js';
	import { currentFocus, focusArea, restoreFocus, settled, tvArea } from './spatial.js';

	interface Props {
		/** The overlay id given to openOverlay(). */
		id: string;
		/** What the dialog is, for screen readers. */
		label: string;
		/** 'center' (default), 'sheet' (rises from the foot), 'side' (a drawer) or 'full' (the whole screen: a picture, a page to read). */
		placement?: 'center' | 'sheet' | 'side' | 'full';
		/** The item focus goes to when the dialog closes ("area/id"), when that is not where it was opened from. */
		returnTo?: string;
		children: Snippet;
	}
	let { id, label, placement = 'center', returnTo: returnToItem, children }: Props = $props();

	let dialog = $state<HTMLDialogElement>();
	let returnTo: string | undefined;
	const open = $derived(page.state.tvOverlay === id);
	const area = $derived(`dialog-${id}`);

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			returnTo = currentFocus() || undefined;
			dialog.showModal();
			settled().then(() => focusArea(area));
		} else if (!open && dialog.open) {
			dialog.close();
		}
	});

	function onclose() {
		if (page.state.tvOverlay === id) closeOverlay();
		restoreFocus(returnToItem ?? returnTo);
	}

	function oncancel(e: Event) {
		e.preventDefault();
		closeOverlay();
	}

	// A tap on the backdrop closes it too.
	function onclick(e: MouseEvent) {
		if (e.target === dialog) closeOverlay();
	}
</script>

<dialog bind:this={dialog} class="tv-dialog {placement}" aria-label={label} {onclose} {oncancel} {onclick}>
	<div class="tv-dialog-body" {@attach tvArea({ id: area, stop: 'all' })}>
		{@render children()}
	</div>
</dialog>
