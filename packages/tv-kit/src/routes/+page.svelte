<script lang="ts">
	import { Loading, onBackPause, openOverlay, setKeyHints, TvDialog, tvArea, tvItem } from '@family/tv-kit';

	const tiles = Array.from({ length: 8 }, (_, i) => ({ n: i + 1, title: `Story ${i + 1}` }));
	let slide = $state(0);
	let reading = $state(false);
	let picked = $state('Dove');

	$effect(() => setKeyHints([{ key: 'OK', label: 'Open' }, { key: '▼', label: 'More' }, { key: 'Back', label: 'Exit' }]));
	$effect(() => onBackPause({ playing: () => reading, pause: () => (reading = false) }));
</script>

<svelte:head><title>tv-kit demo</title></svelte:head>

<ul class="shelf" {@attach tvArea({ id: 'shelf', stop: 'row', autofocus: true })}>
	{#each tiles as t (t.n)}
		<li><a class="tile tv-card" href="/detail?n={t.n}" {@attach tvItem({ id: `t${t.n}` })}>{t.title}{#if t.n === 2} <span class="tv-badge">Now reading</span>{/if}</a></li>
	{/each}
</ul>

<div class="row" {@attach tvArea({ id: 'actions', stop: 'row' })}>
	<button class="chip" onclick={() => openOverlay('menu')} {@attach tvItem({ id: 'menu' })}>Choose a picture</button>
	<button class="chip" aria-pressed={reading} onclick={() => (reading = !reading)} {@attach tvItem({ id: 'read' })}>Read aloud</button>
	<span class="state" data-testid="reading">{reading ? 'Reading' : 'Quiet'}</span>
	<Loading active={reading} inline label="Reading…" delay={0} />
</div>

<div class="carousel" {@attach tvArea({ id: 'carousel', stop: 'row' })}>
	<button class="chip" onclick={() => (slide = Math.max(0, slide - 1))} {@attach tvItem({ id: 'prev' })}>Prev</button>
	<div class="slides">
		{#each [0, 1, 2] as s (s)}
			<div class="slide" inert={s !== slide} style:translate="{(s - slide) * 110}% 0" {@attach tvArea({ id: `slide${s}` })}>
				<button class="chip" {@attach tvItem({ id: 'go' })}>Slide {s + 1}</button>
			</div>
		{/each}
	</div>
	<button class="chip" onclick={() => (slide = Math.min(2, slide + 1))} {@attach tvItem({ id: 'next' })}>Next</button>
</div>

<!-- An area with nothing in it (a list that is empty today): the remote must pass over it. -->
<div {@attach tvArea({ id: 'empty' })}></div>

<!-- More than a screenful, so the page has to scroll with the remote. -->
<ul class="long" {@attach tvArea({ id: 'long' })}>
	{#each Array.from({ length: 12 }, (_, i) => i + 1) as n (n)}
		<li><button class="chip" {@attach tvItem({ id: `row${n}` })}>Row {n}</button></li>
	{/each}
</ul>
<p class="end" data-testid="end">The end of the page</p>

<TvDialog id="menu" label="Choose a picture">
	<h2>Choose a picture</h2>
	<div class="row" role="radiogroup" aria-label="Pictures" {@attach tvArea({ id: 'pictures', stop: 'row' })}>
		{#each ['Dove', 'Ark', 'Star'] as p (p)}
			<button class="chip" role="radio" aria-checked={picked === p} onclick={() => (picked = p)} {@attach tvItem({ id: p })}>{p}</button>
		{/each}
	</div>
</TvDialog>

<style>
	.shelf { list-style: none; margin: 0 0 16px; padding: 0; display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
	.tile { display: grid; place-items: center; gap: 6px; height: 92px; border-radius: 12px; background: var(--raised); color: var(--ink); text-decoration: none; border: 2px solid color-mix(in srgb, var(--ink) 20%, transparent); }
	.row { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
	.state { font-size: 16px; }
	.carousel { display: flex; align-items: center; gap: 12px; }
	.long { list-style: none; margin: 16px 0 0; padding: 0; display: grid; gap: 14px; }
	.end { margin: 24px 0 8px; }
	.slides { position: relative; width: 300px; height: 60px; overflow: hidden; }
	.slide { position: absolute; inset: 0; display: grid; place-items: center; transition: translate 200ms; }
</style>
