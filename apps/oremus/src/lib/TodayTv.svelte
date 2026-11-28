<!--
  Today on the TV: one screen, nothing to scroll. The day's picture beside the day's words, and a thin
  line at the foot naming yesterday and tomorrow.

  The remote starts on the picture. Left and Right there turn the day; OK opens the picture to fill
  the screen, with what it shows and where it is kept. Down goes to the line at the foot, where OK
  goes to the named day. Back returns to today, then goes up to the menu.
-->
<script lang="ts">
	import { url } from '@family/web-shell/paths';
	import { ChevronLeft, ChevronRight, Fish } from '@lucide/svelte';
	import { closeOverlay, openOverlay, overlayOpen, setKeyHints, TvDialog, tvArea, tvItem, type Direction } from '@family/tv-kit';
	import { Page, cn } from '@family/ui';
	import Icons from '#lib/Icons.svelte';
	import Keys from '#lib/Keys.svelte';
	import { shrinkToFit } from '#lib/fit.js';
	import { dayPictureFor } from '#lib/core/dayPictures.js';
	import { shortDayName } from '#lib/core/feastName.js';
	import { getDay, type OremusDay } from '#lib/core/ordo.js';
	import { weekdayDevotionFor } from '#lib/core/seasons.js';

	interface Props {
		day: OremusDay;
		/** Show another day. */
		onDate: (iso: string) => void;
	}
	let { day, onDate }: Props = $props();

	// The day's chosen picture; in a year the table does not cover, the saint card's painting.
	let natural = $state({ src: '', w: 3, h: 4 });
	const picture = $derived.by(() => {
		const pick = dayPictureFor(day.date);
		if (pick) return { ...pick, src: url(`/media/art/${pick.file}`) };
		const src = url(`/media/art/${day.saint.art}`);
		const [by, title] = day.saint.artCredit.includes(' · ') ? day.saint.artCredit.split(' · ') : ['', day.saint.artCredit];
		const size = natural.src === src ? natural : { w: 3, h: 4 };
		return { src, w: size.w, h: size.h, title, by, kept: '', caption: '', note: day.saint.lookFor };
	});
	function loaded(e: Event) {
		const img = e.currentTarget as HTMLImageElement;
		if (img.naturalWidth) natural = { src: picture.src, w: img.naturalWidth, h: img.naturalHeight };
	}

	// Fast and abstinence come first in the badges (ordo.ts); a Holy Day is named too.
	const fast = $derived(
		day.badges.includes('Fast Day') && day.badges.includes('Abstinence')
			? 'Fast and abstinence'
			: day.badges.includes('Abstinence')
				? 'Abstinence'
				: day.badges.includes('Fast Day')
					? 'Fast'
					: ''
	);
	const holyDay = $derived(day.badges.includes('Holy Day of Obligation'));
	const devotion = $derived.by(() => {
		const d = weekdayDevotionFor(day.date);
		const title = d.title.replace(/^First (Friday|Saturday) · /, '').replace(/^The /, 'the ').replace('&', 'and');
		return { name: d.special ?? d.dayName, title: d.special ? `the ${title}` : title };
	});
	// Long dashes read badly on a TV across the room; a comma says the same.
	const story = $derived(day.saint.story.replace(/\s*—\s*/g, ', '));
	const colour = $derived(day.color.name.replace(' & Gold', ''));

	// The line at the foot. Away from today it says which day each way is, with "Today" where it is.
	function neighbour(iso: string, word: string) {
		const other = getDay(iso);
		const name = shortDayName(other.feastTitle);
		const when = day.isToday ? word : other.isToday ? 'Today' : name.includes(other.weekdayName) ? '' : other.weekdayName;
		return { iso, when, name };
	}
	const before = $derived(neighbour(day.prevDate, 'Yesterday'));
	const after = $derived(neighbour(day.nextDate, 'Tomorrow'));

	// What the keys do, said in the middle of that line: never more than two at once.
	let zone = $state<'menu' | 'picture' | 'rail'>('picture');
	function focusin(e: FocusEvent) {
		const key = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-tv-key]')?.dataset.tvKey ?? '';
		zone = key.startsWith('today/') ? 'picture' : key.startsWith('days/') ? 'rail' : 'menu';
	}
	const hints = $derived<[string, string][]>(
		zone === 'menu'
			? [['▼', 'Go to the page']]
			: zone === 'rail'
				? [['OK', 'Go to that day'], day.isToday ? ['▲', 'Picture'] : ['Back', 'Today']]
				: [day.isToday ? ['◀ ▶', 'Change day'] : ['Back', 'Today'], ['OK', 'Open picture']]
	);
	// The hints live in the line at the foot here, not in tv-kit's floating bar.
	$effect(() => setKeyHints([]));

	function turn(direction: Direction) {
		if (direction === 'left') onDate(day.prevDate);
		else if (direction === 'right') onDate(day.nextDate);
		else return;
		return false;
	}

	const open = $derived(overlayOpen('picture'));
	// No lift on a picture: the ring alone marks it, and stays clear of the bar above and the words below.
	const frame = 'block cursor-pointer overflow-hidden border-0 bg-surface p-0 ring-1 ring-gold/45 [--tv-focus-lift:1]';
	const dayButton =
		'flex h-[34px] max-w-full min-w-0 cursor-pointer items-center gap-2 rounded-[14px] border-0 bg-transparent px-2.5 font-serif text-ink [--tv-focus-lift:1] focus-visible:bg-gold focus-visible:text-on-gold focus-visible:[&_svg]:text-on-gold';
	const dayWords = 'min-w-0 text-[calc(17px*var(--fit,1))] leading-[1.12] text-balance';
</script>

<svelte:document onfocusin={focusin} />

<Page class="tv:h-full tv:gap-0 tv:p-0">
	<div class="grid h-full min-h-0 grid-rows-[minmax(0,1fr)_52px]">
		<div class="grid min-h-0 grid-cols-[262px_minmax(0,1fr)] gap-8 px-9.5 pt-2 pb-2.5">
			<figure class="m-0 flex min-h-0 flex-col items-center gap-3 pt-1.5" {@attach tvArea({ id: 'today', autofocus: true })}>
				<div class="flex min-h-0 w-full flex-1 items-center justify-center [container-type:size]">
					<button
						type="button"
						class={cn(frame, 'rounded-[9px] border-[6px] border-solid border-surface shadow-[0_12px_30px_rgba(0,0,0,0.35)]')}
						style="width: min(100cqw, calc(100cqh * {picture.w} / {picture.h})); aspect-ratio: {picture.w} / {picture.h};"
						aria-label="Open the picture: {picture.title}"
						onclick={() => openOverlay('picture')}
						{@attach tvItem({ id: 'picture', onArrow: turn })}
					>
						{#key picture.src}
							<img src={picture.src} alt="" onload={loaded} class="block h-full w-full rounded-[3px] object-cover" />
						{/key}
					</button>
				</div>
				<figcaption class="text-center text-[15.5px] leading-tight text-soft">
					{picture.title}
					{#if picture.by}<em class="block text-faint">{picture.by}</em>{/if}
				</figcaption>
			</figure>

			<div class="flex min-h-0 min-w-0 flex-col gap-[calc(11px*var(--fit,1))] overflow-hidden pt-1.5" {@attach shrinkToFit()}>
				<p class="m-0 -mb-[3px] flex flex-wrap items-baseline gap-x-3 text-[17px] text-soft">
					<b class="text-[18px] font-[650] text-ink">{day.displayDate}</b>
					<i>{day.seasonName}</i>
					<span class="inline-flex items-center gap-1.5">
						<span
							class="size-[11px] self-center rounded-full shadow-[0_0_0_1px_rgba(128,128,128,0.55)]"
							style="background: {colour === 'White' ? '#f1ebdc' : day.color.accent}"
						></span>
						{colour}
					</span>
				</p>
				<h1 class="m-0 text-[calc(38px*var(--fit,1))] leading-[1.06] font-semibold tracking-[-0.012em] text-balance text-ink">{day.feastTitle}</h1>
				<p class="m-0 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[17px] text-soft">
					{#if fast}
						<span class="inline-flex h-[30px] items-center gap-2 rounded-full border-[1.5px] border-rubric bg-rubric/12 pr-[13px] pl-2.5 font-[650] whitespace-nowrap text-rubric">
							<Fish size={19} strokeWidth={1.8} aria-hidden="true" />{fast}
						</span>
					{/if}
					{#if holyDay}
						<span class="inline-flex h-[30px] items-center rounded-full border-[1.5px] border-gold px-[13px] font-[650] whitespace-nowrap text-gold">Holy Day of Obligation</span>
					{/if}
					<span><b class="font-semibold text-ink">{devotion.name}:</b> {devotion.title}</span>
				</p>
				<p class="m-0 text-[calc(22px*var(--fit,1))] leading-[1.36] text-ink">{story}</p>
				<p class="m-0 rounded-[13px] border border-gold/45 bg-gold/8 px-3.5 pt-[9px] pb-2.5 text-[calc(20px*var(--fit,1))] leading-[1.36] text-soft">
					<b class="mr-1 font-[650] text-ink">Look closely:</b>{picture.note}
				</p>
				<p class="m-0 flex items-center gap-[9px] text-[calc(20.5px*var(--fit,1))] text-gold italic">
					<span class="inline-flex shrink-0"><Icons name="cross" size={14} /></span>
					<span>{day.saint.invocation}</span>
				</p>
			</div>
		</div>

		<footer
			class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 border-t border-rule px-7"
			{@attach tvArea({ id: 'days', stop: ['left', 'right', 'down'] })}
		>
			<div class="flex min-w-0 justify-start">
				<button type="button" class={dayButton} onclick={() => onDate(before.iso)} {@attach tvItem({ id: 'prev' })} {@attach shrinkToFit([1, 0.9, 0.82])}>
					<ChevronLeft size={18} aria-hidden="true" class="shrink-0 text-gold" />
					<span class={cn(dayWords, 'text-left')}>
						{#if before.when}<span class="mr-1.5 opacity-70">{before.when}</span>{/if}<b class="font-[650]">{before.name}</b>
					</span>
				</button>
			</div>
			<Keys {hints} />
			<div class="flex min-w-0 justify-end">
				<button
					type="button"
					class={dayButton}
					data-tv-preferred
					onclick={() => onDate(after.iso)}
					{@attach tvItem({ id: 'next' })}
					{@attach shrinkToFit([1, 0.9, 0.82])}
				>
					<span class={cn(dayWords, 'text-right')}>
						{#if after.when}<span class="mr-1.5 opacity-70">{after.when}</span>{/if}<b class="font-[650]">{after.name}</b>
					</span>
					<ChevronRight size={18} aria-hidden="true" class="shrink-0 text-gold" />
				</button>
			</div>
		</footer>
	</div>
</Page>

<!-- The picture, filling the screen. OK or Back returns. -->
<TvDialog id="picture" label={picture.title} placement="full">
	{#if open}
		<div class="grid h-full grid-cols-[auto_minmax(0,1fr)] items-center gap-[34px] py-4 pr-9.5 pl-6 font-serif text-ink">
			<button
				type="button"
				class={cn(frame, 'rounded-lg shadow-[0_12px_30px_rgba(0,0,0,0.35)]')}
				style="width: min(520px, calc(508px * {picture.w} / {picture.h})); aspect-ratio: {picture.w} / {picture.h};"
				aria-label="Close the picture"
				onclick={closeOverlay}
				{@attach tvItem({ id: 'close' })}
			>
				<img src={picture.src} alt={picture.caption || picture.title} class="block h-full w-full object-cover" />
			</button>
			<div class="flex max-h-[508px] min-w-0 flex-col gap-[calc(12px*var(--fit,1))] overflow-hidden" {@attach shrinkToFit()}>
				<h1 class="m-0 text-[calc(33px*var(--fit,1))] leading-[1.08] font-semibold text-balance">{picture.title}</h1>
				{#if picture.by || picture.kept}
					<p class="m-0 text-[calc(17px*var(--fit,1))] leading-[1.3] text-soft">
						{picture.by}
						{#if picture.kept}<em class="block text-faint">{picture.kept}</em>{/if}
					</p>
				{/if}
				{#if picture.caption}<p class="m-0 text-[calc(20px*var(--fit,1))] leading-[1.36]">{picture.caption}</p>{/if}
				<p class="m-0 rounded-[13px] border border-gold/45 bg-gold/8 px-3.5 pt-[9px] pb-2.5 text-[calc(20px*var(--fit,1))] leading-[1.36] text-soft">
					<b class="mr-1 font-[650] text-ink">Look closely:</b>{picture.note}
				</p>
				<p class="m-0 mt-1 text-[15.5px] text-faint">Press Back to return</p>
			</div>
		</div>
	{/if}
</TvDialog>
