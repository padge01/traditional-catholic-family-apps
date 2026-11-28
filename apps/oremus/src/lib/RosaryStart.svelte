<!--
  The start of the Rosary on the TV: one screen, nothing to scroll. The leader's opening words and
  the whole order for tonight, as the chapel card has it, so everyone knows what is coming.

  The remote starts on Begin, at the foot. To its left are the two things that can be changed first
  (which mysteries, and who leads) and the short way (one decade). Up goes to the menu.
-->
<script lang="ts">
	import { url } from '@family/web-shell/paths';
	import { ChevronRight } from '@lucide/svelte';
	import { openOverlay, setKeyHints, TvDialog, tvArea, tvItem } from '@family/tv-kit';
	import { Page, cn } from '@family/ui';
	import Keys from '#lib/Keys.svelte';
	import { shrinkToFit } from '#lib/fit.js';
	import { clock } from '#lib/core/rosaryCues.js';
	import type { RosarySet } from '#lib/core/rosary.js';

	interface Props {
		set: RosarySet;
		/** Why these are today's mysteries ("Friday"), or '' when another set was chosen. */
		today: string;
		/** Tonight's order, numbered as on the card. */
		order: { title: string; note?: string }[];
		/** Whose recording leads the beads, or '' when the family reads everything. */
		voice: string;
		/** There is a recording to choose (or to do without). */
		voices: boolean;
		/** Seconds into the recording where it was left; 0 to start at the beginning. */
		resumeAt: number;
		onSet: () => void;
		onVoice: () => void;
		onBegin: (resume: boolean) => void;
		onDecade: (mystery: number) => void;
	}
	let { set, today, order, voice, voices, resumeAt, onSet, onVoice, onBegin, onDecade }: Props = $props();

	const first = $derived(set.mysteries[0]);
	const kind = $derived(set.name.replace('The ', '').replace(' Mysteries', ''));
	const resume = $derived(Boolean(voice) && resumeAt > 0);
	const half = $derived(Math.ceil(order.length / 2));

	// What OK does on the thing that has focus, said in the middle of the line at the foot.
	let focus = $state('start/begin');
	function focusin(e: FocusEvent) {
		focus = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-tv-key]')?.dataset.tvKey ?? '';
	}
	// With a place saved there are five buttons in the line, and room between them for one short hint.
	const hints = $derived<[string, string][]>(
		focus === 'start/set'
			? [['OK', resume ? 'Change' : 'Other mysteries']]
			: focus === 'start/voice'
				? [['OK', resume ? 'Change' : 'Another voice']]
				: focus === 'start/decade'
					? [['OK', resume ? 'Choose' : 'Choose a decade']]
					: focus === 'start/restart'
						? [['OK', 'Start over']]
						: focus === 'start/begin'
							? resume
								? [['OK', 'Carry on']]
								: [['OK', 'Begin'], ['▲', 'Menu']]
							: focus.startsWith('dialog-decade/')
								? [['OK', 'Pray this decade'], ['Back', 'Close']]
								: [['▼', 'Go to the page']]
	);
	// The hints live in the line at the foot here, not in tv-kit's floating bar.
	$effect(() => setKeyHints([]));

	const pill =
		'flex h-[34px] min-w-0 cursor-pointer items-center gap-1.5 rounded-full border border-rule bg-transparent px-3.5 font-serif text-[17px] leading-tight whitespace-nowrap text-ink [--tv-focus-lift:1] focus-visible:border-gold focus-visible:bg-gold focus-visible:text-on-gold focus-visible:[&_*]:text-on-gold';
</script>

<svelte:document onfocusin={focusin} />

<Page class="tv:h-full tv:gap-0 tv:p-0">
	<div class="grid h-full min-h-0 grid-rows-[minmax(0,1fr)_52px]">
		<div class="grid min-h-0 grid-cols-[262px_minmax(0,1fr)] gap-8 px-9.5 pt-2 pb-2.5">
			<figure class="m-0 flex min-h-0 flex-col items-center justify-center gap-3 pt-1.5">
				<div class="flex min-h-0 w-full flex-1 items-center justify-center">
					{#key first.art}
						<img
							src={url(`/media/art/${first.art}`)}
							alt={first.title}
							class="block max-h-full max-w-full rounded-[9px] border-[6px] border-solid border-surface shadow-[0_12px_30px_rgba(0,0,0,0.35)] ring-1 ring-gold/45"
						/>
					{/key}
				</div>
				<figcaption class="text-center text-[15.5px] leading-tight text-soft">
					{set.name}
					<em class="block text-faint">{today ? `Today’s mysteries · ${today}` : 'Not today’s mysteries'}</em>
				</figcaption>
			</figure>

			<div class="flex min-h-0 min-w-0 flex-col gap-[calc(11px*var(--fit,1))] overflow-hidden pt-1.5" {@attach shrinkToFit()}>
				<p class="m-0 -mb-[3px] text-[18px] font-[650] text-ink">The leader begins</p>
				<h1 class="m-0 text-[calc(38px*var(--fit,1))] leading-[1.06] font-semibold tracking-[-0.012em] text-balance text-ink">
					The Most Holy Rosary of the Blessed Virgin Mary
				</h1>
				<!-- Two columns, each its own list, so a note under one step does not stretch the step beside it. -->
				<div class="mt-0.5 grid grid-cols-2 items-start gap-x-[26px] text-[calc(20px*var(--fit,1))] leading-[1.15]">
					{#each [0, half] as from (from)}
						<ol class="m-0 flex list-none flex-col gap-[calc(9px*var(--fit,1))] p-0" start={from + 1}>
							{#each order.slice(from, from === 0 ? half : undefined) as step, i (i)}
								<li class="flex min-w-0 items-baseline gap-2.5">
									<span class="w-[22px] flex-none text-right text-[17px] text-faint tabular-nums">{from + i + 1}</span>
									<span>
										{step.title}
										{#if step.note}<small class="mt-[3px] block text-[15.5px] text-faint">{step.note}</small>{/if}
									</span>
								</li>
							{/each}
						</ol>
					{/each}
				</div>
				<p class="m-0 border-t border-rule pt-2.5 text-[calc(17px*var(--fit,1))] leading-[1.3] text-soft">
					{#if voice}
						<b class="font-[650] text-ink">{voice}</b> leads 1 to 4. From 5 on there is no recording: we read aloud together.
					{:else}
						There is no recording: we read everything aloud together.
					{/if}
				</p>
			</div>
		</div>

		<footer
			class="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border-t border-rule px-7"
			{@attach tvArea({ id: 'start', autofocus: true, stop: ['left', 'right', 'down'] })}
		>
			<div class="flex min-w-0 items-center justify-start gap-2">
				<button type="button" class={pill} onclick={onSet} aria-label="Mysteries: {kind}. Choose other mysteries" {@attach tvItem({ id: 'set' })}>
					<span class="text-soft">Mysteries</span><b class="font-[650]">{kind}</b>
				</button>
				{#if voices}
					<button type="button" class={pill} onclick={onVoice} aria-label="Voice: {voice || 'none'}. Choose another" {@attach tvItem({ id: 'voice' })}>
						<span class="text-soft">Voice</span><b class="font-[650]">{voice || 'None'}</b>
					</button>
				{/if}
			</div>
			<div class="flex min-w-0 justify-center overflow-hidden" data-ui="keys"><Keys {hints} /></div>
			<div class="flex min-w-0 items-center justify-end gap-2">
				<button type="button" class={pill} onclick={() => openOverlay('decade')} {@attach tvItem({ id: 'decade' })}>One decade</button>
				{#if resume}
					<button type="button" class={pill} onclick={() => onBegin(false)} {@attach tvItem({ id: 'restart' })}>Start over</button>
				{/if}
				<button type="button" class={cn(pill, 'pr-2 font-semibold')} data-tv-preferred onclick={() => onBegin(resume)} {@attach tvItem({ id: 'begin' })}>
					{resume ? `Carry on · ${clock(resumeAt)}` : 'Begin'}
					<ChevronRight size={18} aria-hidden="true" class="shrink-0 text-gold" />
				</button>
			</div>
		</footer>
	</div>
</Page>

<!-- One decade: which one. Its closing prayers follow it. -->
<TvDialog id="decade" label="One decade">
	<div class="flex w-[min(92vw,520px)] flex-col gap-3 font-serif text-ink">
		<h2 class="m-0 text-[26px] leading-tight font-semibold">One decade</h2>
		<p class="m-0 -mt-1.5 text-[17px] text-soft">{set.name}. The Hail Holy Queen follows it.</p>
		<ul class="m-0 flex list-none flex-col gap-1.5 p-0">
			{#each set.mysteries as m, i (m.number)}
				<li>
					<button
						type="button"
						class="grid h-[46px] w-full cursor-pointer grid-cols-[26px_minmax(0,1fr)_auto] items-center gap-3 rounded-[13px] border border-rule bg-surface px-3.5 text-left font-serif text-[20px] text-ink [--tv-focus-lift:1] focus-visible:border-gold focus-visible:bg-gold/14"
						onclick={() => onDecade(i)}
						{@attach tvItem({ id: `d${m.number}` })}
					>
						<span class="text-center text-[17px] text-faint tabular-nums">{m.number}</span>
						<span class="truncate font-[550]">{m.title}</span>
						<span class="text-[15.5px] text-faint italic">{m.fruit}</span>
					</button>
				</li>
			{/each}
		</ul>
	</div>
</TvDialog>
