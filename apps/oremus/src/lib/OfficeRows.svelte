<!--
  The rows of a Mass or an hour: one language as a single reading column, or Latin beside the
  vernacular (side by side from 1024px, one under the other on a phone). A part the vernacular
  lacks is read in Latin rather than left out.
-->
<script lang="ts">
	import { cn } from '@family/ui';
	import OfficeText from './OfficeText.svelte';
	import type { OfficeMode, OfficeRow } from './core/office.js';

	interface Props {
		rows: OfficeRow[];
		mode: OfficeMode;
		/** The vernacular's language code (for hyphenation and screen readers) and its name. */
		lang: string;
		langName: string;
	}
	let { rows, mode, lang, langName }: Props = $props();
	const missing = 'm-0 text-[0.8em] leading-snug text-faint italic';

	const opensSection = (row: OfficeRow) => {
		const first = (row[0].length ? row[0] : row[1])[0];
		return Array.isArray(first) && first[0] === 'h';
	};
</script>

<div
	class={cn('flex w-full flex-col text-[17.5px] leading-[1.56] text-ink sm:text-[18.5px]', mode !== 'both' && 'mx-auto max-w-[680px]')}
	data-office-rows={mode}
>
	{#each rows as row, i (i)}
		{@const [la, vernacular] = row}
		<section class={cn('py-3', i > 0 && opensSection(row) && 'mt-2 border-t border-rule pt-5')}>
			{#if mode === 'both'}
				<div class="grid grid-cols-1 gap-x-[clamp(28px,4vw,56px)] gap-y-2.5 lg:grid-cols-2">
					<OfficeText lines={la} lang="la" />
					{#if vernacular.length}
						<OfficeText lines={vernacular} {lang} class="text-[0.94em] text-soft lg:text-[1em]" />
					{:else if la.length}
						<p class={cn(missing, 'lg:pt-8')}>The Ordo has no {langName} text for this part.</p>
					{/if}
				</div>
			{:else if mode === 'latin' || !vernacular.length}
				<OfficeText lines={la.length ? la : vernacular} lang={la.length ? 'la' : lang} />
				{#if mode !== 'latin' && la.length}
					<p class={cn(missing, 'mt-1.5')}>In Latin: the Ordo has no {langName} text for this part.</p>
				{/if}
			{:else}
				<OfficeText lines={vernacular} {lang} />
			{/if}
		</section>
	{/each}
</div>
