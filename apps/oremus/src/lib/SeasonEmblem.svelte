<script lang="ts">
	let { emblem, candles = 0, accent = '#c9a24b' }: { emblem: string; candles?: number; accent?: string } = $props();
	const cls = 'h-[42px] w-[52px] flex-none';
</script>

{#if emblem === 'advent'}
	<svg class={cls} viewBox="0 0 88 52" aria-label="Advent wreath with {candles} lit candles">
		<ellipse cx="44" cy="40" rx="34" ry="8" fill="none" stroke="#4f7450" stroke-width="5" opacity="0.85" />
		{#each [20, 36, 52, 68] as x, i (x)}
			{@const lit = i < candles}
			{@const fill = i === 2 ? '#c47589' : '#7d5a94'}
			<rect {x} y="19" width="6" height="19" rx="2" {fill} stroke="rgba(255,255,255,0.22)" stroke-width="0.7" />
			{#if lit}
				<path d="M{x + 3} 8 C{x + 6} 13 {x + 6} 17 {x + 3} 18 C{x} 17 {x} 13 {x + 3} 8 Z" fill="#f5c969" />
				<circle cx={x + 3} cy="14" r="7" fill="#f5c969" opacity="0.2" />
			{/if}
		{/each}
	</svg>
{:else if emblem === 'christmas' || emblem === 'epiphany'}
	<svg class={cls} viewBox="0 0 56 56" aria-hidden="true">
		<path d="M28 6 L32 22 L48 26 L32 30 L28 48 L24 30 L8 26 L24 22 Z" fill={accent} />
		<circle cx="28" cy="26" r="4" fill="#fff6de" />
	</svg>
{:else if emblem === 'lent'}
	<svg class={cls} viewBox="0 0 56 56" aria-hidden="true">
		<path d="M25 8 h6 v15 h14 v6 H31 v19 h-6 V29 H11 v-6 h14 z" fill={accent} />
	</svg>
{:else if emblem === 'easter'}
	<svg class={cls} viewBox="0 0 56 56" aria-hidden="true">
		<rect x="22" y="18" width="12" height="30" rx="3" fill="#efe6d2" stroke={accent} stroke-width="1.5" />
		<path d="M28 24 v12 M24 29 h8" stroke={accent} stroke-width="2" stroke-linecap="round" />
		<path d="M28 6 C32 11 32 15 28 17 C24 15 24 11 28 6 Z" fill="#f5c969" />
		<circle cx="28" cy="12" r="9" fill="#f5c969" opacity="0.22" />
	</svg>
{:else}
	<svg class={cls} viewBox="0 0 56 56" aria-hidden="true">
		<circle cx="28" cy="28" r="18" fill="none" stroke={accent} stroke-width="1.8" opacity="0.7" />
		<path d="M26 14 h4 v12 h10 v4 H30 v12 h-4 V30 H16 v-4 h10 z" fill={accent} />
	</svg>
{/if}
