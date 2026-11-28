<!--
  The day's Mass (1962 Missal propers and readings) and Divine Office (the eight hours of the 1962
  Breviary), for a desk or a phone; the TV never comes here (see +page.ts).
-->
<script lang="ts">
	import { url } from '@family/web-shell/paths';
	import { onMount, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { BookOpenText, Fish, RefreshCw, ScrollText } from '@lucide/svelte';
	import { Badge, Button, Card, Chip, ChipStrip, DateNavigator, Page, SegmentedControl, Select } from '@family/ui';
	import OfficeRows from '#lib/OfficeRows.svelte';
	import OfficeTv from '#lib/OfficeTv.svelte';
	import { breviaryDay, breviaryHour } from '#lib/breviary.js';
	import { dialogOpen } from '#lib/dialogs.js';
	import { loadMass } from '#lib/missal.js';
	import { HOURS, hourForTime, officeOf, type BreviaryDay, type HourId } from '#lib/core/breviary.js';
	import { ORDO_LANGUAGES, validOrdoLang, type OrdoLang } from '#lib/core/extras.js';
	import { massRows, type MassDay } from '#lib/core/missal.js';
	import type { OfficeMode, OfficeRow } from '#lib/core/office.js';
	import { BUNDLED_YEARS, getDay } from '#lib/core/ordo.js';
	import { prefs, setLatin, setOrdoLang, setParallel } from '#lib/prefs.svelte.js';

	type View = 'mass' | 'breviary';
	const VIEW_KEY = 'oremus:office-view';
	const OFFLINE = import.meta.env.VITE_OFFLINE === '1';

	let { data } = $props();
	const tv = $derived(page.url.searchParams.has('tv'));

	// null means "today", so the page moves on by itself after midnight (as on Today).
	let selectedDate = $derived<string | null>(data.day.isToday ? null : data.day.date);
	const day = $derived(selectedDate ? getDay(selectedDate) : data.day);
	const shortDate = $derived(
		new Date(`${day.date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
	);

	// On TV default to the offline Breviary (side-by-side Latin | English); on desktop/phone Mass Readings.
	let view = $state<View>(untrack(() => data.view ?? (page.url.searchParams.has('tv') ? 'breviary' : 'mass')));
	// The hour of the Office: the one asked for, else (once the clock is known) the one for this time of day.
	let hour = $state<HourId | null>(untrack(() => data.hour));

	onMount(() => {
		if (!data.view && !tv) {
			try {
				if (localStorage.getItem(VIEW_KEY) === 'breviary') view = 'breviary';
			} catch {}
		}
		if (tv && localStorage.getItem('oremus:parallel') === null) setParallel(true);
		hour ??= hourForTime(new Date().getHours());
	});

	// ---- Languages: the vernacular alone, Latin alone, or the two together.
	const vernacular = $derived<OrdoLang>(prefs.vernacular === 'la' ? 'en' : prefs.vernacular);
	const mode = $derived<OfficeMode>(prefs.parallel ? 'both' : prefs.ordoLang === 'la' ? 'latin' : 'vernacular');
	const vernacularName = $derived(ORDO_LANGUAGES.find((l) => l.code === vernacular)?.name ?? 'English');
	const modes = $derived([
		{ value: 'vernacular' as const, label: view === 'breviary' ? 'English' : vernacularName },
		{ value: 'latin' as const, label: 'Latin' },
		{ value: 'both' as const, label: 'Both' }
	]);
	const vernaculars = ORDO_LANGUAGES.filter((l) => l.code !== 'la').map((l) => ({ value: l.code as string, label: l.name }));

	function setMode(next: OfficeMode) {
		setParallel(next === 'both');
		if (next !== 'both') setLatin(next === 'latin');
	}

	function setVernacular(code: string) {
		const lang = validOrdoLang(code);
		if (lang && lang !== 'la') setOrdoLang(lang);
	}

	// ---- The address follows what is open, without adding history.
	function follow() {
		const q = new URLSearchParams();
		if (view === 'breviary') {
			q.set('view', 'breviary');
			if (hour) q.set('hour', hour);
		}
		if (selectedDate) q.set('date', selectedDate);
		if (tv) q.set('tv', '');
		const qs = q.toString().replace(/=(&|$)/g, '$1');
		goto(url(`/office${qs ? `?${qs}` : ''}`), { shallow: true, replace: true, state: page.state });
	}

	function setDate(iso: string | null) {
		const target = getDay(iso);
		selectedDate = target.isToday ? null : target.date;
		follow();
	}

	function setView(next: View) {
		view = next;
		try {
			localStorage.setItem(VIEW_KEY, next);
		} catch {}
		follow();
	}

	function setHour(next: HourId) {
		hour = next;
		follow();
	}

	// ---- The Mass: Latin and the vernacular, part beside part.
	let mass = $state<{ date: string; lang: OrdoLang; la: MassDay | null; own: MassDay | null } | null>(null);
	let attempt = $state(0);
	// Which Mass, on a day with several (Christmas, All Souls): the first again on each new day.
	let massIndex = $derived((day.date, 0));

	$effect(() => {
		if (view !== 'mass') return;
		const date = day.date;
		const lang = vernacular;
		void attempt;
		const ctrl = new AbortController();
		Promise.all([loadMass(date, 'la', ctrl.signal), loadMass(date, lang, ctrl.signal)]).then(([la, own]) => {
			if (!ctrl.signal.aborted) mass = { date, lang, la, own };
		});
		return () => ctrl.abort();
	});

	const massNow = $derived(mass && mass.date === day.date && mass.lang === vernacular ? mass : null);
	const massNames = $derived((mode === 'latin' ? massNow?.la : (massNow?.own ?? massNow?.la))?.masses.map((m) => m.name) ?? []);
	const massText = $derived<OfficeRow[]>(massNow ? massRows(massNow.la?.masses[massIndex], massNow.own?.masses[massIndex]) : []);

	// ---- The Breviary: one hour of the bundled Office.
	let office = $state<{ date: string; hour: HourId; day: BreviaryDay | null; rows: OfficeRow[] | null } | null>(null);

	$effect(() => {
		if (view !== 'breviary' || !hour) return;
		const date = day.date;
		const which = hour;
		let stale = false;
		(async () => {
			const found = await breviaryDay(date);
			const rows = found ? await breviaryHour(found, which).catch(() => null) : null;
			if (!stale) office = { date, hour: which, day: found, rows };
		})();
		return () => {
			stale = true;
		};
	});

	const officeNow = $derived(office && office.date === day.date && office.hour === hour ? office : null);
	const officeName = $derived(officeNow?.day && hour ? officeOf(officeNow.day, hour) : null);
	const hourInfo = $derived(HOURS.find((h) => h.id === hour));

	function keydown(e: KeyboardEvent) {
		if (e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented || tv || dialogOpen()) return;
		if ((document.activeElement as HTMLElement | null)?.closest?.('a, button, input, select, summary, [role="listbox"]')) return;
		if (e.key === 'ArrowLeft') {
			e.preventDefault();
			setDate(day.prevDate);
		} else if (e.key === 'ArrowRight') {
			e.preventDefault();
			setDate(day.nextDate);
		}
	}

	const OBLIGATIONS = ['Holy Day of Obligation', 'Fast Day', 'Abstinence'];
	const column = 'mx-auto flex w-full max-w-[680px] flex-col gap-4';
	const note = 'm-0 text-[15px] leading-snug text-faint italic';
	const credit = `${column} ${note} border-t border-rule pt-3 text-[13.5px]`;
</script>

<svelte:head><title>{view === 'mass' ? 'Mass Readings' : (hourInfo?.name ?? 'Divine Office')} · {day.feastTitle} · Oremus</title></svelte:head>
<svelte:window onkeydown={keydown} />

{#if tv}
	<OfficeTv
		{day}
		{shortDate}
		{view}
		hour={hour ?? 'vespers'}
		{mode}
		{vernacular}
		{vernacularName}
		{massNames}
		{massIndex}
		rows={view === 'mass' ? (massNow ? massText : null) : (officeNow?.rows ?? null)}
		loading={view === 'mass' ? !massNow : !officeNow}
		emptyNote={view === 'mass'
			? `The bundled Missal covers ${BUNDLED_YEARS[0]} to ${BUNDLED_YEARS.at(-1)} in Latin and English. Other years and languages come from the SSPX Ordo when online.`
			: `The bundled Breviary covers ${BUNDLED_YEARS[0]} to ${BUNDLED_YEARS.at(-1)}.`}
		onView={setView}
		onHour={setHour}
		onMassIndex={(i) => (massIndex = i)}
		onMode={setMode}
		onDate={setDate}
	/>
{:else}
<Page>
	<!-- The date, the feast and the switches keep one centred column in every view, so nothing moves
	     when the text beneath goes from one language to two. -->
	<div class={column}>
		<header class="flex flex-col gap-3">
			<DateNavigator
				label={day.displayDate}
				shortLabel={shortDate}
				season={day.seasonName}
				color={day.color}
				showToday={!day.isToday}
				onPrev={() => setDate(day.prevDate)}
				onNext={() => setDate(day.nextDate)}
				onToday={() => setDate(null)}
			/>
			<div class="flex flex-col gap-2 px-0.5">
				<span class="font-sc text-[13.5px] leading-none tracking-[0.07em] text-gold">Missal &amp; Breviary of 1962</span>
				<h1 class="m-0 text-[28px] leading-[1.1] font-semibold tracking-[-0.015em] text-balance text-ink md:text-[clamp(28px,3.2vw,38px)]">
					{day.feastTitle}
				</h1>
				<div class="flex flex-wrap items-center gap-1.5">
					{#if day.rankLabel}<Badge variant="outline">{day.rankLabel}</Badge>{/if}
					{#each day.badges as b (b)}
						<Badge variant={OBLIGATIONS.includes(b) ? 'rubric' : b.startsWith('First') ? 'gold' : 'outline'}>
							{#if b === 'Abstinence'}<Fish size={14} strokeWidth={2} aria-hidden="true" />{/if}{b}
						</Badge>
					{/each}
				</div>
				{#if day.commemorations.length}
					<p class="m-0 text-[15px] text-rubric italic">{day.commemorations.map((c) => `Commemoration of ${c}`).join('; ')}</p>
				{/if}
			</div>
		</header>

		<div class="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
			<SegmentedControl
				value={view}
				onValueChange={setView}
				items={[
					{ value: 'mass', label: 'Mass Readings', icon: BookOpenText },
					{ value: 'breviary', label: 'Daily Breviary', icon: ScrollText }
				]}
				label="Missal or Breviary"
				class="flex w-full sm:inline-flex sm:w-auto"
				itemClass="flex-1 sm:flex-none"
			/>
			<div class="flex min-w-0 items-center gap-2">
				<SegmentedControl value={mode} onValueChange={setMode} items={modes} size="sm" label="Language" class="min-w-0 shrink-0" />
				{#if view === 'mass'}
					<Select
						value={vernacular}
						onValueChange={setVernacular}
						items={vernaculars}
						label="Language beside the Latin"
						class="h-10 w-auto min-w-0 flex-1 rounded-full text-[14.5px] sm:w-34 sm:flex-none"
					/>
				{/if}
			</div>
		</div>

		{#if view === 'mass'}
			{#if !massNow}
				<p class={note} role="status">Opening the Missal…</p>
			{:else if !massText.length}
				<Card tone="well" class="flex flex-col gap-3">
					<div class="flex flex-col gap-1">
						<strong class="text-[16.5px] leading-tight text-ink">The Mass readings could not be reached</strong>
						<p class="m-0 text-[15px] leading-snug text-soft">
							The bundled Missal covers {BUNDLED_YEARS[0]} to {BUNDLED_YEARS.at(-1)} in Latin and English; other years and languages come from the SSPX Ordo when {OFFLINE ? 'online' : 'the network is up'}.
						</p>
					</div>
					<div class="flex flex-wrap gap-2">
						<Button size="sm" onclick={() => attempt++}><RefreshCw size={15} aria-hidden="true" /> Try again</Button>
						<Button size="sm" variant="outline" onclick={() => setView('breviary')}>Open the Breviary</Button>
					</div>
				</Card>
			{:else if massNames.length > 1}
				<ChipStrip as="div" label="Which Mass" role="group">
					{#each massNames as name, i (i)}
						<Chip active={massIndex === i} aria-pressed={massIndex === i} onclick={() => (massIndex = i)}>{name || `Mass ${i + 1}`}</Chip>
					{/each}
				</ChipStrip>
			{/if}
		{:else}
			<div class="grid grid-cols-4 gap-1.5 sm:grid-cols-8" role="group" aria-label="Hour of the Office">
				{#each HOURS as h (h.id)}
					<Chip active={hour === h.id} aria-pressed={hour === h.id} title={`${h.latin} · ${h.when}`} class="w-full px-1 text-[14px]" onclick={() => setHour(h.id)}>{h.name}</Chip>
				{/each}
			</div>
			{#if !officeNow}
				<p class={note} role="status">Opening the Breviary…</p>
			{:else if !officeNow.rows}
				<Card tone="well" class="flex flex-col gap-1">
					<strong class="text-[16.5px] leading-tight text-ink">This day is beyond the bundled Breviary</strong>
					<p class="m-0 text-[15px] leading-snug text-soft">
						The Office is kept in the app for {BUNDLED_YEARS[0]} to {BUNDLED_YEARS.at(-1)}. Choose a day in those years.
					</p>
				</Card>
			{:else}
				{#if officeName && hourInfo}
					<div class="flex flex-col gap-1 border-l-2 border-gold pl-3.5">
						<p class="m-0 text-[17px] leading-snug text-ink" lang="la">
							<span class="font-semibold">{hourInfo.ad}</span>
							<span class="text-soft"> · {officeName.t}</span>
							{#if officeName.r}<span class="text-[14.5px] text-rubric italic"> {officeName.r}</span>{/if}
						</p>
						{#each officeName.n ?? [] as line (line)}
							<p class="m-0 text-[14px] leading-snug text-faint italic" lang="la">{line}</p>
						{/each}
					</div>
				{/if}
				{#if vernacular !== 'en' && mode !== 'latin'}
					<p class={`${note} text-[14px]`}>The Breviary is kept in Latin and English.</p>
				{/if}
			{/if}
		{/if}
	</div>

	{#if view === 'mass' && massText.length}
		<OfficeRows rows={massText} {mode} lang={vernacular} langName={vernacularName} />
		<p class={credit}>
			{vernacular === 'en' && BUNDLED_YEARS.includes(Number(day.date.slice(0, 4)))
				? 'Propers and readings of the 1962 Roman Missal, from the Divinum Officium project (divinumofficium.com).'
				: 'Propers and readings of the 1962 Roman Missal, from the SSPX Ordo (ordo.fsspx.org).'}
		</p>
	{:else if view === 'breviary' && officeNow?.rows}
		<OfficeRows rows={officeNow.rows} {mode} lang="en" langName="English" />
		<p class={credit}>The Roman Breviary under the rubrics of 1960, from the Divinum Officium project (divinumofficium.com).</p>
	{/if}
</Page>
{/if}
