<!-- What the remote's keys do here, in the line at the foot of a TV screen: never more than three at once. -->
<script lang="ts">
	let { hints }: { hints: (readonly [key: string, label: string])[] } = $props();
</script>

<p class="m-0 flex items-center gap-5 text-[16px] whitespace-nowrap text-soft" aria-hidden="true">
	{#each hints as [key, label] (key)}
		<span class="inline-flex items-center gap-2">
			<kbd class="inline-flex h-[25px] min-w-[30px] items-center justify-center rounded-md border border-rule bg-surface px-1.5 font-serif text-[14.5px] font-bold text-ink">{key}</kbd>
			{label}
		</span>
	{/each}
</p>
