<!--
  Family recording (home server only): a grown-up reads a saint's story, a Jesse Tree day or a prayer
  aloud on a phone or computer, and Today, the Jesse Tree and Prayers offer it as "Family recording".
-->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import { page } from '$app/state';
	import { Circle, Mic, Square, Trash2, Upload } from '@lucide/svelte';
	import { Button, Card, DateField, Page, SegmentedControl, Select } from '@family/ui';
	import { getDay, todayIso } from '#lib/core/ordo.js';
	import { getJesseView } from '#lib/core/jesseTree.js';
	import { FAMILY_PRAYERS, REGINA_CAELI } from '#lib/core/prayers.js';
	import { hasRecording, loadRecordings, recordingsAvailable, recordingUrl, slugKey } from '#lib/recordings.svelte.js';

	const tv = $derived(page.url.searchParams.has('tv'));
	const available = $derived(recordingsAvailable && !tv);
	const PRAYERS = [...FAMILY_PRAYERS, REGINA_CAELI];

	type Kind = 'saint' | 'jesse' | 'prayer';
	let kind = $state<Kind>('saint');
	let date = $state(todayIso());
	const day = $derived(getDay(date));
	const jesse = $derived(getJesseView(todayIso()));
	let jesseMd = $state(getJesseView(todayIso()).todayEntry.md);
	let prayerKey = $state(slugKey(FAMILY_PRAYERS[0].title));

	const target = $derived.by(() => {
		if (kind === 'saint') {
			return { key: `saint/${slugKey(day.feast)}`, title: day.feastTitle, text: `${day.saint.story}\n\n${day.saint.invocation}` };
		}
		if (kind === 'jesse') {
			const e = jesse.entries.find((x) => x.md === jesseMd) ?? jesse.entries[0];
			return { key: `jesse/${e.md}`, title: `${e.badge} · ${e.title}`, text: `${e.scripture} (${e.reference})\n\n${e.story}\n\n${e.prayer}` };
		}
		const p = PRAYERS.find((x) => slugKey(x.title) === prayerKey) ?? PRAYERS[0];
		return { key: `prayer/${slugKey(p.title)}`, title: p.title, text: p.en };
	});

	const jesseItems = $derived(jesse.entries.map((e) => ({ value: e.md, label: `${e.badge} · ${e.title}` })));
	const prayerItems = PRAYERS.map((p) => ({ value: slugKey(p.title), label: p.title }));

	const canRecord = typeof window !== 'undefined' && window.isSecureContext && Boolean(navigator.mediaDevices?.getUserMedia);
	let recorder: MediaRecorder | undefined;
	let stream: MediaStream | undefined;
	let chunks: Blob[] = [];
	let recording = $state(false);
	let take = $state<Blob | null>(null);
	let takeUrl = $state<string | null>(null);
	let status = $state('');
	let busy = $state(false);

	function pickType(): string {
		for (const t of ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm']) {
			if (MediaRecorder.isTypeSupported?.(t)) return t;
		}
		return '';
	}

	function discard() {
		if (takeUrl) URL.revokeObjectURL(takeUrl);
		take = null;
		takeUrl = null;
	}

	async function start() {
		discard();
		status = '';
		try {
			stream = await navigator.mediaDevices.getUserMedia({ audio: true });
		} catch {
			status = 'The microphone is not available. Please allow it in the browser.';
			return;
		}
		const type = pickType();
		recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
		chunks = [];
		recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
		recorder.onstop = () => {
			take = new Blob(chunks, { type: recorder?.mimeType || type || 'audio/webm' });
			takeUrl = URL.createObjectURL(take);
			stream?.getTracks().forEach((t) => t.stop());
			stream = undefined;
		};
		recorder.start();
		recording = true;
	}

	function stop() {
		recorder?.stop();
		recording = false;
	}

	async function save() {
		if (!take) return;
		busy = true;
		status = 'Saving…';
		try {
			const res = await fetch(recordingUrl(target.key), {
				method: 'POST',
				headers: { 'Content-Type': take.type.split(';')[0] },
				body: take
			});
			if (!res.ok) throw new Error((await res.json().catch(() => null))?.message ?? res.statusText);
			await loadRecordings();
			discard();
			status = `Saved. “${target.title}” now has a family recording.`;
		} catch (e) {
			status = `Not saved: ${(e as Error).message}`;
		} finally {
			busy = false;
		}
	}

	async function remove() {
		if (!confirm(`Delete the family recording of “${target.title}”?`)) return;
		busy = true;
		try {
			const res = await fetch(recordingUrl(target.key), { method: 'DELETE' });
			if (!res.ok) throw new Error(res.statusText);
			await loadRecordings();
			status = 'Deleted.';
		} catch (e) {
			status = `Not deleted: ${(e as Error).message}`;
		} finally {
			busy = false;
		}
	}

	onDestroy(() => {
		if (recorder?.state === 'recording') recorder.stop();
		stream?.getTracks().forEach((t) => t.stop());
		discard();
	});
</script>

<svelte:head><title>Family Recording · Oremus</title></svelte:head>

<Page narrow>
	<h1 class="m-0 text-[30px] leading-[1.1] font-semibold md:text-[clamp(28px,3.2vw,38px)]">Family Recording</h1>

	{#if !available}
		<Card class="text-[17px] leading-[1.45] text-soft">
			Family recording works on the home server, from a phone or computer. Open Oremus there to read a story or prayer aloud for the children.
		</Card>
	{:else}
		<p class="m-0 text-[17px] leading-[1.45] text-soft">Read a story or prayer aloud. The children will find it as “Family recording” on that page.</p>

		<div class="flex flex-col gap-2">
			<span class="font-sc text-sm leading-none tracking-[0.05em] text-faint" id="kind-label">What to read</span>
			<SegmentedControl
				bind:value={kind}
				label="What to read"
				block
				class="sm:w-fit"
				itemClass="sm:flex-none"
				items={[
					{ value: 'saint', label: 'Saint or feast' },
					{ value: 'jesse', label: 'Jesse Tree' },
					{ value: 'prayer', label: 'Prayer' }
				]}
			/>
		</div>

		{#if kind === 'saint'}
			<DateField bind:value={date} label="Day" />
		{:else if kind === 'jesse'}
			<div class="flex flex-col gap-1.5">
				<span class="text-[15px] text-soft">Day</span>
				<Select bind:value={jesseMd} items={jesseItems} label="Jesse Tree day" />
			</div>
		{:else}
			<div class="flex flex-col gap-1.5">
				<span class="text-[15px] text-soft">Prayer</span>
				<Select bind:value={prayerKey} items={prayerItems} label="Prayer" />
			</div>
		{/if}

		<article class="rounded-r-2xl border-l-2 border-gold bg-surface px-4 py-3.5">
			<h2 class="m-0 mb-2 text-[22px] leading-tight font-semibold">{target.title}</h2>
			<p class="m-0 text-[19px] leading-[1.55] whitespace-pre-line">{target.text}</p>
		</article>

		{#if !canRecord}
			<Card class="text-[17px] leading-[1.45] text-soft">
				Recording needs a secure page (https, or this computer itself). Open Oremus through the home server’s https address to record.
			</Card>
		{:else}
			<div class="flex flex-wrap items-center gap-2.5">
				{#if recording}
					<Button class="border-rubric text-rubric" onclick={stop}><Square size={16} aria-hidden="true" /> Stop</Button>
					<span class="inline-flex items-center gap-1.5 text-rubric" role="status"><Circle size={12} aria-hidden="true" class="animate-pulse fill-current" /> Recording…</span>
				{:else}
					<Button onclick={start} disabled={busy}><Mic size={16} aria-hidden="true" /> {take ? 'Record again' : 'Record'}</Button>
				{/if}
				{#if take && takeUrl}
					<audio controls src={takeUrl} class="max-w-full"></audio>
					<Button variant="primary" onclick={save} disabled={busy}><Upload size={16} aria-hidden="true" /> Save</Button>
					<Button variant="ghost" onclick={discard} disabled={busy}>Discard</Button>
				{/if}
			</div>
		{/if}

		{#if hasRecording(target.key) && !take}
			<div class="flex flex-wrap items-center gap-2.5">
				<span>Saved recording:</span>
				<audio controls preload="none" src={recordingUrl(target.key)} class="max-w-full"></audio>
				<Button onclick={remove} disabled={busy}><Trash2 size={16} aria-hidden="true" /> Delete</Button>
			</div>
		{/if}

		<p class="m-0 min-h-[1.4em] text-soft" role="status" aria-live="polite">{status}</p>
	{/if}
</Page>
