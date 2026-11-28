<!--
  The slow pictures shown while listening: a slideshow of paintings or the book's own plates (each fitted
  whole above the controls, never cropped), or, in Candlelight, a single breathing flame.
-->
<script lang="ts">
	import type { GallerySlide } from '#lib/server/listen.js';

	interface Props {
		candle: boolean;
		slide: GallerySlide | null;
		/** The caption dims with the controls. */
		quiet: boolean;
		title: string;
		subtitle: string;
	}
	let { candle, slide, quiet, title, subtitle }: Props = $props();
</script>

{#if candle}
	<div class="flex min-h-0 flex-1 flex-col items-center justify-center gap-2.5 text-center" aria-hidden="true">
		<span
			class="mb-2.5 h-7 w-4.5 animate-breathe rounded-[50%_50%_45%_45%] bg-[radial-gradient(circle_at_50%_70%,#fff2c2_0%,#e0a642_55%,rgb(200_110_30/0)_100%)] shadow-[0_0_60px_24px_rgb(224_166_66/0.22)]"
		></span>
		<p class="m-0 text-[26px] leading-[1.2] font-medium text-[#e6dccb]">{title}</p>
		<p class="m-0 text-[17px] text-[#c2b49d] italic">{subtitle}</p>
	</div>
{:else if slide}
	<figure class="m-0 flex min-h-0 flex-1 flex-col items-center gap-2">
		<div class="flex min-h-0 w-full flex-1 items-center justify-center">
			{#key slide.src}
				<img src={slide.src} alt={slide.title} decoding="async" class="block size-full animate-slide-in object-contain drop-shadow-[0_18px_40px_rgb(0_0_0/0.6)]" />
			{/key}
		</div>
		<figcaption class={['flex flex-wrap items-baseline justify-center gap-2.5 text-[15px] text-night-soft transition-opacity duration-500', quiet && 'opacity-25']}>
			<strong class="font-medium text-night-ink">{slide.title}</strong>
			<span class="italic">{slide.artist}</span>
		</figcaption>
	</figure>
{:else}
	<div class="flex-1"></div>
{/if}
