<script lang="ts">
	import { url } from '@family/web-shell/paths';
	import { ToggleGroup } from 'bits-ui';
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { ChevronLeft, ChevronRight, Printer } from '@lucide/svelte';
	import { focusItem, settled, tvArea, tvItem, type Direction } from '@family/tv-kit';
	import { Badge, Button, Page, cn } from '@family/ui';
	import FamilyRecording from '#lib/FamilyRecording.svelte';
	import Icons from '#lib/Icons.svelte';
	import Keys from '#lib/Keys.svelte';
	import Pages from '#lib/Pages.svelte';
	import { dialogOpen } from '#lib/dialogs.js';
	import { prefs } from '#lib/prefs.svelte.js';
	import { STATIONS, STATION_VERSICLE } from '#lib/core/stations.js';

	const tv = $derived(page.url.searchParams.has('tv'));
	const tvParam = $derived(tv ? '&tv' : '');
	let railEl = $state<HTMLElement | null>(null);

	function parseStation(raw: string | null): number {
		const n = Number(raw);
		return Number.isInteger(n) && n >= 1 && n <= STATIONS.length ? n - 1 : 0;
	}

	let activeIdx = $derived(parseStation(page.url.searchParams.get('n')));
	const station = $derived(STATIONS[activeIdx] ?? STATIONS[0]);
	const prevStation = $derived(activeIdx > 0 ? STATIONS[activeIdx - 1] : null);
	const nextStation = $derived(activeIdx < STATIONS.length - 1 ? STATIONS[activeIdx + 1] : null);
	const keySlug = $derived(`station/${String(station.number).padStart(2, '0')}`);

	// On the TV each station fits one screen, turning pages with ◀ ▶ or OK before moving to the next station.
	let pg = $state(0);
	let pages = $state(1);

	function selectIdx(idx: number) {
		const clamped = Math.max(0, Math.min(STATIONS.length - 1, idx));
		if (clamped === activeIdx) return;
		pg = 0;
		activeIdx = clamped;
		goto(url(`/stations?n=${clamped + 1}${tvParam}`), { shallow: true, replace: true, state: page.state });
		tick().then(() => showChip(clamped));
	}

	function showChip(idx: number) {
		railEl?.querySelector<HTMLElement>(`[data-station-idx="${idx}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' });
	}

	async function step(idx: number, focusRail = false) {
		selectIdx(idx);
		if (!focusRail) return;
		await settled();
		if (tv) focusItem('rail', String(activeIdx + 1));
	}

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
		if ((e.target as Element | null)?.closest?.('a, button, input, summary')) return;
		if (e.key === 'ArrowRight' || e.key === 'PageDown') {
			if (nextStation) {
				e.preventDefault();
				step(activeIdx + 1);
			}
		} else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
			if (prevStation) {
				e.preventDefault();
				step(activeIdx - 1);
			}
		}
	}
</script>

<svelte:head><title>Station {station.roman}: {station.title} · Stations of the Cross · Oremus</title></svelte:head>
<svelte:window onkeydown={keydown} />

<Page class="gap-5 tv:h-full tv:min-h-0 tv:gap-2 tv:pb-4">
	<nav
		class="-mx-4 shrink-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border-b border-rule pb-2 sm:mx-0 tv:pb-1 print:hidden"
		aria-label="Stations of the Cross"
	>
		<ToggleGroup.Root
			type="single"
			rovingFocus={false}
			bind:ref={railEl}
			bind:value={
				() => String(station.number),
				(val) => {
					const n = Number(val);
					if (n >= 1 && n <= STATIONS.length) selectIdx(n - 1);
				}
			}
			aria-label="Station number"
			class="tv-tight flex scroll-px-6 items-center gap-1.5 px-4 py-1 sm:px-1 tv:justify-center tv:gap-2 tv:py-1.5"
			{@attach tvArea({ id: 'rail', stop: ['left', 'right'] })}
		>
			{#each STATIONS as item, idx (item.number)}
				<ToggleGroup.Item
					value={String(item.number)}
					class={cn(
						'no-tv-tick inline-flex h-9 min-w-9 shrink-0 scroll-m-6 items-center justify-center rounded-full border-[1.5px] border-rule bg-surface/50 px-2.5 font-sc text-sm leading-none font-medium text-faint transition-colors duration-150 ease-paper select-none hover:border-gold hover:text-ink',
						'pointer-coarse:h-10 pointer-coarse:min-w-10 tv:h-8.5 tv:min-w-10 tv:text-[15px]',
						idx <= activeIdx && 'text-ink',
						'data-[state=on]:border-gold data-[state=on]:bg-gold data-[state=on]:font-bold data-[state=on]:text-on-gold data-[state=on]:shadow-gold'
					)}
					aria-current={idx === activeIdx ? 'true' : undefined}
					aria-label="Station {item.roman}: {item.title}"
					data-station-idx={idx}
					onfocus={() => {
						if (tv) selectIdx(idx);
						showChip(idx);
					}}
					title="Station {item.roman}: {item.title}"
					{@attach tvItem({ id: String(item.number) })}
				>
					{item.roman}
				</ToggleGroup.Item>
			{/each}
		</ToggleGroup.Root>
	</nav>

	<section class="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:items-start lg:gap-[clamp(24px,4.5vw,56px)] tv:min-h-0 tv:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] tv:grid-rows-[minmax(0,1fr)] tv:items-stretch tv:gap-8 print:hidden">
		<figure class="order-2 m-0 flex min-w-0 flex-col items-center gap-2 lg:order-none tv:order-none tv:justify-center">
			<div class="w-fit max-w-full overflow-hidden rounded-xl border border-gold/35 bg-surface p-1.5 shadow-paper lg:rounded-[10px] lg:p-[7px] tv:rounded-[10px] tv:p-[7px]">
				<img
					src={url(`/media/art/${station.art}`)}
					alt="Station {station.roman}: {station.title}"
					class="block h-auto max-h-[300px] w-auto max-w-full rounded-lg object-contain sm:max-h-[360px] lg:max-h-[60vh] lg:rounded-[5px] tv:max-h-[52vh] tv:rounded-[5px]"
				/>
			</div>
			<figcaption class="text-center text-[13.5px] text-faint italic">{station.artCredit}</figcaption>
		</figure>

		<div class="contents min-w-0 flex-col gap-3 lg:flex lg:max-w-[60ch] tv:flex tv:min-h-0 tv:max-w-none tv:justify-center tv:gap-2.5">
			<div class="contents tv:flex tv:min-h-0 tv:flex-1 tv:flex-col" {@attach tvArea({ id: 'reading', autofocus: true })}>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
			<div
				class="contents rounded-xl outline-none [--tv-focus-lift:1] tv:-mx-2.5 tv:flex tv:min-h-0 tv:flex-1 tv:flex-col tv:gap-2.5 tv:px-2.5 tv:py-2"
				role={tv ? 'group' : undefined}
				aria-label={tv ? `Station ${station.roman}: ${station.title}` : undefined}
				tabindex={tv ? 0 : undefined}
				onkeydown={tv ? onTextKey : undefined}
				data-tv-preferred={tv ? '' : undefined}
				{@attach tvItem({ id: 'text', onArrow: onTextArrow, disabled: !tv })}
			>
				<header class="order-1 flex flex-col gap-2 lg:order-none tv:order-none">
					<div class="flex flex-wrap items-center gap-2 text-[15px] text-soft">
						<Badge variant="rubric" size="md">Station {station.roman} of XIV</Badge>
						<span class="font-sc text-[13.5px] tracking-[0.05em] text-faint">Via Crucis · Lent</span>
					</div>
					<h1 class="m-0 text-[30px] leading-[1.1] font-semibold tracking-[-0.015em] text-balance md:text-[clamp(28px,3.2vw,40px)] tv:text-[32px]">
						{station.title}
					</h1>
				</header>

				{#snippet words()}
					<div class="rounded-xl border border-rule bg-surface/75 px-3.5 py-2.5 text-[15.5px] leading-snug text-soft italic tv:py-2 tv:text-[15px]" lang={prefs.latin ? 'la' : 'en'}>
						<p class="m-0 font-medium text-ink">{prefs.latin ? STATION_VERSICLE.laV : STATION_VERSICLE.enV}</p>
						<p class="m-0 mt-0.5">{prefs.latin ? STATION_VERSICLE.laR : STATION_VERSICLE.enR}</p>
					</div>

					<blockquote class="m-0 border-l-2 border-gold pl-3.5">
						<p class="m-0 text-[16.5px] leading-[1.4] text-soft italic">“{station.scripture}”</p>
						<cite class="mt-0.5 block text-[13px] text-faint not-italic">{station.reference}</cite>
					</blockquote>

					<p class="m-0 text-lg leading-[1.52] text-ink lg:text-[clamp(18px,1.65vw,20px)] tv:text-[18.5px] tv:leading-[1.42]">
						{station.meditation}
					</p>

					<p class="m-0 rounded-2xl border border-gold/30 bg-gold/8 p-3 text-[15.5px] leading-[1.42] text-soft tv:p-2.5">
						<span class="mr-1 font-semibold text-ink">Look closely:</span>
						{station.lookFor}
					</p>

					<p class="m-0 flex items-center gap-2 text-[17.5px] text-gold italic tv:text-[16.5px]">
						<span class="inline-flex shrink-0"><Icons name="cross" size={14} /></span>
						<span>{station.prayer}</span>
					</p>
				{/snippet}
				{#if tv}
					<Pages page={pg} bind:count={pages} class="[&_.flow>*+*]:mt-2">{@render words()}</Pages>
					<div class="flex items-center justify-between gap-4">
						<Keys hints={[['◀ ▶', pages > 1 ? 'Page, then station' : 'Station'], ['▼', 'More']]} />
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
					<div class="order-3 flex flex-col gap-3 lg:order-none">{@render words()}</div>
				{/if}
			</div>
			</div>

			<div class="order-4 lg:order-none tv:order-none tv:shrink-0">
				<div class="tv-tight flex flex-col gap-2 border-t border-rule pt-3 sm:flex-row sm:flex-wrap sm:items-center tv:flex-row tv:flex-wrap tv:pt-2" {@attach tvArea({ id: 'steps' })}>
					<div class="grid grid-cols-2 gap-2 sm:contents tv:contents">
						<Button size="sm" class="w-full sm:w-auto" disabled={!prevStation} onclick={() => step(activeIdx - 1)} {@attach tvItem({ id: 'prev', disabled: !prevStation })}>
							<ChevronLeft size={16} aria-hidden="true" /> Prev Station
						</Button>
						<Button variant="primary" size="sm" class="w-full sm:w-auto" disabled={!nextStation} onclick={() => step(activeIdx + 1)} data-tv-preferred {@attach tvItem({ id: 'next', disabled: !nextStation })}>
							Next Station <ChevronRight size={16} aria-hidden="true" />
						</Button>
					</div>
					<FamilyRecording key={keySlug} class="w-full sm:w-auto" />
					{#if !tv}
						<Button variant="ghost" size="sm" class="w-full sm:w-auto" onclick={() => window.print()}>
							<Printer size={16} aria-hidden="true" /> Print Family Booklet
						</Button>
					{/if}
				</div>
			</div>
		</div>
	</section>

	<!-- Printable Family Stations of the Cross Booklet -->
	<section class="hidden print:block" aria-label="Printable Stations of the Cross">
		<h1 class="m-0 mb-1 text-center font-sc text-[22pt] text-black">The Stations of the Cross</h1>
		<p class="m-0 mb-4 text-center text-[10pt] text-[#444] italic">
			{STATION_VERSICLE.enV} {STATION_VERSICLE.enR}
		</p>
		<div class="grid grid-cols-2 gap-3">
			{#each STATIONS as item (item.number)}
				<article class="break-inside-avoid rounded border border-[#bbb] p-2.5">
					<div class="text-[9pt] font-bold tracking-wide text-[#555] uppercase">Station {item.roman}</div>
					<h2 class="m-0 text-[11pt] font-semibold text-black">{item.title}</h2>
					<p class="m-0 mt-1 text-[8.5pt] leading-snug text-[#333] italic">“{item.scripture}” ({item.reference})</p>
					<p class="m-0 mt-1 text-[9pt] leading-snug text-black">{item.meditation}</p>
					<p class="m-0 mt-1 text-[8.5pt] font-medium text-[#222] italic">{item.prayer}</p>
				</article>
			{/each}
		</div>
	</section>
</Page>
