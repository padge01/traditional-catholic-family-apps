<script lang="ts">
	import '@family/tv-kit/styles.css';
	import { page } from '$app/state';
	import { TvKit, tvArea, tvItem } from '@family/tv-kit';

	/** The tv-kit demo: a small app with a top bar, a shelf, a dialog, a carousel and a player. */
	let { children } = $props();
	let evening = $state(false);
	const here = $derived(page.url.pathname);
</script>

<!-- ?menu turns on the menu-bar Back (as Oremus uses it); without it, Back goes back a screen. -->
<TvKit home="/" tv menu={page.url.searchParams.has('menu') ? 'topbar' : ''} />

<div class="app" data-paper={evening ? 'evening' : 'day'}>
	<header>
		<strong>tv-kit demo</strong>
		<nav aria-label="Sections" {@attach tvArea({ id: 'topbar', stop: ['up', 'left', 'right'] })}>
			<a href="/" class="chip" aria-current={here === '/' ? 'page' : undefined} {@attach tvItem({ id: 'home' })}>Home</a>
			<a href="/detail?n=1" class="chip" aria-current={here === '/detail' ? 'page' : undefined} {@attach tvItem({ id: 'detail' })}>Detail</a>
			<button class="chip" aria-pressed={evening} onclick={() => (evening = !evening)} {@attach tvItem({ id: 'paper' })}>Evening</button>
		</nav>
	</header>
	{@render children()}
</div>

<style>
	:global(html, body) { margin: 0; }
	.app {
		--page: #f3ecdf; --ink: #33291f; --raised: #fbf7ef;
		--tv-bg: var(--page); --tv-ink: var(--ink); --tv-raised: var(--raised); --tv-font: Georgia, serif;
		min-height: 100vh; background: var(--page); color: var(--ink); font: 18px/1.4 Georgia, serif; padding: 12px 28px;
		box-sizing: border-box;
	}
	.app[data-paper='evening'] { --page: #1c1814; --ink: #e6dccb; --raised: #2b251f; }
	header { display: flex; align-items: center; gap: 24px; margin-bottom: 14px; }
	nav { display: flex; gap: 10px; }
	:global(.chip) {
		display: inline-flex; align-items: center; min-height: 36px; padding: 4px 14px; border-radius: 999px;
		border: 2px solid color-mix(in srgb, var(--ink) 30%, transparent); background: transparent; color: var(--ink);
		font: 16px Georgia, serif; text-decoration: none; cursor: pointer;
	}
	:global(.chip[aria-current='page']) { text-decoration: underline 3px; text-underline-offset: 5px; }
</style>
