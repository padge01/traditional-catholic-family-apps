<!--
  Interactive 1962 Liturgical Year Wheel:
  - Desktop & Phone: loads the bundled SSPX vector SVG (/ordo/wheel-<year>.svg), maps all 365/366
    individual `.dies` wedges to ISO dates, draws a live golden Today/selection needle, and lets you
    hover/tap any day to inspect its feast/color/season or print a 1-page wall poster.
  - TV (?tv): dedicated 10-foot Season Compass — shows a compact wheel with a highlighted season
    wedge arc + Today pin on the left, driven by D-pad navigation across the 8 liturgical seasons on
    the right (no mouse or microscopic 1° slices required).
-->
<script lang="ts">
	import { url } from '@family/web-shell/paths';
	import { ArrowRight, Calendar, ChevronLeft, ChevronRight, Printer } from '@lucide/svelte';
	import { tvArea, tvItem } from '@family/tv-kit';
	import { Badge, Button, Card, Chip, ChipStrip, cn } from '@family/ui';
	import { getDay, todayIso, type OremusDay } from '#lib/core/ordo.js';
	import { anchors, dayNumber, isoOf } from '#lib/core/calendar1962.js';

	interface Props {
		year: number;
		tv?: boolean;
		tvParam?: string;
	}

	interface SeasonWedge {
		id: string;
		label: string;
		startIso: string;
		endIso: string;
		focusIso: string;
		color: string;
		colorName: string;
		summary: string;
	}

	let { year, tv = false, tvParam = '' }: Props = $props();

	let svgHost = $state<HTMLDivElement | null>(null);
	let svgLoaded = $state(false);
	let fallbackImg = $state(false);

	const today = todayIso();
	const todayInYear = $derived(Number(today.slice(0, 4)) === year ? today : `${year}-01-01`);
	let selectedIso = $state<string | null>(null);
	const activeIso = $derived(selectedIso && Number(selectedIso.slice(0, 4)) === year ? selectedIso : todayInYear);
	const activeDay = $derived<OremusDay>(getDay(activeIso));

	const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
	const dayCount = (y: number) => (isLeap(y) ? 366 : 365);

	function indexToIso(y: number, idx: number): string {
		const dt = new Date(Date.UTC(y, 0, 1 + idx, 12));
		return dt.toISOString().slice(0, 10);
	}

	function isoToIndex(iso: string): number {
		const y = Number(iso.slice(0, 4));
		const start = Date.UTC(y, 0, 1, 12);
		const cur = Date.parse(`${iso}T12:00:00Z`);
		return Math.max(0, Math.min(dayCount(y) - 1, Math.round((cur - start) / 86_400_000)));
	}

	function isoShift(iso: string, delta: number): string {
		const dt = new Date(`${iso}T12:00:00Z`);
		dt.setUTCDate(dt.getUTCDate() + delta);
		return dt.toISOString().slice(0, 10);
	}

	function shortRange(startIso: string, endIso: string): string {
		const fmt = (iso: string) =>
			new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
		return `${fmt(startIso)} – ${fmt(endIso)}`;
	}

	const yearAnchors = $derived(anchors(year));

	// 8 Liturgical Season wedges for the year (powers the TV Season Compass & wedge arc overlay).
	const seasonWedges = $derived.by<SeasonWedge[]>(() => {
		const a = yearAnchors;
		const jan1 = dayNumber(year, 1, 1);
		const jan13 = dayNumber(year, 1, 13);
		const dec24 = dayNumber(year, 12, 24);
		const dec25 = dayNumber(year, 12, 25);
		const dec31 = dayNumber(year, 12, 31);
		return [
			{
				id: 'epiphany',
				label: 'Christmastide & Epiphany',
				startIso: isoOf(jan1),
				endIso: isoOf(jan13),
				focusIso: `${year}-01-06`,
				color: '#c9a959',
				colorName: 'White',
				summary: 'Circumcision, Holy Name, Epiphany, and Holy Family.'
			},
			{
				id: 'after-epiphany',
				label: 'After Epiphany',
				startIso: isoOf(jan13 + 1),
				endIso: isoOf(a.septuagesima - 1),
				focusIso: isoOf(jan13 + 1),
				color: '#3f7647',
				colorName: 'Green',
				summary: 'Sundays manifesting Our Lord’s hidden life and miracles.'
			},
			{
				id: 'septuagesima',
				label: 'Septuagesima',
				startIso: isoOf(a.septuagesima),
				endIso: isoOf(a.ashWednesday - 1),
				focusIso: isoOf(a.septuagesima),
				color: '#6e4582',
				colorName: 'Violet',
				summary: 'Pre-Lent preparation: Alleluia is laid aside.'
			},
			{
				id: 'lent',
				label: 'Lent',
				startIso: isoOf(a.ashWednesday),
				endIso: isoOf(a.passionSunday - 1),
				focusIso: isoOf(a.ashWednesday),
				color: '#6e4582',
				colorName: 'Violet',
				summary: 'Forty days of prayer, fasting, almsgiving, and Stations of the Cross.'
			},
			{
				id: 'passiontide',
				label: 'Passiontide & Holy Week',
				startIso: isoOf(a.passionSunday),
				endIso: isoOf(a.holySaturday),
				focusIso: isoOf(a.palmSunday),
				color: '#5a2f6e',
				colorName: 'Violet',
				summary: 'Veiled crosses, Palm Sunday, and the Sacred Triduum.'
			},
			{
				id: 'eastertide',
				label: 'Eastertide',
				startIso: isoOf(a.easter),
				endIso: isoOf(a.pentecost - 1),
				focusIso: isoOf(a.easter),
				color: '#c9a959',
				colorName: 'White',
				summary: 'Fifty days of Paschal joy through the Ascension.'
			},
			{
				id: 'pentecost',
				label: 'Time after Pentecost',
				startIso: isoOf(a.pentecost),
				endIso: isoOf(a.advent1 - 1),
				focusIso: isoOf(a.pentecost),
				color: '#3f7647',
				colorName: 'Green',
				summary: 'Pentecost, Corpus Christi, Sacred Heart, All Saints, and Christ the King.'
			},
			{
				id: 'advent',
				label: 'Advent & Christmas',
				startIso: isoOf(a.advent1),
				endIso: isoOf(dec31),
				focusIso: Number(today.slice(0, 4)) === year && today >= isoOf(a.advent1) ? today : isoOf(a.advent1),
				color: '#6e4582',
				colorName: 'Violet · White',
				summary: `Jesse Tree (${shortRange(isoOf(a.advent1), isoOf(dec24))}) & Nativity (${shortRange(isoOf(dec25), isoOf(dec31))}).`
			}
		];
	});

	// Quick feast jump targets for Desktop/Phone.
	const seasonStops = $derived.by(() => {
		const a = yearAnchors;
		return [
			...(Number(today.slice(0, 4)) === year ? [{ label: 'Today', iso: today }] : []),
			{ label: 'Epiphany', iso: `${year}-01-06` },
			{ label: 'Ash Wednesday', iso: isoOf(a.ashWednesday) },
			{ label: 'Easter', iso: isoOf(a.easter) },
			{ label: 'Pentecost', iso: isoOf(a.pentecost) },
			{ label: 'All Saints', iso: `${year}-11-01` },
			{ label: 'Advent', iso: isoOf(a.advent1) },
			{ label: 'Christmas', iso: `${year}-12-25` }
		];
	});

	// Active season wedge (used in TV Season Compass mode).
	const activeWedge = $derived(
		seasonWedges.find((w) => activeIso >= w.startIso && activeIso <= w.endIso) ?? seasonWedges[0]
	);

	/** Build an SVG annular sector path on the 1000x1000 wheel (0° = 12 o'clock, clockwise). */
	function wedgePath(startIso: string, endIso: string, rInner = 170, rOuter = 472): string {
		const total = dayCount(year);
		const i0 = isoToIndex(startIso);
		const i1 = isoToIndex(endIso) + 1;
		const a0 = (i0 / total) * 2 * Math.PI - Math.PI / 2;
		const a1 = (i1 / total) * 2 * Math.PI - Math.PI / 2;
		const largeArc = a1 - a0 > Math.PI ? 1 : 0;
		const x0 = 500 + rOuter * Math.cos(a0);
		const y0 = 500 + rOuter * Math.sin(a0);
		const x1 = 500 + rOuter * Math.cos(a1);
		const y1 = 500 + rOuter * Math.sin(a1);
		const x2 = 500 + rInner * Math.cos(a1);
		const y2 = 500 + rInner * Math.sin(a1);
		const x3 = 500 + rInner * Math.cos(a0);
		const y3 = 500 + rInner * Math.sin(a0);
		return [
			`M ${x0.toFixed(1)} ${y0.toFixed(1)}`,
			`A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`,
			`L ${x2.toFixed(1)} ${y2.toFixed(1)}`,
			`A ${rInner} ${rInner} 0 ${largeArc} 0 ${x3.toFixed(1)} ${y3.toFixed(1)}`,
			'Z'
		].join(' ');
	}

	let dieEls: SVGElement[] = [];

	function updateHighlight(iso: string, wedge: SeasonWedge) {
		if (!svgHost) return;
		const svg = svgHost.querySelector('svg');
		if (!svg) return;
		const idx = isoToIndex(iso);
		const total = Math.max(dieEls.length, dayCount(year));

		for (const el of dieEls) {
			el.style.filter = '';
			el.style.stroke = '';
			el.style.strokeWidth = '';
		}

		// Desktop/Phone: highlight the exact hovered/tapped day wedge.
		if (!tv) {
			const target = dieEls[idx];
			if (target) {
				target.style.stroke = '#b48a38';
				target.style.strokeWidth = '4';
				target.style.filter = 'brightness(1.18)';
			}
		}

		// TV: draw the glowing season wedge sector so it reads clearly from the couch.
		const arc = svg.querySelector<SVGPathElement>('#oremus-wedge');
		if (arc) {
			if (tv) {
				arc.setAttribute('d', wedgePath(wedge.startIso, wedge.endIso));
				arc.setAttribute('fill', wedge.color);
				arc.setAttribute('fill-opacity', '0.26');
				arc.setAttribute('stroke', '#b48a38');
				arc.setAttribute('stroke-width', '5');
				arc.removeAttribute('hidden');
			} else {
				arc.setAttribute('hidden', '');
			}
		}

		// Golden needle: points to active day on Desktop/Phone, or Today on TV.
		const needle = svg.querySelector<SVGGElement>('#oremus-needle');
		if (needle) {
			const needleIdx = tv ? isoToIndex(todayInYear) : idx;
			const angle = ((needleIdx + 0.5) / total) * 360;
			needle.setAttribute('transform', `rotate(${angle.toFixed(2)} 500 500)`);
		}
	}

	$effect(() => {
		const y = year;
		const host = svgHost;
		if (!host) return;
		let cancelled = false;
		svgLoaded = false;
		fallbackImg = false;

		fetch(url(`/ordo/wheel-${y}.svg`))
			.then((r) => {
				if (!r.ok) throw new Error('missing wheel');
				return r.text();
			})
			.then((svgText) => {
				if (cancelled || !host) return;
				const parsed = new DOMParser().parseFromString(svgText, 'image/svg+xml');
				const svg = parsed.documentElement;
				if (!svg || svg.nodeName.toLowerCase() !== 'svg') throw new Error('bad svg');
				svg.setAttribute('class', 'block size-full select-none');

				const ns = 'http://www.w3.org/2000/svg';

				// Season highlight wedge overlay (visible in TV Season Compass mode).
				const wedgeEl = parsed.createElementNS(ns, 'path');
				wedgeEl.setAttribute('id', 'oremus-wedge');
				wedgeEl.setAttribute('pointer-events', 'none');
				wedgeEl.setAttribute('stroke-linejoin', 'round');
				wedgeEl.setAttribute('hidden', '');
				svg.appendChild(wedgeEl);

				// Golden Today/Selection pointer needle inside the 1000x1000 coordinate space.
				const needle = parsed.createElementNS(ns, 'g');
				needle.setAttribute('id', 'oremus-needle');
				needle.setAttribute('pointer-events', 'none');
				const line = parsed.createElementNS(ns, 'line');
				line.setAttribute('x1', '500');
				line.setAttribute('y1', '360');
				line.setAttribute('x2', '500');
				line.setAttribute('y2', '48');
				line.setAttribute('stroke', '#b48a38');
				line.setAttribute('stroke-width', '4.5');
				line.setAttribute('stroke-linecap', 'round');
				line.setAttribute('stroke-dasharray', '6 4');
				const dot = parsed.createElementNS(ns, 'circle');
				dot.setAttribute('cx', '500');
				dot.setAttribute('cy', '38');
				dot.setAttribute('r', '12');
				dot.setAttribute('fill', '#b48a38');
				dot.setAttribute('stroke', '#fbf7ee');
				dot.setAttribute('stroke-width', '4');
				needle.append(line, dot);
				svg.appendChild(needle);

				host.replaceChildren(document.importNode(svg, true));
				const liveSvg = host.querySelector('svg');
				if (!liveSvg) return;
				dieEls = Array.from(liveSvg.querySelectorAll<SVGElement>('path.dies'));
				if (!tv) {
					dieEls.forEach((el, idx) => {
						const iso = indexToIso(y, idx);
						el.style.cursor = 'pointer';
						el.setAttribute('data-iso', iso);
						el.addEventListener('pointerenter', () => {
							selectedIso = iso;
						});
						el.addEventListener('click', () => {
							selectedIso = iso;
						});
					});
				}
				svgLoaded = true;
				updateHighlight(activeIso, activeWedge);
			})
			.catch(() => {
				if (!cancelled) fallbackImg = true;
			});

		return () => {
			cancelled = true;
			dieEls = [];
		};
	});

	$effect(() => {
		if (svgLoaded) updateHighlight(activeIso, activeWedge);
	});
</script>

{#if tv}
	<!-- TV Season Compass: compact visual wheel with glowing season wedge on the left, D-pad season tiles on the right. -->
	<section
		class="grid min-h-0 w-full flex-1 grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] items-center gap-6"
		aria-label="Liturgical Year Season Compass"
	>
		<figure class="m-0 flex min-h-0 flex-col items-center gap-2">
			<div class="aspect-square max-h-[calc(100dvh-215px)] w-auto rounded-full border border-gold/50 bg-[#fbf8f1] p-2 shadow-paper">
				{#if fallbackImg}
					<img class="block size-full object-contain" src={url(`/ordo/wheel-${year}.svg`)} alt="Liturgical Year {year}" />
				{:else}
					<div bind:this={svgHost} class="size-full"></div>
				{/if}
			</div>
			<figcaption class="text-center text-xs text-faint italic">
				Gold pin marks Today · Highlighted wedge shows selected season
			</figcaption>
		</figure>

		<div class="flex min-h-0 flex-col gap-3">
			<Card class="flex flex-col gap-2 p-4">
				<div class="flex flex-wrap items-center gap-2">
					<Badge variant="outline" dot={activeWedge.color}>{activeWedge.colorName}</Badge>
					<span class="font-sc text-xs tracking-[0.05em] text-faint">{shortRange(activeWedge.startIso, activeWedge.endIso)}</span>
					{#if todayInYear >= activeWedge.startIso && todayInYear <= activeWedge.endIso}
						<Badge variant="gold" size="sm">We Are Here</Badge>
					{/if}
				</div>
				<h2 class="m-0 text-2xl leading-tight font-semibold text-ink">{activeWedge.label}</h2>
				<p class="m-0 text-base leading-snug text-soft">{activeWedge.summary}</p>
				<div class="pt-1" {@attach tvArea({ id: 'wheel-card' })}>
					<Button variant="primary" size="sm" href={url(`/?date=${activeWedge.focusIso}${tvParam}`)} {@attach tvItem({ id: 'wheel-open' })}>
						<span>{todayInYear >= activeWedge.startIso && todayInYear <= activeWedge.endIso ? 'Open Today' : 'Open Season'}</span>
						<ArrowRight size={15} aria-hidden="true" />
					</Button>
				</div>
			</Card>

			<div class="grid grid-cols-2 gap-2" {@attach tvArea({ id: 'wheel-seasons', autofocus: true })}>
				{#each seasonWedges as w (w.id)}
					{@const isCurrent = todayInYear >= w.startIso && todayInYear <= w.endIso}
					<button
						type="button"
						class={cn(
							'flex cursor-pointer items-center gap-2.5 rounded-xl border border-rule bg-surface px-3 py-2 text-left text-ink transition-colors hover:border-gold',
							activeWedge.id === w.id && 'border-gold bg-well'
						)}
						onfocus={() => (selectedIso = w.focusIso)}
						onclick={() => (selectedIso = w.focusIso)}
						data-tv-preferred={isCurrent ? '' : undefined}
						{@attach tvItem({ id: `season-${w.id}` })}
					>
						<span class="size-2.5 shrink-0 rounded-full ring-1 ring-black/15" style:background={w.color} aria-hidden="true"></span>
						<span class="min-w-0 flex-1">
							<strong class="block truncate text-[15px] leading-tight">{w.label}</strong>
							<small class="block truncate text-xs text-faint">{shortRange(w.startIso, w.endIso)}</small>
						</span>
					</button>
				{/each}
			</div>
		</div>
	</section>
{:else}
	<!-- Desktop & Phone: full interactive 365-day wheel with hover/tap day inspection and 1-page print poster. -->
	<section
		class="grid min-h-0 w-full flex-1 grid-cols-1 items-center gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8 print:block"
		aria-label="Interactive Liturgical Year Wheel"
	>
		<h2 class="m-0 hidden text-center text-[26pt] leading-tight font-semibold text-[#2a2118] print:mb-3 print:block">
			The Liturgical Year {year}
		</h2>

		<figure class="m-0 flex min-h-0 w-full flex-col items-center gap-2.5">
			<div
				class={cn(
					'aspect-square w-full max-w-[580px] rounded-full border border-gold/50 bg-[#fbf8f1] p-2 shadow-paper lg:max-h-[calc(100dvh-235px)] lg:w-auto lg:max-w-full',
					'print:h-auto print:w-[180mm] print:max-w-full print:rounded-none print:border-0 print:bg-transparent print:p-0 print:shadow-none'
				)}
			>
				{#if fallbackImg}
					<img class="block size-full object-contain" src={url(`/ordo/wheel-${year}.svg`)} alt="Liturgical Year {year}" />
				{:else}
					<div bind:this={svgHost} class="size-full"></div>
				{/if}
			</div>
			<figcaption class="text-center text-[13px] text-faint italic print:text-[9pt] print:text-[#555]">
				Hover or tap any day slice on the wheel · 1962 Ordo (ordo.fsspx.org)
			</figcaption>
		</figure>

		<div class="flex flex-col gap-3 print:hidden">
			<Card class="flex flex-col gap-2.5 p-4">
				<div class="flex flex-wrap items-center gap-2">
					<span class="inline-flex items-center gap-1.5 font-sc text-[12.5px] tracking-[0.05em] text-faint">
						<Calendar size={14} aria-hidden="true" />
						{activeDay.displayDate}
					</span>
					{#if activeDay.isToday}
						<Badge variant="gold" size="sm">Today</Badge>
					{/if}
				</div>

				<h3 class="m-0 text-[22px] leading-tight font-semibold text-ink">{activeDay.feastTitle}</h3>

				<div class="flex flex-wrap items-center gap-1.5">
					<Badge variant="outline" dot={activeDay.color.accent}>{activeDay.color.name}</Badge>
					<Badge variant="outline">{activeDay.seasonName}</Badge>
					{#each activeDay.badges.filter((b) => b === 'Holy Day of Obligation' || b === 'Fast Day' || b === 'Abstinence') as b (b)}
						<Badge variant="rubric">{b}</Badge>
					{/each}
				</div>

				<p class="m-0 text-[15px] leading-snug text-soft">{activeDay.saint.story}</p>

				<div class="flex items-center gap-2 pt-1">
					<Button size="icon" variant="secondary" aria-label="Previous day on wheel" onclick={() => (selectedIso = isoShift(activeIso, -1))}>
						<ChevronLeft size={16} aria-hidden="true" />
					</Button>
					<Button variant="primary" size="sm" href={url(`/?date=${activeDay.date}${tvParam}`)} class="flex-1">
						<span>Open This Day</span>
						<ArrowRight size={15} aria-hidden="true" />
					</Button>
					<Button size="icon" variant="secondary" aria-label="Next day on wheel" onclick={() => (selectedIso = isoShift(activeIso, 1))}>
						<ChevronRight size={16} aria-hidden="true" />
					</Button>
				</div>
			</Card>

			<div class="flex flex-col gap-1.5">
				<span class="font-sc text-[12px] tracking-[0.06em] text-faint">Jump to a season or feast</span>
				<ChipStrip label="Wheel landmarks" class="flex-wrap overflow-visible pb-0">
					{#each seasonStops as stop (stop.label)}
						<Chip active={activeIso === stop.iso} onclick={() => (selectedIso = stop.iso)} class="h-8 px-2.5 text-[13.5px]">
							{stop.label}
						</Chip>
					{/each}
				</ChipStrip>
			</div>

			<Button variant="outline" size="sm" onclick={() => window.print()} class="w-full">
				<Printer size={16} aria-hidden="true" /> Print Wheel Poster
			</Button>
		</div>
	</section>
{/if}
