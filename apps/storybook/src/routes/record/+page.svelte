<script lang="ts">
	import { url } from '@family/web-shell/paths';
	import { onDestroy, onMount } from 'svelte';
	import { Badge, Button, Card, Page, Select } from '@family/ui';
	import { Check, ChevronLeft, ChevronRight, Mic, RotateCcw, Square, Upload } from '@lucide/svelte';

	/**
	 * Family recording (home only): choose a book and a page, read its words aloud, listen back, and keep it.
	 * Recordings go to the home server (DATA/recordings/) with a note of the words, for Jess to align later.
	 */
	let { data } = $props();

	type Saved = { file: string; page: number; voice: string; at: string };

	let slug = $state('');
	let pageN = $state(0);
	let voice = $state('');
	let recorder: MediaRecorder | null = null;
	let stream: MediaStream | null = null;
	let chunks: Blob[] = [];
	let recording = $state(false);
	let take = $state<{ blob: Blob; src: string } | null>(null);
	let seconds = $state(0);
	let tickTimer: ReturnType<typeof setInterval> | undefined;
	let busy = $state(false);
	let message = $state('');
	let problem = $state('');
	let saved = $state<Saved[]>([]);

	const current = $derived(data.books.find((b) => b.slug === slug) ?? data.books[0]);
	const leaf = $derived(current?.pages[pageN]);
	const supported = typeof window === 'undefined' || ('MediaRecorder' in window && Boolean(navigator.mediaDevices?.getUserMedia));
	const donePages = $derived(new Set(saved.map((s) => s.page)));
	const bookItems = $derived(data.books.map((b) => ({ value: b.slug, label: b.title })));
	const pageItems = $derived(
		(current?.pages ?? []).map((p) => ({ value: String(p.n), label: `${p.title ? 'Title page' : `Page ${p.n}`}${donePages.has(p.n) ? ' ✓ recorded' : ''}` }))
	);

	onMount(() => {
		try {
			voice = localStorage.getItem('storybook:record:voice') ?? '';
			slug = localStorage.getItem('storybook:record:book') ?? '';
		} catch {
			/* not remembered */
		}
		if (!data.books.some((b) => b.slug === slug)) slug = data.books[0]?.slug ?? '';
	});

	onDestroy(() => {
		if (typeof window === 'undefined') return;
		stopStream();
		clearInterval(tickTimer);
		if (take) URL.revokeObjectURL(take.src);
	});

	$effect(() => {
		if (!slug) return;
		try {
			localStorage.setItem('storybook:record:book', slug);
		} catch {
			/* not remembered */
		}
		loadSaved(slug);
	});

	async function loadSaved(s: string) {
		try {
			const res = await fetch(url(`/api/recordings?book=${encodeURIComponent(s)}`));
			if (res.ok) saved = ((await res.json()) as { recordings: Saved[] }).recordings;
		} catch {
			/* the list is only a convenience */
		}
	}

	function choose(nextSlug: string, nextPage: number) {
		if (recording) return;
		discard();
		slug = nextSlug;
		pageN = Math.max(0, Math.min((data.books.find((b) => b.slug === nextSlug)?.pages.length ?? 1) - 1, nextPage));
		message = '';
		problem = '';
	}

	function pickType(): string {
		for (const t of ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm']) {
			if (MediaRecorder.isTypeSupported(t)) return t;
		}
		return '';
	}

	function stopStream() {
		stream?.getTracks().forEach((t) => t.stop());
		stream = null;
	}

	async function start() {
		problem = '';
		message = '';
		discard();
		try {
			stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
		} catch {
			problem = 'The microphone could not be opened. Please allow microphone access for this site and try again.';
			return;
		}
		const mimeType = pickType();
		recorder = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 64_000 });
		chunks = [];
		recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
		recorder.onstop = () => {
			const blob = new Blob(chunks, { type: recorder?.mimeType || mimeType || 'audio/webm' });
			take = { blob, src: URL.createObjectURL(blob) };
			stopStream();
		};
		recorder.start();
		recording = true;
		seconds = 0;
		tickTimer = setInterval(() => seconds++, 1000);
	}

	function stop() {
		clearInterval(tickTimer);
		recording = false;
		if (recorder?.state === 'recording') recorder.stop();
	}

	function discard() {
		if (take) URL.revokeObjectURL(take.src);
		take = null;
	}

	async function keep() {
		if (!take || !current) return;
		const name = voice.trim();
		if (!name) {
			problem = 'Please write who is reading (for example “Mum”) first.';
			return;
		}
		busy = true;
		problem = '';
		try {
			localStorage.setItem('storybook:record:voice', name);
		} catch {
			/* not remembered */
		}
		try {
			const q = new URLSearchParams({ book: current.slug, page: String(pageN), voice: name });
			const res = await fetch(url(`/api/recordings?${q}`), {
				method: 'POST',
				headers: { 'content-type': take.blob.type.split(';')[0] || 'audio/webm' },
				body: take.blob
			});
			if (!res.ok) {
				const why = (await res.json().catch(() => null)) as { message?: string } | null;
				throw new Error(why?.message ?? `The server said ${res.status}`);
			}
			saved = ((await res.json()) as { recordings: Saved[] }).recordings;
			message = `Kept page ${pageN === 0 ? 'title' : pageN}. Thank you!`;
			discard();
		} catch (e) {
			problem = `It wasn’t kept: ${(e as Error).message}. The recording is still here, so you can try again.`;
		} finally {
			busy = false;
		}
	}

	const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
	const big = 'h-13 px-6 text-[18px]';
</script>

<svelte:head><title>Record a reading · Storybook</title></svelte:head>

<Page class="max-w-[1000px]">
	<div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
		<h1 class="m-0 text-[30px] leading-[1.1] font-semibold tracking-[-0.01em] md:text-[34px]">Record a reading</h1>
		<p class="m-0 text-[15.5px] text-faint italic">Read a page aloud; the family’s own voices join the shelf.</p>
	</div>

	{#if !supported}
		<p class="m-0 rounded-xl border-l-4 border-rubric bg-surface px-4 py-3 text-ink" role="alert">This browser can’t record. Please use a recent Chrome, Edge, Firefox or Safari.</p>
	{:else if !current}
		<p class="m-0 text-soft">There are no books on the shelf yet.</p>
	{:else}
		<div class="grid gap-3 sm:grid-cols-[2fr_1fr]">
			<div class="flex flex-col gap-1.5">
				<span class="text-[15px] text-soft">Book</span>
				<Select value={current.slug} onValueChange={(v) => choose(v, 0)} items={bookItems} label="Book" />
			</div>
			<label class="flex flex-col gap-1.5">
				<span class="text-[15px] text-soft">Who is reading</span>
				<input
					bind:value={voice}
					maxlength="32"
					placeholder="e.g. Mum"
					autocomplete="off"
					class="h-11 rounded-xl border border-rule bg-surface px-3.5 font-serif text-base text-ink placeholder:text-faint hover:border-gold focus-visible:border-gold"
				/>
			</label>
		</div>

		<nav class="flex flex-wrap items-center gap-2" aria-label="Page">
			<Button variant="icon" size="icon" class="size-11" onclick={() => choose(current.slug, pageN - 1)} disabled={recording || pageN === 0} aria-label="Previous page">
				<ChevronLeft size={22} aria-hidden="true" />
			</Button>
			<div class="min-w-48 flex-1">
				<Select value={String(pageN)} onValueChange={(v) => choose(current.slug, Number(v))} items={pageItems} label="Page" />
			</div>
			<Button
				variant="icon"
				size="icon"
				class="size-11"
				onclick={() => choose(current.slug, pageN + 1)}
				disabled={recording || pageN >= current.pages.length - 1}
				aria-label="Next page"
			>
				<ChevronRight size={22} aria-hidden="true" />
			</Button>
			{#if donePages.has(pageN)}<Badge variant="gold" size="md"><Check size={14} aria-hidden="true" /> Recorded before</Badge>{/if}
		</nav>

		{#if leaf}
			<Card pad="lg" class="grid items-center gap-5 bg-paper sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
				<img
					src={url(`/media/${current.slug}/${leaf.img}`)}
					alt=""
					width={leaf.w}
					height={leaf.h}
					loading="lazy"
					decoding="async"
					class="h-auto max-h-[46vh] w-full rounded-[4px] bg-leaf object-contain"
				/>
				<div class="text-[21px] leading-normal sm:text-2xl">
					{#if leaf.heading}<h2 class="m-0 mb-[0.4em] font-sc text-[1em] leading-tight font-semibold text-soft">{leaf.heading}</h2>{/if}
					{#each leaf.text as t, i (i)}<p class="m-0 mb-[0.5em]">{t}</p>{/each}
					{#if leaf.moral}<p class="m-0 text-soft italic">{leaf.moral}</p>{/if}
				</div>
			</Card>
		{/if}

		<div class="flex flex-wrap items-center gap-3">
			{#if recording}
				<Button variant="primary" class={big} onclick={stop}><Square size={20} aria-hidden="true" /> Stop · {clock(seconds)}</Button>
				<span class="inline-flex items-center gap-2 font-semibold" role="status"><span class="size-3 animate-pulse rounded-full bg-rubric" aria-hidden="true"></span> Recording</span>
			{:else if take}
				<!-- svelte-ignore a11y_media_has_caption (the words are shown above) -->
				<audio controls src={take.src} class="min-w-60 flex-1"></audio>
				<Button variant="primary" class={big} onclick={keep} disabled={busy}><Upload size={20} aria-hidden="true" /> {busy ? 'Keeping…' : 'Keep this one'}</Button>
				<Button class={big} onclick={start} disabled={busy}><RotateCcw size={20} aria-hidden="true" /> Record again</Button>
			{:else}
				<Button variant="primary" class={big} onclick={start}><Mic size={20} aria-hidden="true" /> Record this page</Button>
			{/if}
		</div>

		{#if message}<p class="m-0 font-semibold text-ink" role="status">{message}</p>{/if}
		{#if problem}<p class="m-0 rounded-xl border-l-4 border-rubric bg-surface px-4 py-3 text-ink" role="alert">{problem}</p>{/if}
	{/if}
</Page>
