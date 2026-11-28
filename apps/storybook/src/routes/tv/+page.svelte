<!--
  Family TV Apps: the page a Fire TV or Android TV opens in Downloader to install or update the offline apps.
  Plain links only (no app shell), so even the simplest TV browser can use it.
-->
<script lang="ts">
	let { data } = $props();
</script>

<svelte:head><title>Family TV Apps · Downloader</title></svelte:head>

<div class="min-h-dvh bg-[#191511] px-5 py-7 font-[Georgia,serif] text-[#f2e8d4]">
	<main class="mx-auto max-w-[680px]">
		<h1 class="m-0 mb-1.5 text-[28px] font-normal tracking-[0.03em] text-[#e8c77b]">Family TV Apps</h1>
		<p class="m-0 mb-5.5 text-base leading-[1.45] text-[#f2e8d4]/72">
			Tap any app below in Fire TV or Android TV <strong>Downloader</strong> to install or update directly.
		</p>
		<div class="flex flex-col gap-3.5">
			{#each data.apps as a (a.file)}
				{@const card = 'block rounded-[14px] border-2 border-[#d4ad5c]/45 bg-[#231d17] px-5 py-4.5 text-inherit no-underline'}
				{#if a.ok}
					<a class="{card} hover:border-[#d4ad5c] hover:bg-[#2d251d] focus:border-[#d4ad5c] focus:bg-[#2d251d] focus:outline-none" href="/tv/{a.file}">
						{@render body(a.name, a.desc, `Download ${a.file} · ${a.size}`)}
					</a>
				{:else}
					<div class="{card} opacity-45">{@render body(a.name, a.desc, a.size)}</div>
				{/if}
			{/each}
		</div>
	</main>
</div>

{#snippet body(name: string, desc: string, note: string)}
	<strong class="mb-1 block text-[22px] text-[#f7e6bf]">{name}</strong>
	<span class="mb-2 block text-[15px] text-[#f2e8d4]/78">{desc}</span>
	<small class="inline-block rounded-full bg-[#d4ad5c]/18 px-2.5 py-1 text-[13px] text-[#e8c77b]">{note}</small>
{/snippet}
