<!--
  A brief word (status, which fades by itself) or a problem (an alert, until it is put right), floating just
  under the top bar. `night` for the always-dark film room and gallery.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		kind?: 'status' | 'problem';
		night?: boolean;
		children: Snippet;
	}
	let { kind = 'status', night = false, children }: Props = $props();
</script>

<p
	role={kind === 'problem' ? 'alert' : 'status'}
	class={[
		'fixed top-[calc(env(safe-area-inset-top)+68px)] z-60 m-0 inline-flex max-w-[calc(100vw-32px)] items-center gap-2.5 font-serif shadow-lift-high',
		kind === 'status'
			? 'right-6 animate-toast rounded-full px-5 py-2.5 text-[20px] tv:text-[22px]'
			: 'left-1/2 -translate-x-1/2 rounded-xl border-2 px-5 py-2.5 text-lg leading-[1.3] font-semibold',
		night ? 'border-night-ink/40 bg-[rgb(28_22_17/0.95)] text-night-ink' : 'border-ink bg-surface text-ink'
	]}
>
	{@render children()}
</p>
