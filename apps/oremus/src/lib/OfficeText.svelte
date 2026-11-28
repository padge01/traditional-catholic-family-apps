<!--
  Liturgical text as the Missal and Breviary print it: ink for what is said, rubric red for what is
  done (and for ℣. ℟. ✠ and the psalm's asterisk). It is given plain lines (core/office.ts) and
  writes them as text, so nothing from a source can become markup.
-->
<script lang="ts">
	import { cn, type ClassValue } from '@family/ui';
	import { inlineParts, type OfficeLine } from '#lib/core/office.js';

	interface Props {
		lines: OfficeLine[];
		lang?: string;
		class?: ClassValue;
	}
	let { lines, lang, class: className }: Props = $props();
</script>

{#snippet words(text: string, rubricLine: boolean)}
	{#each inlineParts(text, rubricLine) as part, i (i)}{#if part.rubric === rubricLine}{part.text}{:else}<span
				class={part.rubric ? (part.text.trim().length > 2 ? 'text-rubric italic' : 'font-semibold text-rubric') : 'text-ink not-italic'}>{part.text}</span
			>{/if}{/each}
{/snippet}

<div {lang} class={cn('flex min-w-0 flex-col gap-1 wrap-break-word', className)} data-office-text>
	{#each lines as line, i (i)}
		{#if line === 0}
			<div class="h-2" aria-hidden="true"></div>
		{:else if typeof line === 'string'}
			<p class="m-0">{@render words(line, false)}</p>
		{:else if line[0] === 'h'}
			<h2 class="m-0 mb-0.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-[1em] leading-tight font-normal">
				<span class="font-sc text-[0.86em] font-medium tracking-[0.08em] text-gold">{line[1]}</span>
				{#if line[2]}<span class="text-[0.8em] text-rubric italic">{line[2]}</span>{/if}
			</h2>
		{:else if line[0] === 'r'}
			<p class="m-0 text-[0.88em] leading-snug text-rubric italic">{@render words(line[1], true)}</p>
		{:else if line[0] === 'm'}
			<p class="m-0 pl-[1.5em] -indent-[1.5em]">
				<span class={cn('text-rubric', line[1].length > 2 && 'italic')}>{line[1]}</span>
				{@render words(line[2], false)}
			</p>
		{:else if line[0] === 'i'}
			<p class="m-0 first-letter:font-semibold first-letter:text-rubric">{@render words(line[1], false)}</p>
		{:else}
			<p class="m-0 pl-[1.5em] -indent-[1.5em]">{@render words(line[1], false)}</p>
		{/if}
	{/each}
</div>
