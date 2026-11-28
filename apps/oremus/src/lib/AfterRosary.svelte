<!--
  After the Hail Holy Queen: the litany of the month and the closing prayers, in the order of the
  chapel card. No recording says them, so the screen only shows the words to read aloud together.

  On the TV they are a list. OK opens a prayer to fill the screen, a page at a time: OK or Right
  turns the page and, on a prayer's last page, goes straight on to the next prayer; Left goes back;
  Back returns to the list. On a phone or a computer they are one page to scroll.

  A litany's invocations flow in columns over as many screens as they need, and the answer is
  printed only where it changes, as prayer books do.
-->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { url } from '@family/web-shell/paths';
	import { ChevronLeft, ChevronRight } from '@lucide/svelte';
	import { closeOverlay, focusItem, openOverlay, setKeyHints, settled, TvDialog, tvArea, tvItem, type Direction } from '@family/tv-kit';
	import { Button, Page, cn } from '@family/ui';
	import Keys from '#lib/Keys.svelte';
	import { shrinkToFit } from '#lib/fit.js';
	import { lineLabels, litanyClose, type AfterPrayer, type Block } from '#lib/core/afterRosary.js';
	import { LAMB_OF_GOD, LITANY_OPENING, type Litany } from '#lib/core/afterRosaryTexts.js';
	import { pictureById } from '#lib/core/dayPictures.js';

	interface Props {
		/** Tonight's prayers, in order (afterRosary()). */
		prayers: AfterPrayer[];
		/** The month's name, said beside its litany. */
		month: string;
		lang: 'en' | 'la';
		tv: boolean;
	}
	let { prayers, month, lang, tv }: Props = $props();
	const latin = $derived(lang === 'la' ? 'la' : undefined);

	// The Coronation of the Virgin, the Rosary's last mystery, stands beside the list.
	const crown = pictureById('148');
	const plate = crown
		? { src: url(`/media/art/${crown.file}`), title: crown.title, by: crown.by }
		: { src: url('/media/art/glorious-5-coronation.jpg'), title: 'The Coronation of the Virgin', by: 'Diego Velázquez' };

	// ---- A litany's rows, and how many screens they take
	interface Row {
		call: string;
		/** The answer, on the rows where it is printed. */
		resp: string;
		/** A short answer sits on the invocation's own line. */
		inline: boolean;
		/** An invocation with the litany's usual answer (the heading names that answer while any is on screen). */
		plain: boolean;
	}
	function rowsOf(l: Litany): Row[] {
		const rows: Row[] = LITANY_OPENING.map((r) => ({ call: r.call[lang], resp: r.resp?.[lang] ?? '', inline: false, plain: false }));
		l.calls.forEach((c, i) => rows.push({ call: c[lang], resp: i === 0 ? l.resp[lang] : '', inline: (c[lang] + l.resp[lang]).length < 34, plain: true }));
		return rows;
	}
	/** Long invocations (the Sacred Heart, the Precious Blood) read better in two columns than three. */
	const COLUMNS: Record<Litany['id'], number> = { 'st-joseph': 3, 'our-lady': 3, 'sacred-heart': 2, 'precious-blood': 2 };
	const GAP = 36;
	/** Row padding, in pixels: slightly tighter rows win if they save a screen (a last one with two stray lines). */
	const PADS = [5, 4, 3];

	const litany = $derived(prayers.find((p) => p.litany)?.litany ?? null);
	/** Measured on the real screen, so it is always the true number: screens, row padding, and which screens hold invocations. */
	let fit = $state({ pages: 2, pad: PADS[0], plain: [0, 1] });
	const measure: Attachment<HTMLElement> = (flow) => {
		const pageOf = (li: HTMLElement) => Math.floor((li.offsetLeft + 2) / (flow.clientWidth + GAP));
		const run = () => {
			const last = flow.lastElementChild as HTMLElement | null;
			if (!last || !flow.clientWidth) return;
			let best = { pages: Infinity, pad: PADS[0] };
			for (const pad of PADS) {
				flow.style.setProperty('--pad', `${pad}px`);
				const pages = pageOf(last) + 1;
				if (pages < best.pages) best = { pages, pad };
			}
			flow.style.setProperty('--pad', `${best.pad}px`);
			const plain = [...new Set(Array.from(flow.querySelectorAll<HTMLElement>('[data-plain]'), pageOf))];
			if (best.pages !== fit.pages || best.pad !== fit.pad || plain.join() !== fit.plain.join()) fit = { ...best, plain };
		};
		run();
		const resized = new ResizeObserver(run);
		resized.observe(flow);
		document.fonts?.ready.then(run);
		return () => resized.disconnect();
	};

	const counts = $derived(prayers.map((p) => (p.litany ? fit.pages + 1 : p.pages.length)));
	const pageWord = (n: number) => `${n} page${n === 1 ? '' : 's'}`;

	// ---- Reading one prayer (a history entry above the list, so Back returns to the list)
	const at = $derived.by(() => {
		if (page.state.tvOverlay !== 'read') return null;
		const item = Math.max(0, Math.min(prayers.length - 1, page.state.rosaryRead?.item ?? 0));
		return { item, page: Math.max(0, Math.min(counts[item] - 1, page.state.rosaryRead?.page ?? 0)) };
	});
	const open = $derived(at ? prayers[at.item] : null);

	// The list opens on its first prayer, whichever one the remote was on the last time.
	onMount(() => {
		if (tv) tick().then(settled).then(() => focusItem('after', 'p0'));
	});

	/** The prayer last open: back at the list, the remote is on it. */
	let lastRead = $state(0);
	function openPrayer(item: number) {
		lastRead = item;
		openOverlay('read', { rosaryRead: { item, page: 0 } });
	}
	function show(item: number, pageNo: number) {
		lastRead = item;
		goto(page.url.href, { shallow: true, replace: true, state: { ...page.state, rosaryRead: { item, page: pageNo } } });
	}

	/** On: the next page, then the next prayer, then the end. Back: the page before, the prayer before, the list. */
	function turn(d: 1 | -1) {
		if (!at) return;
		const { item, page: p } = at;
		if (d > 0) {
			if (p < counts[item] - 1) show(item, p + 1);
			else if (item < prayers.length - 1) show(item + 1, 0);
			else finish();
		} else if (p > 0) show(item, p - 1);
		else if (item > 0) show(item - 1, counts[item - 1] - 1);
		else closeOverlay();
	}

	/** The Rosary is over: back to where it began (past the list, when a prayer is open over it). */
	function finish() {
		if (at) history.go(-2);
		else closeOverlay();
	}

	function onArrow(direction: Direction) {
		if (direction === 'left') turn(-1);
		else if (direction === 'right') turn(1);
		return false;
	}

	const before = $derived(!at ? '' : at.page > 0 ? `Page ${at.page}` : at.item > 0 ? prayers[at.item - 1].short : 'List');
	const lastPage = $derived(Boolean(at && at.page === counts[at.item] - 1));
	const lastPrayer = $derived(Boolean(at && at.item === prayers.length - 1));
	const after = $derived(!at ? '' : !lastPage ? `Page ${at.page + 2}` : !lastPrayer ? `Next: ${prayers[at.item + 1].short}` : 'Finish');
	const okDoes = $derived(!lastPage ? 'Next page' : !lastPrayer ? 'Next prayer' : 'Finish');

	// What the keys do on the list, said in the line at its foot.
	let inList = $state(true);
	function focusin(e: FocusEvent) {
		inList = !(e.target as HTMLElement | null)?.closest('[data-tv-key^="topbar/"]');
	}
	const hints = $derived<[string, string][]>(inList ? [['OK', 'Open'], ['▲▼', 'Choose'], ['Back', 'The start']] : [['▼', 'Go to the page']]);
	$effect(() => {
		if (tv) setKeyHints([]);
	});
</script>

<svelte:document onfocusin={focusin} />

{#snippet blocks(list: Block[], together = false)}
	{#each list as block, b (b)}
		{#if block.kind === 'prose'}
			{@const lead = block.lead?.[lang] ?? ''}
			{@const text = block.text[lang]}
			<p class="prose" lang={latin}>
				{#if lead}<b>{lead}</b>{' '}{/if}{lead && text.startsWith(lead) ? text.slice(lead.length).trimStart() : text}
			</p>
		{:else}
			{@const labels = lineLabels(block.lines)}
			<ul class={cn('lines', together && 'together')}>
				{#each block.lines as l, i (i)}
					<li class={cn(l.gap && 'gap')}>
						{#if !together}<span class="lab">{labels[i]}</span>{/if}
						<span class={cn(!together && (l.role === 'R' || labels[i] === 'All') && 'all')} lang={latin}>{l.text[lang]}</span>
					</li>
				{/each}
			</ul>
		{/if}
	{/each}
{/snippet}

{#snippet rows(l: Litany)}
	{#each rowsOf(l) as r, i (i)}
		<li data-plain={r.plain ? '' : undefined} lang={latin}>
			{r.call}{#if r.resp}{#if r.inline}{' '}<em>{r.resp}</em>{:else}<i>{r.resp}</i>{/if}{/if}
		</li>
	{/each}
{/snippet}

{#snippet lamb()}
	<ul class="lamb" lang={latin}>
		{#each LAMB_OF_GOD.resps as r, i (i)}
			<li>{LAMB_OF_GOD.call[lang]}<i>{r[lang]}</i></li>
		{/each}
	</ul>
{/snippet}

<!-- One screen of one prayer. The litany's rows are also laid out once out of sight (measuring), to count their screens. -->
{#snippet sheet(prayer: AfterPrayer, p: number, n: number, measuring = false)}
	{@const flowing = Boolean(prayer.litany) && (measuring || p < n - 1)}
	<div class="sheet flex min-h-0 flex-col gap-3 px-14 pt-[18px] pb-3">
		<header class="flex items-baseline gap-5">
			<h1 class="m-0 mr-auto text-[31px] leading-[1.25] font-semibold tracking-[-0.012em] whitespace-nowrap">{prayer.title}</h1>
			{#if prayer.litany && flowing && fit.plain.includes(p)}
				<span class="text-[20px] whitespace-nowrap text-soft">All answer: <b class="font-bold text-rubric italic" lang={latin}>{prayer.litany.resp[lang]}</b></span>
			{/if}
			{#if n > 1}
				<span class="flex items-center gap-2.5 text-[17px] whitespace-nowrap text-soft">
					Page {p + 1} of {n}
					<span class="inline-flex gap-1.5" aria-hidden="true">
						{#each { length: n }, i (i)}
							<i class={cn('h-[9px] rounded-full border-[1.5px]', i === p ? 'w-[22px] border-gold bg-gold' : 'w-[9px] border-faint')}></i>
						{/each}
					</span>
				</span>
			{/if}
		</header>
		{#if prayer.litany && flowing}
			<div class="min-h-0 flex-1 overflow-hidden">
				{#key lang}
					<ul
						class="flow"
						style="--cols: {COLUMNS[prayer.litany.id]}; --pad: {fit.pad}px; --page: {measuring ? 0 : p};"
						{@attach measuring && measure}
					>
						{@render rows(prayer.litany)}
					</ul>
				{/key}
			</div>
		{:else}
			<div class="body flex min-h-0 flex-1 flex-col justify-center gap-[calc(14px*var(--fit,1))] overflow-hidden pb-3.5" {@attach shrinkToFit()}>
				{#if prayer.together}<p class="m-0 text-[17px] text-faint">All together</p>{/if}
				{#if prayer.litany}
					{@render lamb()}
					{@render blocks(litanyClose(prayer.litany))}
				{:else}
					{@render blocks(prayer.pages[p], prayer.together)}
				{/if}
			</div>
		{/if}
	</div>
{/snippet}

{#if tv}
	<Page class="tv:h-full tv:gap-0 tv:p-0">
		<div class="grid h-full min-h-0 grid-rows-[minmax(0,1fr)_52px]">
			<div class="grid min-h-0 grid-cols-[262px_minmax(0,1fr)] gap-8 px-9.5 pt-2 pb-2.5">
				<figure class="m-0 flex min-h-0 flex-col items-center justify-center gap-3 pt-1.5">
					<div class="flex min-h-0 w-full flex-1 items-center justify-center">
						<img
							src={plate.src}
							alt={plate.title}
							class="block max-h-full max-w-full rounded-[9px] border-[6px] border-solid border-surface shadow-[0_12px_30px_rgba(0,0,0,0.35)] ring-1 ring-gold/45"
						/>
					</div>
					<figcaption class="text-center text-[15.5px] leading-tight text-soft">
						{plate.title}
						<em class="block text-faint">{plate.by}</em>
					</figcaption>
				</figure>

				<div class="flex min-h-0 min-w-0 flex-col gap-[11px] pt-1.5">
					<h1 class="m-0 -mb-[3px] flex items-baseline gap-3 text-[17px] font-normal whitespace-nowrap text-soft">
						<b class="text-[18px] font-[650] text-ink">After the Rosary</b>
						<i>in the order of the chapel card</i>
					</h1>
					<ul class="m-0 mt-1 flex list-none flex-col gap-[7px] p-0" {@attach tvArea({ id: 'after', autofocus: true, fresh: true, stop: ['left', 'right', 'down'] })}>
						{#each prayers as prayer, i (prayer.id)}
							<li>
								<button
									type="button"
									class="group grid h-[50px] w-full cursor-pointer grid-cols-[30px_minmax(0,1fr)_auto] items-center gap-3 rounded-[13px] border border-rule bg-surface pr-[18px] pl-3 text-left font-serif text-ink [--tv-focus-lift:1] [--tv-focus-width:3px] focus-visible:border-gold focus-visible:bg-gold/14"
									onclick={() => openPrayer(i)}
									{@attach tvItem({ id: `p${i}` })}
								>
									<span class="text-center text-[17px] text-faint tabular-nums">{i + 1}</span>
									<span class="truncate text-[22px] leading-tight font-[550] group-focus-visible:font-bold">{prayer.title}</span>
									<span class="text-[15.5px] whitespace-nowrap text-faint group-focus-visible:font-[650] group-focus-visible:text-ink">
										<span class="hidden group-focus-visible:inline">OK to open ·&nbsp;</span>{prayer.litany ? `${month} · ` : ''}{prayer.note ?? pageWord(counts[i])}
									</span>
								</button>
							</li>
						{/each}
					</ul>
				</div>
			</div>

			<footer class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 border-t border-rule px-9.5">
				<span></span>
				<Keys {hints} />
				<span class="text-right text-[17px] whitespace-nowrap text-soft">Read aloud together</span>
			</footer>
		</div>
	</Page>

	<!-- The litany, laid out out of sight on a screen of the same size, to count the screens it takes. -->
	{#if litany}
		{@const prayer = prayers.find((p) => p.litany)}
		{#if prayer}
			<div class="pointer-events-none invisible fixed inset-0 grid grid-rows-[minmax(0,1fr)_46px] font-serif" aria-hidden="true" inert>
				{@render sheet(prayer, 0, 2, true)}
			</div>
		{/if}
	{/if}

	<TvDialog id="read" label={open?.title ?? 'Prayer'} placement="full" returnTo="after/p{lastRead}">
		{#if at && open}
			{@const n = counts[at.item]}
			<div class="grid h-full grid-rows-[minmax(0,1fr)_46px] font-serif text-ink">
				{@render sheet(open, at.page, n)}
				<footer class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 border-t border-rule px-7 text-[17px] text-soft">
					<div class="flex min-w-0 justify-start">
						<button type="button" tabindex="-1" class="flex h-[32px] cursor-pointer items-center gap-1.5 rounded-full border-0 bg-transparent px-2.5 font-serif text-[17px] whitespace-nowrap text-soft" onclick={() => turn(-1)}>
							<ChevronLeft size={18} aria-hidden="true" class="shrink-0 text-gold" />{before}
						</button>
					</div>
					<Keys hints={[['OK', okDoes], ['Back', 'List']]} />
					<div class="flex min-w-0 justify-end">
						<button
							type="button"
							class={cn(
								'flex h-[32px] cursor-pointer items-center gap-1.5 rounded-full border-0 bg-transparent pr-1.5 pl-3 font-serif text-[17px] whitespace-nowrap text-ink [--tv-focus-lift:1] [--tv-focus-width:3px] focus-visible:bg-gold focus-visible:text-on-gold focus-visible:[&_svg]:text-on-gold',
								lastPage && 'font-[650]'
							)}
							onclick={() => turn(1)}
							{@attach tvItem({ id: 'next', onArrow })}
						>
							{after}<ChevronRight size={18} aria-hidden="true" class="shrink-0 text-gold" />
						</button>
					</div>
				</footer>
			</div>
		{/if}
	</TvDialog>
{:else}
	<Page narrow>
		<div>
			<Button size="sm" variant="ghost" class="-ml-2 px-2.5" onclick={closeOverlay}>
				<ChevronLeft size={16} aria-hidden="true" /> Mysteries
			</Button>
		</div>
		<header class="flex flex-col gap-1.5">
			<h1 class="m-0 text-[30px] leading-[1.1] font-semibold tracking-[-0.015em] md:text-[36px]">After the Rosary</h1>
			<p class="m-0 text-base text-soft italic">In the order of the chapel card. No recording says these prayers: we read them aloud together.</p>
		</header>
		<div class="doc flex flex-col gap-7">
			{#each prayers as prayer, i (prayer.id)}
				<section class="flex flex-col gap-3 border-t border-rule pt-5">
					<h2 class="m-0 flex flex-wrap items-baseline gap-x-3 text-[24px] leading-tight font-semibold">
						<span><span class="mr-2 text-[17px] font-normal text-faint tabular-nums">{i + 1}</span>{prayer.title}</span>
						{#if prayer.litany}<small class="text-[15px] font-normal text-faint italic">because it is {month}</small>{/if}
						{#if prayer.note}<small class="text-[15px] font-normal text-faint italic">{prayer.note}</small>{/if}
					</h2>
					{#if prayer.together}<p class="m-0 text-[15px] text-faint">All together</p>{/if}
					{#if prayer.litany}
						<ul class="flow still">{@render rows(prayer.litany)}</ul>
						{@render lamb()}
						{@render blocks(litanyClose(prayer.litany))}
					{:else}
						{#each prayer.pages as part, k (k)}{@render blocks(part, prayer.together)}{/each}
					{/if}
				</section>
			{/each}
		</div>
		<div class="border-t border-rule pt-5">
			<Button variant="primary" onclick={finish}>Finish</Button>
		</div>
	</Page>
{/if}

<style>
	/* A litany: rows flowing down columns, a screen at a time. */
	.flow {
		position: relative;
		height: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
		column-count: var(--cols);
		column-gap: 36px;
		column-fill: auto;
		font-size: 20px;
		line-height: 1.16;
		transform: translateX(calc(var(--page, 0) * -1 * (100% + 36px)));
	}
	.flow :global(li) {
		break-inside: avoid;
		padding: var(--pad, 5px) 0 var(--pad, 5px) 16px;
		text-indent: -16px;
		border-bottom: 1px solid var(--rule);
	}
	.flow :global(li i) {
		display: block;
		text-indent: 0;
	}
	.flow :global(li i),
	.flow :global(li em),
	.lamb :global(i) {
		font-style: italic;
		color: var(--rubric);
	}
	/* On a phone or a computer the litany is simply a list to scroll, in two columns where there is room. */
	.flow.still {
		height: auto;
		column-count: 1;
		column-fill: balance;
		font-size: 18px;
		line-height: 1.25;
		transform: none;
	}
	@media (min-width: 640px) {
		.flow.still {
			column-count: 2;
		}
	}

	.lamb {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0 36px;
		margin: 0;
		padding: 0 0 12px;
		list-style: none;
		font-size: calc(20px * var(--fit, 1));
		line-height: 1.16;
		border-bottom: 1px solid var(--rule);
	}
	.lamb :global(i) {
		display: block;
	}

	/* Lines said in turn, each with who says it. */
	.lines {
		display: flex;
		flex-direction: column;
		gap: calc(7px * var(--fit, 1));
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: calc(var(--size, 23.5px) * var(--fit, 1));
		line-height: 1.28;
	}
	.lines :global(li) {
		display: grid;
		grid-template-columns: 62px minmax(0, 1fr);
		gap: 14px;
		align-items: baseline;
	}
	.lines.together :global(li) {
		display: block;
	}
	.lines :global(.lab) {
		font-size: 17px;
		font-weight: 650;
		color: var(--faint);
		text-align: right;
	}
	.lines :global(.all) {
		font-weight: 600;
	}
	.lines :global(.gap) {
		margin-top: calc(8px * var(--fit, 1));
	}
	.prose {
		margin: 0;
		max-width: 66ch;
		font-size: calc(var(--size, 23.5px) * var(--fit, 1));
		line-height: 1.4;
		text-wrap: pretty;
	}
	.prose :global(b) {
		font-weight: 650;
	}

	.doc {
		--size: 19px;
	}
	.doc .lamb {
		grid-template-columns: 1fr;
		gap: 8px;
		font-size: 18px;
	}
	@media (min-width: 640px) {
		.doc .lamb {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 0 28px;
		}
	}
</style>
