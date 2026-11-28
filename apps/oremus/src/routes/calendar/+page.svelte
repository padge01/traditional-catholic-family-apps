<script lang="ts">
	import { url } from '@family/web-shell/paths';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { CalendarDays, ChevronLeft, ChevronRight, Cross, Sun, TreeDeciduous } from '@lucide/svelte';
	import { tvArea, tvItem } from '@family/tv-kit';
	import { Badge, Button, Chip, ChipStrip, Page, SegmentedControl, cn } from '@family/ui';
	import LiturgicalWheel from '#lib/LiturgicalWheel.svelte';
	import { cellDayName } from '#lib/core/feastName.js';
	import { getMonth } from '#lib/core/ordo.js';
	import { favoriteDate } from '#lib/core/saints.js';
	import { monthDevotionFor } from '#lib/core/seasons.js';
	import ordoManifest from '#lib/core/data/ordo/manifest.json';

	let { data } = $props();
	const tv = $derived(page.url.searchParams.has('tv'));
	const tvParam = $derived(tv ? '&tv' : '');
	const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

	// Prev/Next month stay on this screen: the address follows along without adding history. The month
	// is kept with the history entry too: coming Back from a day, the page is loaded as it first opened.
	let shown = $derived(page.state.calendar ?? { year: data.cal.year, month: data.cal.month });
	const cal = $derived(shown.year === data.cal.year && shown.month === data.cal.month ? data.cal : getMonth(shown.year, shown.month));
	const hasToday = $derived(cal.cells.some((c) => c.isToday));
	const ym = (o: { year: number; month: number }) => `${o.year}-${String(o.month).padStart(2, '0')}`;

	// Month grid, or the circular Liturgical Year Wheel (bundled for the years in manifest.json).
	type View = 'month' | 'wheel';
	let view = $derived<View>(page.state.calendar?.view ?? (page.url.searchParams.get('view') === 'wheel' ? 'wheel' : 'month'));
	const WHEELS: number[] = ordoManifest.wheels;
	// The shown year's wheel, else the nearest one bundled.
	const wheelYear = $derived(
		WHEELS.includes(shown.year) ? shown.year : [...WHEELS].sort((a, b) => Math.abs(a - shown.year) - Math.abs(b - shown.year))[0]
	);
	const wheelIdx = $derived(WHEELS.indexOf(wheelYear));
	const monthDevotion = $derived(monthDevotionFor(`${cal.year}-${String(cal.month).padStart(2, '0')}-01`));

	/** The box the days scroll in on TV. */
	let days = $state<HTMLElement>();

	function go(o: { year: number; month: number }, v: View) {
		days?.scrollTo(0, 0); // another month starts at its first week
		shown = o;
		view = v;
		const wheel = v === 'wheel' ? '&view=wheel' : '';
		const calendar = { year: o.year, month: o.month, view: v };
		goto(url(`/calendar?month=${ym(o)}${wheel}${tvParam}`), { shallow: true, replace: true, state: { ...page.state, calendar } });
	}
	const showMonth = (o: { year: number; month: number }) => go(o, view);
	const showView = (v: View) => go(v === 'wheel' && wheelYear !== shown.year ? { year: wheelYear, month: 1 } : shown, v);
	const showWheelYear = (year: number) => go({ year, month: year === shown.year ? shown.month : 1 }, 'wheel');

	function describe(c: (typeof cal.cells)[number]) {
		const when = new Date(`${c.date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
		return `${when}: ${c.title || 'Feria'}, ${c.colorName}${c.holyDay ? ', Holy Day of Obligation' : ''}${c.isToday ? ' (today)' : ''}`;
	}

	const stepBtn = 'tv:h-8';
</script>

<svelte:head><title>{view === 'wheel' ? `Liturgical Year ${wheelYear}` : cal.label} · Oremus</title></svelte:head>

<!-- On TV the page keeps to the screen: a month's name and Prev/Next stay put, and its days scroll under them. -->
<Page class={cn('gap-3 tv:gap-1.5', view === 'month' && 'tv:h-full tv:min-h-0 tv:pb-3')}>
	{#if WHEELS.length}
		<!-- The area is the whole row, not the control in its middle: from Prev or Next below it, Up then
		     finds it before the menu bar. -->
		<div class="flex justify-center print:hidden" {@attach tvArea({ id: 'views', stop: ['left', 'right'], autofocus: view === 'wheel' })}>
			<SegmentedControl
				value={view}
				onValueChange={showView}
				label="Calendar view"
				size={tv ? 'sm' : 'md'}
				items={[
					{ value: 'month', label: 'Month', icon: CalendarDays },
					{ value: 'wheel', label: 'Liturgical Wheel', icon: Sun }
				]}
				itemAttach={(v) => tvItem({ id: `view-${v}` })}
				itemProps={(v) => ({ 'data-tv-preferred': v === view ? '' : undefined })}
			/>
		</div>
	{/if}

	{#if view === 'wheel' && WHEELS.length}
		<div class="grid grid-cols-[1fr_auto_1fr] items-center gap-3 print:hidden" {@attach tvArea({ id: 'years', stop: ['left', 'right'] })}>
			<div class="flex justify-start">
				{#if wheelIdx > 0}
					<Button size="sm" class={stepBtn} onclick={() => showWheelYear(WHEELS[wheelIdx - 1])} aria-label="Previous year" {@attach tvItem({ id: 'prev-year' })}>
						<ChevronLeft size={18} aria-hidden="true" />
						{WHEELS[wheelIdx - 1]}
					</Button>
				{/if}
			</div>
			<h1 class="m-0 text-center text-[24px] leading-tight font-semibold tracking-[-0.015em] md:text-[clamp(24px,3vw,34px)] tv:text-2xl" aria-live="polite">
				The Liturgical Year {wheelYear}
			</h1>
			<div class="flex justify-end">
				{#if wheelIdx < WHEELS.length - 1}
					<Button size="sm" class={stepBtn} onclick={() => showWheelYear(WHEELS[wheelIdx + 1])} aria-label="Next year" {@attach tvItem({ id: 'next-year' })}>
						{WHEELS[wheelIdx + 1]}
						<ChevronRight size={18} aria-hidden="true" />
					</Button>
				{/if}
			</div>
		</div>

		<LiturgicalWheel year={wheelYear} {tv} {tvParam} />
	{:else}
		<div class="grid grid-cols-[auto_1fr_auto] items-center gap-3" {@attach tvArea({ id: 'months', stop: ['left', 'right'] })}>
			<Button size="sm" class={cn('w-9 px-0 sm:w-auto sm:px-3.5', stepBtn)} onclick={() => showMonth(cal.prev)} aria-label="Previous month" {@attach tvItem({ id: 'prev' })}>
				<ChevronLeft size={18} aria-hidden="true" /><span class="hidden sm:inline">Prev</span>
			</Button>
			<h1 class="m-0 text-center text-[26px] leading-tight font-semibold tracking-[-0.015em] md:text-[clamp(24px,3vw,34px)] tv:text-2xl" aria-live="polite">{cal.label}</h1>
			<Button size="sm" class={cn('w-9 px-0 sm:w-auto sm:px-3.5', stepBtn)} onclick={() => showMonth(cal.next)} aria-label="Next month" {@attach tvItem({ id: 'next' })}>
				<span class="hidden sm:inline">Next</span><ChevronRight size={18} aria-hidden="true" />
			</Button>
		</div>

		{#if !tv}{@render favourites()}{/if}

		<div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rule bg-surface/70 px-3.5 py-2.5 tv:hidden print:hidden">
			<div class="flex min-w-0 flex-wrap items-center gap-2 text-sm text-soft">
				<Badge variant="gold" size="sm">{monthDevotion.monthName}</Badge>
				<span class="font-medium text-ink">{monthDevotion.title}</span>
				<span class="hidden text-faint italic lg:inline">— {monthDevotion.blurb}</span>
			</div>
			<div class="flex flex-wrap items-center gap-1.5">
				<Button size="xs" variant="secondary" href={url('/jesse-tree')}>
					<TreeDeciduous size={14} aria-hidden="true" />
					<span>Advent · Jesse Tree</span>
				</Button>
				<Button size="xs" variant="secondary" href={url('/stations')}>
					<Cross size={14} aria-hidden="true" />
					<span>Lent · Stations of the Cross</span>
				</Button>
			</div>
		</div>

		<div class="hidden grid-cols-7 gap-1.5 px-1 font-sc text-[13.5px] leading-none text-faint md:grid tv:grid" aria-hidden="true">
			{#each WEEKDAYS as wd (wd)}
				<span>{wd.slice(0, 3)}</span>
			{/each}
		</div>

		<!-- The remote's area is the box that scrolls, not the days inside it: it stays where it is on the
		     screen, so Down from Prev or Next always finds it. -->
		<div
			bind:this={days}
			class="contents tv:-mx-1.5 tv:flex tv:min-h-0 tv:flex-1 tv:flex-col tv:gap-2.5 tv:overflow-y-auto tv:p-1.5 tv:no-scrollbar"
			{@attach tvArea({ id: 'cal', autofocus: true })}
		>
			<ol class="tv-tight m-0 grid list-none grid-cols-1 gap-1.5 p-0 md:grid-cols-7 md:auto-rows-[minmax(76px,auto)] tv:grid-cols-7 tv:auto-rows-[minmax(64px,auto)]">
				{#each Array(cal.leadingBlanks) as _, idx (idx)}
					<li class="hidden md:block tv:block" aria-hidden="true"></li>
				{/each}
				{#each cal.cells as c, i (c.date)}
					{@const major = c.rank === '1' || c.rank === '2'}
					<li class="flex min-w-0">
						<a
							class={cn(
								'tv-own-size flex min-w-0 flex-1 items-center gap-3 overflow-hidden rounded-xl border border-rule bg-surface px-3 py-2.5 text-ink no-underline transition-colors hover:border-gold',
								'md:flex-col md:items-stretch md:gap-1 md:rounded-lg md:px-2.5 md:py-2 tv:flex-col tv:items-stretch tv:gap-0.5 tv:rounded-lg tv:px-2 tv:py-1.5',
								c.isToday && 'border-2 border-gold bg-well'
							)}
							href={url(`/?date=${c.date}${tvParam}`)}
							aria-label={describe(c)}
							aria-current={c.isToday ? 'date' : undefined}
							data-tv-preferred={!hasToday && i === 0 ? '' : undefined}
							{@attach tvItem({ id: c.date })}
						>
							<span class="flex w-[88px] shrink-0 items-center gap-2 md:w-auto md:justify-between md:gap-1 tv:w-auto tv:justify-between">
								<span class="order-first flex shrink-0 items-center gap-1 md:order-last tv:order-last">
									<!-- The colour in words beside its dot: never by colour alone. -->
									<span class="hidden text-[12px] leading-none text-faint md:inline tv:inline tv:text-[13px]">{c.colorName}</span>
									<span class="size-2 shrink-0 rounded-full ring-1 ring-black/10" style:background={c.colorAccent} aria-hidden="true"></span>
								</span>
								<strong class="w-6 text-right text-[15px] tabular-nums md:w-auto md:text-left tv:text-base">{c.day}</strong>
								<span class="text-[13px] text-faint md:hidden tv:hidden">{WEEKDAYS[c.weekday].slice(0, 3)}</span>
							</span>
							<span
								class={cn(
									'line-clamp-2 min-w-0 flex-1 text-[15px] leading-tight [overflow-wrap:anywhere] md:line-clamp-none md:flex-none md:text-[12.5px] tv:line-clamp-none tv:flex-none tv:text-[13.5px] tv:leading-[1.2]',
									major ? 'font-semibold text-ink' : 'text-soft'
								)}>{cellDayName(c.title)}</span
							>
							<span class="flex shrink-0 flex-col items-end gap-0.5 text-[12px] text-faint md:mt-auto md:flex-row md:items-center md:text-[11px] tv:mt-auto tv:flex-row">
								<span class="md:hidden tv:hidden">{c.colorName}</span>
								{#if c.holyDay}<span class="font-sc text-[13px] leading-none tracking-[0.04em] text-rubric">Holy Day</span>{/if}
							</span>
						</a>
					</li>
				{/each}
			</ol>
			{#if tv}{@render favourites()}{/if}
		</div>
	{/if}
</Page>

{#snippet favourites()}
	<ChipStrip label="Favourite feasts" class="border-b border-rule pb-2.5 tv:shrink-0 tv:border-b-0 tv:pb-0 md:flex-wrap md:overflow-visible" {@attach tvArea({ id: 'favs' })}>
		{#each data.favorites as f (f.md)}
			<Chip href={url(`/?date=${favoriteDate(f.md, cal.year)}${tvParam}`)} class="tv:h-8 tv:text-[14.5px]" {@attach tvItem({ id: f.md })}>{f.label}</Chip>
		{/each}
	</ChipStrip>
{/snippet}
