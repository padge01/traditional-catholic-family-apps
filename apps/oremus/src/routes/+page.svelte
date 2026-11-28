<script lang="ts">
	import { url } from '@family/web-shell/paths';
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Collapsible } from 'bits-ui';
	import { BookOpen, BookOpenText, ChevronDown, Cross, Fish, Headphones, Music, ScrollText, Sun } from '@lucide/svelte';
	import { focusItem, goBack, onBackPause, settled, tvArea, tvItem } from '@family/tv-kit';
	import { Badge, Button, Card, CollapsibleCard, DateNavigator, Page, cn } from '@family/ui';
	import Icons from '#lib/Icons.svelte';
	import FamilyRecording from '#lib/FamilyRecording.svelte';
	import TodayTv from '#lib/TodayTv.svelte';
	import { dialogOpen } from '#lib/dialogs.js';
	import { dayPictureFor } from '#lib/core/dayPictures.js';
	import { getDay } from '#lib/core/ordo.js';
	import { ROSARY_SETS } from '#lib/core/rosary.js';
	import { getJesseView } from '#lib/core/jesseTree.js';
	import { isEasterSeason, isLentSeason, monthDevotionFor, weekdayDevotionFor } from '#lib/core/seasons.js';
	import { basketFor, picturesLink, storybookLink } from '#lib/core/basket.js';
	import { prefs, setOrdoLang } from '#lib/prefs.svelte.js';
	import { slugKey } from '#lib/recordings.svelte.js';
	import { ORDO_LANGUAGES, type OrdoExtras, type OrdoLang } from '#lib/core/extras.js';

	let { data } = $props();
	const tv = $derived(page.url.searchParams.has('tv'));
	const tvParam = $derived(tv ? '&tv' : '');
	const q = $derived(tv ? '?tv' : '');

	// null means "today", so the page moves on by itself after midnight. Stepping days stays on this
	// screen (no load, focus kept); the address follows along without adding history.
	let selectedDate = $derived<string | null>(data.day.isToday ? null : data.day.date);
	// (Opened on another day and stepped to today, the loaded day is not today's: ask again.)
	const day = $derived(selectedDate ? getDay(selectedDate) : data.day.isToday ? data.day : getDay(null));
	const tomorrow = $derived(getDay(day.nextDate));
	const rosary = $derived(ROSARY_SETS[day.rosarySet]);
	const jesse = $derived(getJesseView(day.date));
	const inLent = $derived(isLentSeason(day.seasonCode));
	const inEaster = $derived(isEasterSeason(day.seasonCode));
	const weekdayDevotion = $derived(weekdayDevotionFor(day.date));
	const monthDevotion = $derived(monthDevotionFor(day.date));
	const basket = $derived(basketFor(day.date, day.feast));
	const picLink = $derived(picturesLink(basket.plate, tv));
	const storyLink = $derived(storybookLink(basket.chapter, tv));
	const shortDate = $derived(
		new Date(`${day.date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
	);
	const OBLIGATIONS = ['Holy Day of Obligation', 'Fast Day', 'Abstinence'];
	const tomorrowNotes = $derived(tomorrow.badges.filter((b) => OBLIGATIONS.includes(b)));
	// The home server's extras for the day (the Collect in 9 SSPX languages).
	let extras = $state<OrdoExtras>({});
	let loadingLang = $state<OrdoLang | null>(null);
	const collect = $derived(extras.date === day.date ? extras.collect : undefined);
	const activeCollectLang = $derived<OrdoLang>(
		collect?.[prefs.ordoLang] ? prefs.ordoLang : prefs.latin && collect?.la ? 'la' : collect?.en ? 'en' : 'la'
	);
	const collectText = $derived(collect?.[activeCollectLang]);
	// The picture chosen for the day, with its own note; in a year the table does not cover, the saint card's painting.
	const art = $derived(dayPictureFor(day.date));
	const artSrc = $derived(url(`/media/art/${art ? art.file : day.saint.art}`));

	$effect(() => {
		const date = day.date;
		const lang = prefs.ordoLang;
		if (import.meta.env.VITE_OFFLINE === '1') return;
		const ctrl = new AbortController();
		if (lang !== 'en' && lang !== 'la' && !extras.collect?.[lang]) loadingLang = lang;
		const qs = lang !== 'en' && lang !== 'la' ? `?lang=${lang}` : '';
		fetch(url(`/api/ordo-extras/${date}${qs}`), { signal: ctrl.signal })
			.then((r): Promise<OrdoExtras> => (r.ok ? r.json() : Promise.resolve({})))
			.then((found) => {
				extras = {
					...found,
					date,
					collect: { ...(extras.date === date ? extras.collect : {}), ...found.collect }
				};
				loadingLang = null;
			})
			.catch(() => {
				loadingLang = null;
			});
		return () => ctrl.abort();
	});

	// Opened from a link with ?date= (the Calendar): Back returns there.
	let fromLink = untrack(() => page.url.searchParams.has('date'));

	function setDate(iso: string | null) {
		const target = getDay(iso);
		selectedDate = target.isToday ? null : target.date;
		const next = url(target.isToday ? `/${q}` : `/?date=${target.date}${tvParam}`);
		goto(next, { shallow: true, replace: true, state: page.state });
	}

	async function backToToday() {
		setDate(null);
		await settled();
		if (tv) focusItem('today', 'picture');
		else focusItem('date', 'next');
	}

	// Back on another day returns to today first (or to the Calendar it came from).
	$effect(() =>
		onBackPause({
			playing: () => selectedDate !== null,
			pause: () => {
				if (fromLink) {
					fromLink = false;
					goBack();
				} else backToToday();
			}
		})
	);

	function keydown(e: KeyboardEvent) {
		if (e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented) return;
		if (dialogOpen()) return;
		const onControl = (document.activeElement as HTMLElement | null)?.closest?.('a, button, input, summary');
		if (e.key === 'PageUp' || (!tv && e.key === 'ArrowLeft' && !onControl)) {
			e.preventDefault();
			setDate(day.prevDate);
		} else if (e.key === 'PageDown' || (!tv && e.key === 'ArrowRight' && !onControl)) {
			e.preventDefault();
			setDate(day.nextDate);
		}
	}

	// Two columns (the illuminated missal spread) from lg up and on TV; one column on a phone.
	const wide = 'lg:flex tv:flex';
</script>

<svelte:head><title>{day.feastTitle} · Oremus</title></svelte:head>
<svelte:window onkeydown={keydown} />

{#if tv}
	<TodayTv {day} onDate={setDate} />
{:else}
<Page>
	<section
		class="grid w-full grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] lg:items-start lg:gap-[clamp(24px,4.5vw,60px)] tv:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] tv:items-center tv:gap-8"
	>
		<!-- The picture: a framed plate beside the text; on a phone a card under the feast's name. -->
		<figure class="order-2 m-0 flex min-w-0 flex-col items-center gap-2 lg:order-none tv:order-none">
			<div
				class="w-fit max-w-full overflow-hidden rounded-xl border border-gold/35 bg-surface p-1.5 shadow-paper lg:rounded-[10px] lg:p-[7px] tv:rounded-[10px] tv:p-[7px]"
			>
				{#key artSrc}
					<img
						src={artSrc}
						alt={art ? art.caption || art.title : day.feastTitle}
						width={art?.w}
						height={art?.h}
						class="block h-auto max-h-[300px] w-auto max-w-full rounded-lg object-contain sm:max-h-[360px] lg:max-h-[64vh] lg:rounded-[5px] tv:max-h-[70vh] tv:rounded-[5px]"
					/>
				{/key}
			</div>
			<figcaption class="flex max-w-[46ch] flex-col items-center gap-0.5 text-center text-[13.5px] leading-snug text-faint italic">
				{#if art}
					<span class="text-soft not-italic">{art.title}</span>
					{#if art.by}<span>{art.by}</span>{/if}
					{#if art.caption}
						<Collapsible.Root class="flex flex-col items-center">
							<Collapsible.Trigger
								class="group/about mt-1 inline-flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[12.5px] text-faint not-italic transition-colors hover:text-ink"
							>
								About this picture
								<ChevronDown size={14} aria-hidden="true" class="transition-transform group-data-[state=open]/about:rotate-180" />
							</Collapsible.Trigger>
							<Collapsible.Content class="mt-1 text-[13px] leading-relaxed text-soft">
								{art.caption}
								{#if art.kept}<span class="mt-1 block text-faint">{art.kept}</span>{/if}
							</Collapsible.Content>
						</Collapsible.Root>
					{/if}
				{:else}
					<span>{day.saint.artCredit}</span>
				{/if}
			</figcaption>
		</figure>

		<!-- The text. On a phone its parts join the grid (contents), so the date and the feast come
		     above the picture and everything else below it. -->
		<div class={cn('contents min-w-0 flex-col gap-3.5 lg:max-w-[60ch] tv:max-w-none tv:gap-2.5', wide)}>
			<header class="order-1 flex flex-col gap-3 lg:order-none tv:order-none tv:gap-2">
				<DateNavigator
					label={day.displayDate}
					shortLabel={shortDate}
					season={day.seasonName}
					color={day.color}
					showToday={!day.isToday}
					onPrev={() => setDate(day.prevDate)}
					onNext={() => setDate(day.nextDate)}
					onToday={backToToday}
					prevAttach={tvItem({ id: 'prev' })}
					todayAttach={tvItem({ id: 'today' })}
					nextAttach={tvItem({ id: 'next' })}
					{@attach tvArea({ id: 'date', stop: ['left', 'right'] })}
				/>

				<div class="flex flex-col gap-2 px-0.5">
					<h1
						class="m-0 text-[30px] leading-[1.08] font-semibold tracking-[-0.015em] text-balance text-ink sm:text-[34px] lg:text-[clamp(30px,3.6vw,46px)] tv:text-[36px]"
					>
						{day.feastTitle}
					</h1>
					{#if day.badges.length}
						<div class="flex flex-wrap items-center gap-1.5">
							{#each day.badges as b (b)}
								<Badge variant={OBLIGATIONS.includes(b) ? 'rubric' : b.startsWith('First') ? 'gold' : 'outline'}>
									{#if b === 'Abstinence'}<Fish size={14} strokeWidth={2} aria-hidden="true" />{/if}{b}
								</Badge>
							{/each}
						</div>
					{/if}
					{#if day.commemorations.length}
						<p class="m-0 text-[15px] text-rubric italic">
							{day.commemorations.map((c) => `Commemoration of ${c}`).join('; ')}
						</p>
					{/if}
				</div>
			</header>

			<div class="order-3 flex flex-col gap-4 lg:order-none tv:order-none tv:gap-2.5">
				<p class="m-0 text-[18.5px] leading-[1.55] text-ink lg:text-[clamp(18.5px,1.7vw,21px)] tv:text-[19.5px] tv:leading-[1.45]">{day.saint.story}</p>

				<Card tone="gold" class="tv:p-2.5">
					<p class="m-0 text-[16.5px] leading-[1.45] text-soft tv:text-base tv:leading-[1.4]">
						<span class="mr-1 font-semibold text-ink">Look closely:</span>
						{art ? art.note : day.saint.lookFor}
					</p>
				</Card>

				<p class="m-0 flex items-center gap-2 text-lg text-gold italic tv:text-[16.5px]">
					<span class="inline-flex shrink-0"><Icons name="cross" size={14} /></span>
					<span>{day.saint.invocation}</span>
				</p>

				<div
					class="flex flex-col gap-2.5 border-t border-rule pt-4 sm:flex-row sm:flex-wrap sm:items-center tv:flex-row tv:flex-wrap tv:items-center tv:pt-2.5"
					{@attach tvArea({ id: 'actions', autofocus: true })}
				>
					<Button variant="primary" size="lg" href={url(`/rosary?date=${day.date}${tvParam}`)} class="w-full sm:w-auto tv:h-10 tv:w-auto" data-tv-preferred {@attach tvItem({ id: 'rosary' })}>
						<Icons name="rosary" size={18} />
						<span>Pray {rosary.name.replace('The ', '')}</span>
					</Button>
					<div class="grid grid-cols-2 gap-2 sm:contents tv:contents [&>*]:min-w-0 [&>*:last-child:nth-child(odd)]:col-span-2">
						{#if jesse.showOnToday}
							<Button href={url(`/jesse-tree${q}`)} class="w-full sm:w-auto tv:h-10 tv:w-auto" {@attach tvItem({ id: 'jesse' })}>
								<Icons name="tree" size={16} />
								<span class="truncate sm:hidden tv:hidden">Jesse Tree</span>
								<span class="hidden truncate sm:inline tv:inline">
									{#if jesse.inSeason}Jesse Tree: {jesse.todayEntry.symbol}{:else}Advent Jesse Tree ({jesse.daysUntilStart}d){/if}
								</span>
							</Button>
						{:else if inLent}
							<Button href={url(`/stations${q}`)} class="w-full sm:w-auto tv:h-10 tv:w-auto" {@attach tvItem({ id: 'stations' })}>
								<Cross size={16} aria-hidden="true" />
								<span class="truncate">Stations of the Cross</span>
							</Button>
						{:else if inEaster}
							<Button href={url(`/prayers?id=angelus${tvParam}`)} class="w-full sm:w-auto tv:h-10 tv:w-auto" {@attach tvItem({ id: 'regina' })}>
								<Sun size={16} aria-hidden="true" />
								<span class="truncate">Regina Caeli</span>
							</Button>
						{/if}
						<Button href={url(`/prayers${q}`)} class="w-full sm:w-auto tv:h-10 tv:w-auto" {@attach tvItem({ id: 'prayers' })}>
							<Icons name="prayer" size={16} />
							<span class="truncate">Daily Prayers</span>
						</Button>
						<FamilyRecording key={`saint/${slugKey(day.feast)}`} class="w-full sm:w-auto" />
					</div>
				</div>

				{#if picLink || storyLink}
					<Card class="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center tv:flex-row tv:items-center tv:border-0 tv:bg-transparent tv:p-0" {@attach tvArea({ id: 'basket' })}>
						<span class="font-sc text-[13.5px] leading-none tracking-[0.06em] text-faint sm:mr-1">Morning Basket</span>
						<div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap tv:flex [&>*]:min-w-0 [&>*:only-child]:col-span-2">
							{#if picLink}
								<Button size="sm" href={picLink} class="w-full sm:w-auto" {@attach tvItem({ id: 'pictures' })}>
									<BookOpen size={16} aria-hidden="true" />
									<span class="truncate"><span class="sm:hidden">Bible in Pictures</span><span class="hidden sm:inline">See in Bible in Pictures</span></span>
								</Button>
							{/if}
							{#if storyLink}
								<Button size="sm" href={storyLink} class="w-full sm:w-auto" {@attach tvItem({ id: 'storybook' })}>
									<Headphones size={16} aria-hidden="true" />
									<span class="truncate"><span class="sm:hidden">Storybook</span><span class="hidden sm:inline">Listen in Storybook</span></span>
								</Button>
							{/if}
						</div>
					</Card>
				{/if}

				<Card tone="well" pad="sm" class="flex flex-col gap-1.5 px-4 tv:mt-2.5 tv:border-0 tv:bg-transparent tv:p-0">
					<span class="font-sc text-[13px] leading-none tracking-[0.06em] text-faint">{day.isToday ? 'Tomorrow' : 'Next day'}</span>
					<div class="flex flex-wrap items-center gap-x-2 gap-y-1.5">
						<span class="text-[16px] leading-snug font-semibold text-ink">{tomorrow.feastTitle}</span>
						<Badge variant="outline" dot={tomorrow.color.accent}>{tomorrow.color.name}</Badge>
						{#each tomorrowNotes as b (b)}<Badge variant="rubric">{b}</Badge>{/each}
					</div>
				</Card>

				{#if !tv}
					<div class="flex flex-col gap-2.5">
						<!-- The day's Mass and Office, for a desk or a phone (never on the TV). -->
						<Card pad="sm" class="flex flex-col gap-2.5 px-4 sm:flex-row sm:flex-wrap sm:items-center">
							<span class="font-sc text-[13.5px] leading-none tracking-[0.06em] text-faint sm:mr-1">Missal &amp; Breviary</span>
							<div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap [&>*]:min-w-0">
								<Button size="sm" href={url(`/office${day.isToday ? '' : `?date=${day.date}`}`)} class="w-full sm:w-auto">
									<BookOpenText size={16} aria-hidden="true" />
									<span class="truncate">Mass Readings</span>
								</Button>
								<Button size="sm" href={url(`/office?view=breviary${day.isToday ? '' : `&date=${day.date}`}`)} class="w-full sm:w-auto">
									<ScrollText size={16} aria-hidden="true" />
									<span class="truncate">Divine Office</span>
								</Button>
							</div>
						</Card>
						<Card pad="sm" class="flex flex-col gap-2.5 px-4">
							<div class="flex flex-col gap-1">
								<div class="flex flex-wrap items-center gap-2">
									<Badge variant={weekdayDevotion.special ? 'rubric' : 'gold'} size="sm">{weekdayDevotion.special ?? weekdayDevotion.dayName}</Badge>
									<span class="text-[15.5px] font-semibold text-ink">{weekdayDevotion.title}</span>
									{#if weekdayDevotion.prayerHref && weekdayDevotion.prayerLabel}
										<a href={url(weekdayDevotion.prayerHref)} class="ml-auto text-[13.5px] font-medium text-gold no-underline hover:underline">
											{weekdayDevotion.prayerLabel} →
										</a>
									{/if}
								</div>
								<p class="m-0 text-[15px] leading-snug text-soft italic" lang={prefs.latin ? 'la' : 'en'}>
									{prefs.latin ? weekdayDevotion.aspirationLa : weekdayDevotion.aspirationEn}
								</p>
							</div>
							<div class="flex flex-col gap-0.5 border-t border-rule pt-2">
								<div class="flex flex-wrap items-center gap-2">
									<span class="font-sc text-[12px] leading-none tracking-[0.06em] text-faint">{monthDevotion.monthName}</span>
									<span class="text-[14.5px] font-semibold text-ink">{monthDevotion.title}</span>
								</div>
								<p class="m-0 text-[14.5px] leading-snug text-soft italic" lang={prefs.latin ? 'la' : 'en'}>
									{prefs.latin ? monthDevotion.aspirationLa : monthDevotion.aspirationEn}
								</p>
							</div>
						</Card>
						{#if collectText}
							<CollapsibleCard title="Today’s Mass Prayer" hint="(Collect · {activeCollectLang.toUpperCase()})" icon={ScrollText}>
								<div class="mb-2.5 flex flex-wrap gap-1" role="group" aria-label="Collect language">
									{#each ORDO_LANGUAGES as l (l.code)}
										<button
											type="button"
											onclick={() => setOrdoLang(l.code)}
											aria-pressed={prefs.ordoLang === l.code}
											title={l.name}
											class={cn(
												'no-tv-tick inline-flex h-7 cursor-pointer items-center justify-center rounded-full border px-2.5 font-sc text-[11.5px] leading-none font-medium transition-colors',
												prefs.ordoLang === l.code
													? 'border-gold bg-gold font-bold text-on-gold'
													: 'border-rule bg-surface text-soft hover:border-gold hover:text-ink'
											)}
										>
											{l.short}
										</button>
									{/each}
								</div>
								{#if loadingLang === prefs.ordoLang}
									<p class="m-0 text-sm text-faint italic">Loading {ORDO_LANGUAGES.find((l) => l.code === prefs.ordoLang)?.name}…</p>
								{:else}
									<p lang={activeCollectLang} class="m-0 border-l-2 border-gold pl-3.5 text-[16.5px] leading-[1.55] text-ink">{collectText}</p>
								{/if}
							</CollapsibleCard>
						{/if}
						<CollapsibleCard title={day.marian.title} eyebrow="Seasonal Hymn" icon={Music}>
							<p lang={prefs.latin ? 'la' : undefined} class="m-0 text-[16px] leading-[1.6] whitespace-pre-line text-soft italic">
								{prefs.latin ? day.marian.latin : day.marian.english}
							</p>
						</CollapsibleCard>
					</div>
				{/if}
			</div>
		</div>
	</section>
</Page>
{/if}
