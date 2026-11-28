<script lang="ts">
	import { url } from '@family/web-shell/paths';
	import { onMount } from 'svelte';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { setKeyHints, tvArea, tvItem } from '@family/tv-kit';
	import { Chip, ChipStrip, Page } from '@family/ui';
	import { placeOf } from '#lib/prefs.svelte.js';
	import BookTile from '#lib/shelf/BookTile.svelte';
	import { groupByCollection, type CollectionId } from '#lib/shelf/collections.js';
	import { shelfPlace } from '#lib/time.js';

	/**
	 * The shelf: a cover for each book, all the same size, in named collections (Beatrix Potter's twelve get a
	 * shelf of their own, so they don't crowd out the rest). The pills above show one collection at a time.
	 * The remote moves between them (tv-kit): every collection's books are one area, so Up and Down cross from
	 * one collection to the next by where the covers sit, and the shelf remembers a book whichever view it is in.
	 */
	let { data } = $props();
	const collections = $derived(groupByCollection(data.books));
	let chosen = $state<'all' | CollectionId>('all');
	const shown = $derived(chosen === 'all' ? collections : collections.filter((c) => c.id === chosen));
	// One collection alone needs neither pills nor headings.
	const grouped = $derived(collections.length > 1);
	const tv = $derived(browser && page.url.searchParams.has('tv'));
	const q = $derived(tv ? '?tv' : '');
	let ready = $state(false);
	// The book opened last: the shelf's focus starts there when the app is reopened.
	let last = $state<string | null>(null);

	onMount(() => {
		ready = true;
		try {
			last = localStorage.getItem('storybook:last');
		} catch {
			/* not remembered */
		}
	});

	$effect(() =>
		setKeyHints([
			{ key: '◀ ▶ ▲ ▼', label: 'Choose' },
			{ key: 'OK', label: 'Open' },
			{ key: 'Back', label: 'Leave' }
		])
	);
</script>

<svelte:head><title>Storybook</title></svelte:head>

<Page class="max-w-[1340px] tv:overflow-y-auto tv:no-scrollbar" data-tv-scroll>
	<div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 tv:hidden">
		<h1 class="m-0 text-[30px] leading-[1.1] font-semibold tracking-[-0.01em] md:text-[34px]">The Bookshelf</h1>
		<p class="m-0 text-[15.5px] text-faint italic">{data.books.length} picture books, read aloud with the words lit as they’re read</p>
	</div>

	{#if grouped}
		<ChipStrip as="div" role="group" label="Collections" class="border-b border-rule pb-2.5 tv:pb-2" {@attach tvArea({ id: 'collections', stop: ['left', 'right'] })}>
			{#each [{ id: 'all' as const, label: 'All', books: data.books }, ...collections] as c (c.id)}
				<Chip
					active={chosen === c.id}
					aria-pressed={chosen === c.id}
					onclick={() => (chosen = c.id)}
					class="tv:h-8 tv:text-[14.5px]"
					{@attach tvItem({ id: c.id })}
				>
					{c.label}<span class={['tabular-nums', chosen === c.id ? 'opacity-80' : 'text-faint']}>{c.books.length}</span>
				</Chip>
			{/each}
		</ChipStrip>
	{/if}

	<div class="flex flex-col gap-7 sm:gap-9 tv:gap-3" {@attach tvArea({ id: 'shelf', stop: 'row', autofocus: true })}>
		{#each shown as c, s (c.id)}
			<section class="flex flex-col gap-3 sm:gap-4 tv:gap-1" aria-label={c.label}>
				{#if grouped && chosen === 'all'}
					<h2 class="m-0 flex items-baseline gap-3 border-b border-rule pb-2 font-sc text-[21px] leading-tight font-medium tracking-[0.04em] text-soft tv:px-2 tv:pb-1.5 tv:text-lg">
						{c.label}
						<span class="ml-auto font-serif text-[15px] tracking-normal text-faint italic">{c.books.length} {c.books.length === 1 ? 'book' : 'books'}</span>
					</h2>
				{/if}
				<ul
					class="m-0 grid list-none grid-cols-2 items-stretch gap-x-3 gap-y-4 p-0.5 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] sm:gap-x-5 sm:gap-y-6 sm:p-1.5 tv:grid-cols-5 tv:gap-x-4.5 tv:gap-y-4 tv:px-2 tv:py-2.5"
				>
					{#each c.books as b, i (b.slug)}
						<li class="flex min-w-0">
							<BookTile
								book={b}
								href={url(`/book/${b.slug}${q}`)}
								place={ready ? shelfPlace(placeOf(b.slug), b.pages) : null}
								eager={s === 0 && i < 5}
								preferred={b.slug === last}
							/>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
</Page>
