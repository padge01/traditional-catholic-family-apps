<!--
  The calm full-screen player: slow pictures above, the transport below, the chapter list on request.
  Always dark, so tv-kit's ring is drawn in light ink here, day or evening.
-->
<script lang="ts">
	import { cn } from '@family/ui';
	import { nightTv } from '#lib/night.js';
	import ArtGallery from './ArtGallery.svelte';
	import ChapterList from './ChapterList.svelte';
	import PlayerTransport from './PlayerTransport.svelte';
	import type { ListenSession } from './session.svelte.js';

	interface Props {
		session: ListenSession;
		tv: boolean;
		onBack: () => void;
		onChapters: () => void;
		onChoose: (idx: number) => void;
	}
	let { session: s, tv, onBack, onChapters, onChoose }: Props = $props();
	const book = $derived(s.book!);
</script>

<div
	class={cn(
		'fixed inset-0 z-50 flex flex-col gap-3 bg-night px-[clamp(14px,3.5vw,40px)] pt-[max(14px,env(safe-area-inset-top))] pb-[max(14px,env(safe-area-inset-bottom))] font-serif text-night-ink',
		nightTv,
		tv && 'px-7 pt-3.5 pb-4'
	)}
	role="region"
	aria-label="Now playing: {book.title}"
>
	<ArtGallery
		candle={s.artMode === 'candle'}
		slide={s.slide}
		quiet={!s.hudVisible}
		title={book.title}
		subtitle={s.multi && s.chapter ? `Ch. ${s.chapterIdx + 1} of ${book.chapters.length} · ${s.chapter.title}` : book.subtitle}
	/>
	<PlayerTransport session={s} {onBack} {onChapters} />
	<ChapterList {book} current={s.chapterIdx} {onChoose} />
</div>
