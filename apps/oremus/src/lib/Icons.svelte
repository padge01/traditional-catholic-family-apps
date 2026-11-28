<script lang="ts">
	let {
		name,
		size = 18
	}: {
		name: 'cross' | 'sun' | 'rosary' | 'prayer' | 'calendar' | 'eye' | 'music' | 'volume' | 'headphones' | 'tree';
		size?: number;
	} = $props();
</script>

{#if name === 'cross'}
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<path d="M12 3v18M6 9h12" />
		<circle cx="12" cy="9" r="1.4" fill="currentColor" stroke="none" />
	</svg>
{:else if name === 'sun'}
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<circle cx="12" cy="12" r="4" />
		<path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
	</svg>
{:else if name === 'rosary'}
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<circle cx="12" cy="9" r="6" stroke-dasharray="1.5 2.7" />
		<path d="M12 15v6M9.5 18.5h5" />
	</svg>
{:else if name === 'prayer'}
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v16.5H6.5A2.5 2.5 0 0 0 4 21V5.5z" />
		<path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v16.5h5.5A2.5 2.5 0 0 1 20 21V5.5z" />
	</svg>
{:else if name === 'calendar'}
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
		<path d="M8 3v4M16 3v4M3.5 10h17" />
	</svg>
{:else if name === 'eye'}
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
		<circle cx="12" cy="12" r="2.7" />
	</svg>
{:else if name === 'music'}
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<path d="M9 18V6l11-2v12" />
		<circle cx="6.5" cy="18" r="2.5" />
		<circle cx="17.5" cy="16" r="2.5" />
	</svg>
{:else if name === 'volume'}
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<path d="M11 5L6 9H3v6h3l5 4V5z" />
		<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />
	</svg>
{:else if name === 'headphones'}
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<path d="M4 13a8 8 0 0 1 16 0" />
		<rect x="3" y="13" width="3.5" height="6" rx="1.5" />
		<rect x="17.5" y="13" width="3.5" height="6" rx="1.5" />
	</svg>
{:else if name === 'tree'}
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<path d="M12 3l4.5 6h-2.5l4 5.5H13.5l3.5 4.5H7l3.5-4.5H6l4-5.5H7.5L12 3z" />
		<path d="M12 19v3" />
	</svg>
{/if}
