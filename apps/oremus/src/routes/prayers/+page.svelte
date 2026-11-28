<script lang="ts">
	import { url } from '@family/web-shell/paths';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { ArrowLeft, ChevronLeft, ChevronRight } from '@lucide/svelte';
	import { closeOverlay, openOverlay, tvArea, tvItem, type Direction } from '@family/tv-kit';
	import { Button, Chip, ChipStrip, Page, cn } from '@family/ui';
	import FamilyRecording from '#lib/FamilyRecording.svelte';
	import Keys from '#lib/Keys.svelte';
	import Pages from '#lib/Pages.svelte';
	import { dialogOpen } from '#lib/dialogs.js';
	import { PRAYER_CATEGORIES, type PrayerCategory } from '#lib/core/prayers.js';
	import { prefs } from '#lib/prefs.svelte.js';
	import { slugKey } from '#lib/recordings.svelte.js';

	let { data } = $props();
	const tv = $derived(page.url.searchParams.has('tv'));
	let category = $state<'all' | PrayerCategory>('all');

	const visiblePrayers = $derived(
		category === 'all' ? data.prayers : data.prayers.filter((p) => p.category === category)
	);

	// One prayer, full page, is an overlay (a history entry): Back returns to all the prayers.
	const PREFIX = 'prayer:';
	const openId = $derived(page.state.tvOverlay?.startsWith(PREFIX) ? page.state.tvOverlay.slice(PREFIX.length) : null);
	const selectedIdx = $derived(openId ? data.prayers.findIndex((p) => p.id === openId) : -1);
	const active = $derived(selectedIdx >= 0 ? data.prayers[selectedIdx] : null);
	const latin = $derived(prefs.latin ? 'la' : undefined);

	onMount(() => {
		// /prayers?id=angelus opens that prayer, with All Prayers one Back away.
		if (data.initialId && data.prayers.some((p) => p.id === data.initialId)) openOverlay(PREFIX + data.initialId);
	});

	function openPrayerById(id: string) {
		pg = 0;
		openOverlay(PREFIX + id);
	}

	// On the TV a long prayer is read a page at a time, as the litany is: ◀ ▶ (or OK) turn the page,
	// and from a prayer's last page go on to the next prayer.
	let pg = $state(0);
	let pages = $state(1);
	function turn(d: 1 | -1) {
		if (d > 0 && pg < pages - 1) pg++;
		else if (d < 0 && pg > 0) pg--;
		else step(d);
	}
	function onTextArrow(direction: Direction) {
		if (direction === 'left') turn(-1);
		else if (direction === 'right') turn(1);
		else return true;
		return false;
	}
	function onTextKey(e: KeyboardEvent) {
		if (e.key !== 'Enter' && e.key !== ' ') return;
		e.preventDefault();
		turn(1);
	}

	function step(delta: number) {
		if (selectedIdx < 0) return;
		const list = visiblePrayers.some((p) => p.id === active?.id) ? visiblePrayers : data.prayers;
		const idx = list.findIndex((p) => p.id === active?.id);
		const next = list[(idx + delta + list.length) % list.length];
		pg = 0;
		goto(page.url.href, { shallow: true, replace: true, state: { ...page.state, tvOverlay: PREFIX + next.id } });
	}

	function keydown(e: KeyboardEvent) {
		if (e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented || tv || !active) return;
		if (dialogOpen()) return;
		if ((e.target as Element | null)?.closest?.('input, select, textarea')) return;
		if (e.key === 'ArrowRight' || e.key === 'PageDown') {
			e.preventDefault();
			step(1);
		} else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
			e.preventDefault();
			step(-1);
		}
	}
</script>

<svelte:head><title>{active ? `${active.title} · ` : ''}Daily Prayers · Oremus</title></svelte:head>
<svelte:window onkeydown={keydown} />

<!-- An open prayer keeps to the TV screen, and turns pages. -->
<Page class={cn(active && 'tv:h-full tv:min-h-0')}>
	{#if !active}
		<div class="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-3">
			<h1 class="m-0 text-[30px] leading-[1.1] font-semibold tracking-[-0.015em] md:text-[clamp(28px,3.2vw,38px)]">Daily Prayers</h1>
			<p class="m-0 text-[15px] text-faint italic">
				{visiblePrayers.length} prayers · Switch English &amp; Latin with EN · LA at the top.
			</p>
		</div>

		<ChipStrip as="div" label="Prayer categories" class="border-b border-rule pb-2.5 tv:pb-2" {@attach tvArea({ id: 'cats' })}>
			{#each PRAYER_CATEGORIES as cat (cat.id)}
				<Chip
					active={category === cat.id}
					onclick={() => (category = cat.id)}
					class="tv:h-8 tv:text-[14.5px]"
					{@attach tvItem({ id: `cat-${cat.id}` })}
				>
					{cat.label}
				</Chip>
			{/each}
		</ChipStrip>

		<div class="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(210px,1fr))] sm:gap-4 sm:p-1.5 tv:grid-cols-5 tv:gap-2.5" {@attach tvArea({ id: 'grid', autofocus: true })}>
			{#each visiblePrayers as p (p.id)}
				<button
					type="button"
					class="tv-card flex scroll-m-4.5 flex-col gap-2 rounded-2xl border-2 border-transparent bg-transparent p-1.5 text-left font-serif text-ink transition-colors hover:border-gold hover:bg-surface sm:p-2"
					onclick={() => openPrayerById(p.id)}
					{@attach tvItem({ id: p.id })}
				>
					<span class="block aspect-[4/3] overflow-hidden rounded-xl border border-gold/30 bg-well shadow-[0_6px_18px_-12px_rgb(0_0_0/0.5)]">
						<img src={url(`/media/art/${p.art}`)} alt="" class="size-full object-cover object-[center_20%]" />
					</span>
					<span class="px-0.5">
						<strong class="block text-[16.5px] leading-tight sm:text-lg tv:text-[17px]">{p.title}</strong>
						<small class="mt-0.5 block text-[13.5px] text-faint italic sm:text-sm">{p.when}</small>
					</span>
				</button>
			{/each}
		</div>
	{:else}
		<div class="tv-tight flex items-center justify-between gap-3" {@attach tvArea({ id: 'single' })}>
			<Button size="sm" onclick={() => closeOverlay()} {@attach tvItem({ id: 'all' })}>
				<ArrowLeft size={16} aria-hidden="true" /> All Prayers
			</Button>
			<div class="flex gap-2">
				<Button size="sm" class="w-9 px-0 sm:w-auto sm:px-3.5" onclick={() => step(-1)} aria-label="Previous prayer" {@attach tvItem({ id: 'prev' })}>
					<ChevronLeft size={16} aria-hidden="true" /><span class="hidden sm:inline">Prev</span>
				</Button>
				<Button size="sm" class="w-9 px-0 sm:w-auto sm:px-3.5" onclick={() => step(1)} aria-label="Next prayer" {@attach tvItem({ id: 'next' })}>
					<span class="hidden sm:inline">Next</span><ChevronRight size={16} aria-hidden="true" />
				</Button>
			</div>
		</div>
		<section
			class="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.84fr)_minmax(0,1.16fr)] lg:items-center lg:gap-[clamp(24px,4.5vw,56px)] tv:min-h-0 tv:grid-cols-[minmax(0,0.84fr)_minmax(0,1.16fr)] tv:grid-rows-[minmax(0,1fr)] tv:items-stretch tv:gap-10"
			{@attach tvArea({ id: 'reading', autofocus: true })}
		>
			<figure class="m-0 flex min-w-0 flex-col items-center gap-2 tv:justify-center">
				<div class="w-fit max-w-full overflow-hidden rounded-xl border border-gold/35 bg-surface p-1.5 shadow-paper lg:rounded-[10px] lg:p-[7px] tv:rounded-[10px] tv:p-[7px]">
					<img
						src={url(`/media/art/${active.art}`)}
						alt={active.title}
						class="block h-auto max-h-[260px] w-auto max-w-full rounded-lg object-contain sm:max-h-[320px] lg:max-h-[62vh] lg:rounded-[5px] tv:max-h-[56vh] tv:rounded-[5px]"
					/>
				</div>
				<figcaption class="text-center text-[13.5px] text-faint italic">{active.artCredit}</figcaption>
			</figure>
			<div class="flex min-w-0 flex-col gap-2.5 lg:max-w-[58ch] tv:min-h-0 tv:justify-center">
				<!-- On the TV the prayer is the remote's place: ◀ ▶ turn its pages, then go to the prayer before or after. -->
				<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
				<div
					class="flex min-w-0 flex-col gap-2.5 rounded-xl outline-none [--tv-focus-lift:1] tv:-mx-2.5 tv:min-h-0 tv:px-2.5 tv:py-2"
					role={tv ? 'group' : undefined}
					aria-label={tv ? active.title : undefined}
					tabindex={tv ? 0 : undefined}
					onkeydown={tv ? onTextKey : undefined}
					data-tv-preferred={tv ? '' : undefined}
					{@attach tvItem({ id: 'text', onArrow: onTextArrow, disabled: !tv })}
				>
					<span class="font-sc text-[14.5px] leading-none tracking-[0.05em] text-gold">{active.when}</span>
					<h1 class="m-0 text-[30px] leading-[1.1] font-semibold tracking-[-0.015em] md:text-[clamp(28px,3.2vw,40px)]">{active.title}</h1>
					{#if active.seasonNote}<p class="m-0 text-[15px] text-rubric italic">{active.seasonNote}</p>{/if}
					<p class="m-0 text-[16.5px] text-soft italic">{active.toddlerNote}</p>
					{#snippet words()}
						<p class="m-0 border-l-2 border-gold pl-4 text-[19px] leading-[1.54] whitespace-pre-line md:text-[clamp(19px,2vw,24px)] tv:text-xl tv:leading-[1.44]" lang={latin}>
							{prefs.latin ? active.la : active.en}
						</p>
					{/snippet}
					{#if tv}
						<Pages page={pg} bind:count={pages} class="mt-1">{@render words()}</Pages>
						<div class="flex items-center justify-between gap-4 pt-0.5">
							<Keys hints={[['◀ ▶', pages > 1 ? 'Page, then prayer' : 'Prayer'], ['Back', 'All prayers']]} />
							{#if pages > 1}
								<span class="flex items-center gap-2.5 text-[16px] whitespace-nowrap text-soft">
									Page {pg + 1} of {pages}
									<span class="inline-flex gap-1.5" aria-hidden="true">
										{#each { length: pages }, i (i)}
											<i class={cn('h-[9px] rounded-full border-[1.5px]', i === pg ? 'w-[22px] border-gold bg-gold' : 'w-[9px] border-faint')}></i>
										{/each}
									</span>
								</span>
							{/if}
						</div>
					{:else}
						<div class="mt-1">{@render words()}</div>
					{/if}
				</div>
				<div class="pt-1 empty:hidden" {@attach tvArea({ id: 'extras' })}>
					<FamilyRecording key={`prayer/${slugKey(active.title)}`} />
				</div>
			</div>
		</section>
	{/if}
</Page>
