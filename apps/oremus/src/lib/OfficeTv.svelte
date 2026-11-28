<!--
  Missal & Breviary on the TV: one screen, nothing to scroll. Side-by-side Latin and English (or
  either language on its own), read a page at a time with ◀ ▶ or OK just like the Litanies and
  Daily Prayers. Down reaches the bar at the foot to switch Breviary/Mass, Hour, Language, or Day.
-->
<script lang="ts">
	import { ChevronLeft, ChevronRight } from '@lucide/svelte';
	import { closeOverlay, openOverlay, setKeyHints, TvDialog, tvArea, tvItem, type Direction } from '@family/tv-kit';
	import { Page, cn } from '@family/ui';
	import Keys from '#lib/Keys.svelte';
	import OfficeRows from '#lib/OfficeRows.svelte';
	import Pages from '#lib/Pages.svelte';
	import { HOURS, type HourId } from '#lib/core/breviary.js';
	import type { OfficeMode, OfficeRow } from '#lib/core/office.js';
	import type { OremusDay } from '#lib/core/ordo.js';

	interface Props {
		day: OremusDay;
		shortDate: string;
		view: 'mass' | 'breviary';
		hour: HourId;
		mode: OfficeMode;
		vernacular: string;
		vernacularName: string;
		massNames: string[];
		massIndex: number;
		rows: OfficeRow[] | null;
		loading: boolean;
		emptyNote: string;
		onView: (v: 'mass' | 'breviary') => void;
		onHour: (h: HourId) => void;
		onMassIndex: (i: number) => void;
		onMode: (m: OfficeMode) => void;
		onDate: (iso: string | null) => void;
	}
	let { day, shortDate, view, hour, mode, vernacular, vernacularName, massNames, massIndex, rows, loading, emptyNote, onView, onHour, onMassIndex, onMode, onDate }: Props = $props();

	let pg = $state(0);
	let pages = $state(1);

	// Reset to page 1 whenever the hour, view, language, Mass, or day changes.
	$effect(() => {
		void day.date;
		void view;
		void hour;
		void massIndex;
		void mode;
		pg = 0;
	});

	$effect(() => setKeyHints([]));

	const hourInfo = $derived(HOURS.find((h) => h.id === hour) ?? HOURS[0]);
	const modeLabel = $derived(mode === 'both' ? 'LA · EN' : mode === 'latin' ? 'Latin' : 'English');
	const nextMode = (): OfficeMode => (mode === 'both' ? 'vernacular' : mode === 'vernacular' ? 'latin' : 'both');

	function turn(d: 1 | -1) {
		if (d > 0 && pg < pages - 1) pg++;
		else if (d < 0 && pg > 0) pg--;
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

	let zone = $state<'reading' | 'controls' | 'menu'>('reading');
	function focusin(e: FocusEvent) {
		const key = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-tv-key]')?.dataset.tvKey ?? '';
		zone = key.startsWith('reading/') ? 'reading' : key.startsWith('controls/') ? 'controls' : 'menu';
	}
	const hints = $derived<[string, string][]>(
		zone === 'menu'
			? [['▼', 'Go to the page']]
			: zone === 'controls'
				? [['OK', 'Choose'], ['▲', 'Reading']]
				: [['◀ ▶', pages > 1 ? 'Turn page' : 'Reading'], ['▼', 'Options']]
	);

	function pickHour(h: HourId) {
		onHour(h);
		closeOverlay();
	}

	const pill =
		'flex h-[34px] min-w-0 cursor-pointer items-center gap-1.5 rounded-full border border-rule bg-transparent px-3 font-serif text-[16px] leading-tight whitespace-nowrap text-ink [--tv-focus-lift:1] focus-visible:border-gold focus-visible:bg-gold focus-visible:text-on-gold focus-visible:[&_*]:text-on-gold';
</script>

<svelte:document onfocusin={focusin} />

<Page class="tv:h-full tv:gap-0 tv:p-0">
	<div class="grid h-full min-h-0 grid-rows-[auto_minmax(0,1fr)_52px]">
		<header class="flex items-baseline justify-between gap-4 border-b border-rule px-9 pt-2 pb-1.5">
			<div class="flex min-w-0 items-baseline gap-2.5">
				<span class="shrink-0 font-sc text-[14.5px] tracking-[0.06em] text-gold">
					{view === 'breviary' ? hourInfo.name : 'Mass Readings'}
				</span>
				<h1 class="m-0 truncate text-[22px] leading-tight font-semibold text-ink">{day.feastTitle}</h1>
				<span class="shrink-0 text-[15px] text-faint italic">{shortDate}</span>
			</div>
			{#if rows?.length}
				<span class="flex shrink-0 items-center gap-2.5 text-[15.5px] whitespace-nowrap text-soft tabular-nums">
					Page {pg + 1} of {pages}
					{#if pages > 1 && pages <= 10}
						<span class="inline-flex gap-1" aria-hidden="true">
							{#each { length: pages }, i (i)}
								<i class={cn('h-[8px] rounded-full border-[1.5px]', i === pg ? 'w-[18px] border-gold bg-gold' : 'w-[8px] border-faint')}></i>
							{/each}
						</span>
					{/if}
				</span>
			{/if}
		</header>

		<div class="flex min-h-0 flex-col px-7 py-2" {@attach tvArea({ id: 'reading', autofocus: true })}>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
			<div
				class="flex min-h-0 flex-1 flex-col rounded-xl px-2.5 py-1.5 outline-none [--tv-focus-lift:1] [--tv-focus-shadow:0_0_0_0_transparent] [--tv-focus-width:3px] [--tv-focus:var(--gold)]"
				role="group"
				aria-label="{view === 'breviary' ? hourInfo.name : 'Mass Readings'}, page {pg + 1} of {pages}"
				tabindex="0"
				onkeydown={onTextKey}
				data-tv-preferred
				{@attach tvItem({ id: 'text', onArrow: onTextArrow })}
			>
				{#if loading}
					<div class="grid flex-1 place-items-center text-[19px] text-faint italic">
						Opening the {view === 'breviary' ? 'Breviary' : 'Missal'}…
					</div>
				{:else if !rows?.length}
					<div class="grid flex-1 place-items-center text-center text-[19px] text-soft">
						<p class="m-0 max-w-[46ch]">{emptyNote}</p>
					</div>
				{:else}
					{#key `${day.date}:${view}:${hour}:${massIndex}:${mode}`}
						<Pages page={pg} bind:count={pages} class="flex-1">
							<OfficeRows {rows} {mode} lang={view === 'breviary' ? 'en' : vernacular} langName={view === 'breviary' ? 'English' : vernacularName} tv />
						</Pages>
					{/key}
				{/if}
			</div>
		</div>

		<footer
			class="tv-tight grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-t border-rule px-7"
			{@attach tvArea({ id: 'controls', stop: ['left', 'right', 'down'] })}
		>
			<div class="flex min-w-0 items-center gap-2">
				<button
					type="button"
					class={pill}
					onclick={() => onView(view === 'breviary' ? 'mass' : 'breviary')}
					aria-label="Switch between Breviary and Mass Readings"
					{@attach tvItem({ id: 'view' })}
				>
					<b class="font-[650]">{view === 'breviary' ? 'Breviary' : 'Mass'}</b>
				</button>
				{#if view === 'breviary'}
					<button
						type="button"
						class={pill}
						onclick={() => openOverlay('hour')}
						aria-label="Hour: {hourInfo.name}. Choose another hour"
						{@attach tvItem({ id: 'hour' })}
					>
						<span class="text-soft">Hour</span><b class="font-[650]">{hourInfo.name}</b>
					</button>
				{:else if massNames.length > 1}
					<button
						type="button"
						class={pill}
						onclick={() => onMassIndex((massIndex + 1) % massNames.length)}
						aria-label="Mass {massIndex + 1} of {massNames.length}: {massNames[massIndex] || `Mass ${massIndex + 1}`}. Switch Mass"
						{@attach tvItem({ id: 'mass-which' })}
					>
						<b class="font-[650]">Mass {massIndex + 1}/{massNames.length}</b>
					</button>
				{/if}
				<button
					type="button"
					class={pill}
					onclick={() => onMode(nextMode())}
					aria-label="Language: {modeLabel}. Switch layout"
					{@attach tvItem({ id: 'lang' })}
				>
					<b class="font-[650]">{modeLabel}</b>
				</button>
			</div>

			<div class="flex min-w-0 justify-center overflow-hidden"><Keys {hints} /></div>

			<div class="flex min-w-0 items-center justify-end gap-2">
				<button type="button" class={pill} onclick={() => onDate(day.prevDate)} aria-label="Previous day" {@attach tvItem({ id: 'prev-day' })}>
					<ChevronLeft size={16} aria-hidden="true" class="shrink-0 text-gold" /><span>Prev</span>
				</button>
				{#if !day.isToday}
					<button type="button" class={pill} onclick={() => onDate(null)} {@attach tvItem({ id: 'today' })}>Today</button>
				{/if}
				<button type="button" class={pill} onclick={() => onDate(day.nextDate)} aria-label="Next day" {@attach tvItem({ id: 'next-day' })}>
					<span>Next</span><ChevronRight size={16} aria-hidden="true" class="shrink-0 text-gold" />
				</button>
			</div>
		</footer>
	</div>
</Page>

<TvDialog id="hour" label="Hour of the Office">
	<div class="flex w-[min(92vw,540px)] flex-col gap-3 font-serif text-ink">
		<h2 class="m-0 text-[26px] leading-tight font-semibold">Hour of the Divine Office</h2>
		<div class="grid grid-cols-2 gap-2">
			{#each HOURS as h (h.id)}
				<button
					type="button"
					class={cn(
						'flex h-[48px] cursor-pointer items-center justify-between gap-2 rounded-[13px] border border-rule bg-surface px-4 text-left font-serif text-[19px] text-ink [--tv-focus-lift:1] focus-visible:border-gold focus-visible:bg-gold/14',
						hour === h.id && 'border-gold font-semibold'
					)}
					data-tv-preferred={hour === h.id ? '' : undefined}
					onclick={() => pickHour(h.id)}
					{@attach tvItem({ id: h.id })}
				>
					<span>{h.name}</span>
					<span class="text-[14px] text-faint italic">{h.latin}</span>
				</button>
			{/each}
		</div>
	</div>
</TvDialog>
