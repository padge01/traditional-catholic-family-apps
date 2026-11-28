<script lang="ts">
	import { url } from '@family/web-shell/paths';
	import { onMount, tick, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { BookOpen, ChevronLeft, ChevronRight, Headphones, Printer } from '@lucide/svelte';
	import { focusItem, settled, tvArea, tvItem, type Direction } from '@family/tv-kit';
	import { ToggleGroup } from 'bits-ui';
	import { Badge, Button, Page, cn } from '@family/ui';
	import Icons from '#lib/Icons.svelte';
	import { dialogOpen } from '#lib/dialogs.js';
	import FamilyRecording from '#lib/FamilyRecording.svelte';
	import Keys from '#lib/Keys.svelte';
	import Pages from '#lib/Pages.svelte';
	import { picturesLink, storybookLink } from '#lib/core/basket.js';

	let { data } = $props();
	const jesse = $derived(data.jesse);
	const tv = $derived(page.url.searchParams.has('tv'));
	const tvParam = $derived(tv ? '&tv' : '');

	// The day shown stays on this screen (no load, focus kept); the address follows without adding history.
	let activeIdx = $state(untrack(() => data.jesse.activeIndex));
	let railEl = $state<HTMLElement | null>(null);

	const entry = $derived(jesse.entries[activeIdx] ?? jesse.entries[0]);
	const prevEntry = $derived(activeIdx > 0 ? jesse.entries[activeIdx - 1] : null);
	const nextEntry = $derived(activeIdx < jesse.entries.length - 1 ? jesse.entries[activeIdx + 1] : null);
	const picLink = $derived(picturesLink(entry.plate, tv));
	const storyLink = $derived(storybookLink(entry.chapter, tv));

	function chip(idx: number) {
		return railEl?.querySelector<HTMLElement>(`[data-day-idx="${idx}"]`) ?? null;
	}

	function showChip(idx: number) {
		chip(idx)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	}

	function selectIdx(idx: number) {
		const clamped = Math.max(0, Math.min(jesse.entries.length - 1, idx));
		if (clamped === activeIdx) return;
		pg = 0;
		activeIdx = clamped;
		goto(url(`/jesse-tree?day=${jesse.entries[clamped].md}${tvParam}`), { shallow: true, replace: true, state: page.state });
		tick().then(() => showChip(clamped));
	}

	/** Steps a day and, on the remote, keeps focus on the chosen day in the rail. */
	async function step(idx: number, focusRail = false) {
		selectIdx(idx);
		if (!focusRail) return;
		await settled();
		focusItem('rail', jesse.entries[activeIdx].md);
	}

	onMount(() => {
		tick().then(() => showChip(activeIdx));
	});

	// On the TV the day's reading is the remote's place, a page at a time as the prayers are:
	// ◀ ▶ or OK turn the page, then go to the day before or after.
	let pg = $state(0);
	let pages = $state(1);
	function turn(d: 1 | -1) {
		if (d > 0 && pg < pages - 1) pg++;
		else if (d < 0 && pg > 0) pg--;
		else step(activeIdx + d);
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

	function keydown(e: KeyboardEvent) {
		if (e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented || tv) return;
		if (dialogOpen()) return;
		const onControl = (e.target as Element | null)?.closest?.('input, select, textarea');
		if (onControl) return;
		if (e.key === 'PageUp' || e.key === 'ArrowLeft') {
			e.preventDefault();
			step(activeIdx - 1);
		} else if (e.key === 'PageDown' || e.key === 'ArrowRight') {
			e.preventDefault();
			step(activeIdx + 1);
		}
	}
</script>

<svelte:head><title>Jesse Tree · {entry.title} · Oremus</title></svelte:head>
<svelte:window onkeydown={keydown} />

<Page class="tv:h-full tv:min-h-0 tv:gap-2 tv:pb-4">
	<nav class="-mx-4 shrink-0 border-b border-rule pb-2 sm:mx-0 tv:pb-1 print:hidden" aria-label="Jesse Tree days">
		<!-- The days: one choice (bits-ui ToggleGroup). Its arrow-key roving is off; tv-kit moves focus. -->
		<ToggleGroup.Root
			type="single"
			rovingFocus={false}
			bind:ref={railEl}
			bind:value={() => entry.md, (md) => {
				const idx = jesse.entries.findIndex((x) => x.md === md);
				if (idx >= 0) selectIdx(idx);
			}}
			aria-label="Jesse Tree day"
			class="tv-tight flex scroll-px-6 items-center gap-1.5 overflow-x-auto no-scrollbar px-4 py-2 [mask-image:linear-gradient(to_right,transparent,#000_12px,#000_calc(100%-28px),transparent)] [--tv-selected-bg:var(--gold)] [--tv-selected-fg:#17120c] sm:px-2.5"
			{@attach tvArea({ id: 'rail', stop: ['left', 'right'] })}
		>
			{#each jesse.entries as item, idx (item.md)}
				{@const isToday = idx === jesse.todayIndex && jesse.inSeason}
				{@const isActive = idx === activeIdx}
				{@const isLit = jesse.todayIndex >= 0 && idx <= jesse.todayIndex}
				<ToggleGroup.Item
					value={item.md}
					class={cn(
						'no-tv-tick inline-flex h-9 min-w-9 shrink-0 scroll-m-6 items-center justify-center rounded-full border-[1.5px] border-rule bg-surface/50 px-2.5 font-serif text-sm leading-none font-medium text-faint tabular-nums transition-colors duration-150 ease-paper select-none hover:border-gold hover:text-ink',
						'pointer-coarse:h-10 pointer-coarse:min-w-10 tv:h-8.5 tv:min-w-8.5 tv:text-[15px]',
						isLit && 'text-ink',
						isToday && 'border-gold',
						'data-[state=on]:border-gold data-[state=on]:bg-gold data-[state=on]:font-bold data-[state=on]:text-on-gold data-[state=on]:shadow-gold'
					)}
					aria-current={isActive ? 'true' : undefined}
					aria-label="{item.badge}: {item.title}{isToday ? ' (today)' : ''}"
					data-day-idx={idx}
					onfocus={() => {
						// On the remote, the story follows focus along the rail.
						if (tv) selectIdx(idx);
						showChip(idx);
					}}
					title="{item.badge}: {item.title}"
					{@attach tvItem({ id: item.md })}
				>
					{item.shortLabel}
				</ToggleGroup.Item>
			{/each}
		</ToggleGroup.Root>
	</nav>

	<section class="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] lg:items-start lg:gap-[clamp(24px,4.5vw,56px)] tv:min-h-0 tv:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] tv:grid-rows-[minmax(0,1fr)] tv:items-stretch tv:gap-8 print:hidden">
		<figure class="order-2 m-0 flex min-w-0 flex-col items-center gap-2 lg:order-none tv:order-none tv:justify-center">
			<div class="w-fit max-w-full overflow-hidden rounded-xl border border-gold/35 bg-surface p-1.5 shadow-paper lg:rounded-[10px] lg:p-[7px] tv:rounded-[10px] tv:p-[7px]">
				<img
					src={url(`/media/art/${entry.art}`)}
					alt={entry.title}
					class="block h-auto max-h-[260px] w-auto max-w-full rounded-lg object-contain sm:max-h-[320px] lg:max-h-[58vh] lg:rounded-[5px] tv:max-h-[52vh] tv:rounded-[5px]"
				/>
			</div>
			<figcaption class="text-center text-[13.5px] text-faint italic">{entry.artCredit}</figcaption>
		</figure>

		<div class="contents min-w-0 flex-col gap-3 lg:flex lg:max-w-[60ch] tv:flex tv:min-h-0 tv:max-w-none tv:justify-center tv:gap-2.5">
			<!-- On the TV the reading is the remote's place: ◀ ▶ or OK turn its pages, then the day. -->
			<div class="contents tv:flex tv:min-h-0 tv:flex-1 tv:flex-col" {@attach tvArea({ id: 'reading', autofocus: true })}>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
			<div
				class="contents rounded-xl outline-none [--tv-focus-lift:1] tv:-mx-2.5 tv:flex tv:min-h-0 tv:flex-1 tv:flex-col tv:gap-2.5 tv:px-2.5 tv:py-2"
				role={tv ? 'group' : undefined}
				aria-label={tv ? entry.title : undefined}
				tabindex={tv ? 0 : undefined}
				onkeydown={tv ? onTextKey : undefined}
				data-tv-preferred={tv ? '' : undefined}
				{@attach tvItem({ id: 'text', onArrow: onTextArrow, disabled: !tv })}
			>
				<header class="order-1 flex flex-col gap-2 lg:order-none tv:order-none">
					<div class="flex flex-wrap items-center gap-2 text-[15px] text-soft" {@attach tvArea({ id: 'meta' })}>
						<Badge variant="gold" size="md">{entry.badge}</Badge>
						<span>Ornament: {entry.symbol}</span>
						{#if jesse.inSeason && activeIdx !== jesse.todayIndex}
							<Button variant="outline" size="xs" class="ml-auto" onclick={() => step(jesse.todayIndex, true)} {@attach tvItem({ id: 'today' })}>Jump to Today</Button>
						{:else if !jesse.inSeason && jesse.daysUntilStart > 0}
							<span class="text-[13.5px] text-faint italic">Advent starts in {jesse.daysUntilStart} {jesse.daysUntilStart === 1 ? 'day' : 'days'}</span>
						{/if}
					</div>
					<h1 class="m-0 text-[30px] leading-[1.1] font-semibold tracking-[-0.015em] text-balance md:text-[clamp(28px,3.2vw,40px)] tv:text-[34px]">{entry.title}</h1>
				</header>

				{#snippet words()}
					{#if entry.antiphon}
						<p class="m-0 text-[16.5px] leading-[1.45] text-rubric italic">
							<span class="mr-1 font-sc text-sm leading-none tracking-[0.05em] not-italic">{entry.antiphon.title}</span>
							{entry.antiphon.text}
						</p>
					{/if}

					<blockquote class="m-0 border-l-2 border-gold pl-3.5">
						<p class="m-0 text-[17px] leading-[1.4] text-soft italic tv:text-[17px]">“{entry.scripture}”</p>
						<cite class="mt-0.5 block text-[13.5px] text-faint not-italic">{entry.reference}</cite>
					</blockquote>

					<p class="m-0 text-lg leading-[1.5] text-ink lg:text-[clamp(18px,1.7vw,20.5px)] tv:text-[19.5px] tv:leading-[1.45]">{entry.story}</p>

					<p class="m-0 rounded-2xl border border-gold/30 bg-gold/8 p-3.5 text-base leading-[1.42] text-soft tv:p-2.5 tv:text-base">
						<span class="mr-1 font-semibold text-ink">Look closely:</span>
						{entry.lookFor}
					</p>

					<p class="m-0 flex items-center gap-2 text-[17.5px] text-gold italic tv:text-[17px]">
						<span class="inline-flex shrink-0"><Icons name="cross" size={14} /></span>
						<span>{entry.prayer}</span>
					</p>
				{/snippet}
				{#if tv}
					<Pages page={pg} bind:count={pages} class="[&_.flow>*+*]:mt-2.5">{@render words()}</Pages>
					<div class="flex items-center justify-between gap-4">
						<Keys hints={[['◀ ▶', pages > 1 ? 'Page, then day' : 'Day'], ['▼', 'More']]} />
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
					<div class="order-3 flex flex-col gap-3.5 lg:order-none">{@render words()}</div>
				{/if}
			</div>
			</div>

			<div class="order-4 lg:order-none tv:order-none tv:shrink-0">
				<div class="tv-tight flex flex-col gap-2 border-t border-rule pt-3 sm:flex-row sm:flex-wrap sm:items-center tv:flex-row tv:flex-wrap tv:pt-2" {@attach tvArea({ id: 'steps' })}>
					<div class="grid grid-cols-2 gap-2 sm:contents tv:contents">
						<Button size="sm" class="w-full sm:w-auto" disabled={!prevEntry} onclick={() => step(activeIdx - 1)} {@attach tvItem({ id: 'prev', disabled: !prevEntry })}>
							<ChevronLeft size={16} aria-hidden="true" /> Prev Day
						</Button>
						<Button size="sm" class="w-full sm:w-auto" disabled={!nextEntry} onclick={() => step(activeIdx + 1)} {@attach tvItem({ id: 'next', disabled: !nextEntry })}>
							Next Day <ChevronRight size={16} aria-hidden="true" />
						</Button>
					</div>
					<div class="grid grid-cols-2 gap-2 sm:contents tv:contents [&>*]:min-w-0 [&>*:last-child:nth-child(odd)]:col-span-2">
						{#if picLink}
							<Button size="sm" href={picLink} class="w-full sm:w-auto" {@attach tvItem({ id: 'pictures' })}>
								<BookOpen size={16} aria-hidden="true" /><span class="truncate"><span class="sm:hidden">Bible in Pictures</span><span class="hidden sm:inline">See in Bible in Pictures</span></span>
							</Button>
						{/if}
						{#if storyLink}
							<Button size="sm" href={storyLink} class="w-full sm:w-auto" {@attach tvItem({ id: 'storybook' })}>
								<Headphones size={16} aria-hidden="true" /><span class="truncate"><span class="sm:hidden">Storybook</span><span class="hidden sm:inline">Listen in Storybook</span></span>
							</Button>
						{/if}
						<FamilyRecording key={`jesse/${entry.md}`} class="w-full sm:w-auto" />
						{#if !tv}
							<Button size="sm" variant="ghost" class="w-full sm:w-auto" onclick={() => window.print()}><Printer size={16} aria-hidden="true" /> Print ornament</Button>
						{/if}
					</div>
				</div>
			</div>
		</div>
	</section>

	<!-- Only on paper: the day's ornament to cut out and hang on the tree. -->
	<section class="mx-auto mt-[1cm] hidden w-[12cm] break-inside-avoid flex-col items-center gap-1.5 text-center text-black print:flex" aria-hidden="true">
		<div class="size-[10cm] overflow-hidden rounded-full border-2 border-dashed border-black p-[4mm]">
			<img src={url(`/media/art/${entry.art}`)} alt="" class="size-full rounded-full object-cover" />
		</div>
		<p class="m-0 mt-[4mm] text-[22pt] leading-[1.1] font-semibold">{entry.symbol}</p>
		<p class="m-0 text-[14pt] leading-[1.2]">{entry.title}</p>
		<p class="m-0 text-[11pt] leading-[1.2] italic">{entry.reference}</p>
		<p class="m-0 font-sc text-[10pt] leading-[1.2] tracking-[0.06em]">{entry.badge}</p>
	</section>
</Page>
