<script lang="ts">
	import 'media-chrome';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goBack, tvArea, tvItem, tvMedia } from '@family/tv-kit';

	let src = $state('');
	onMount(() => {
		// Three seconds of silence, so the demo needs no media files.
		const rate = 8000, n = rate * 3, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
		const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
		w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
		v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true);
		v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
		src = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
		return () => URL.revokeObjectURL(src);
	});
</script>

<svelte:head><title>Detail</title></svelte:head>

<h1>Story {page.url.searchParams.get('n')}</h1>
<div {@attach tvArea({ id: 'detail', autofocus: true, stop: 'row' })}>
	<button class="chip" onclick={() => goBack()} {@attach tvItem({ id: 'back' })}>Back to the shelf</button>
</div>

<media-controller audio class="player" {@attach tvMedia({ id: 'player' })}>
	<audio slot="media" {src} loop muted></audio>
	<media-control-bar>
		<media-seek-backward-button seekoffset="10" {@attach tvItem({ id: 'rew' })}></media-seek-backward-button>
		<media-play-button {@attach tvItem({ id: 'play' })}></media-play-button>
		<media-seek-forward-button seekoffset="10" {@attach tvItem({ id: 'fwd' })}></media-seek-forward-button>
		<media-time-display showduration></media-time-display>
	</media-control-bar>
</media-controller>

<style>
	.player { display: block; margin-top: 20px; width: 420px; }
</style>
