<!--
  A side drawer or bottom sheet (bits-ui Dialog): focus trapped inside, the page behind dimmed.
  Controlled from outside, so an app can make it a history entry (tv-kit's openOverlay) and let every
  kind of Back close it: pass escapeToClose={false} and close it from the app's Back handling.

    <Drawer open={overlayOpen('music')} onOpenChange={(o) => !o && closeOverlay()} title="Sacred music"
      {@attach tvArea({ id: 'dialog-music', stop: 'all' })}> … </Drawer>
-->
<script lang="ts">
	import { Dialog } from 'bits-ui';
	import { X } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { tv } from 'tailwind-variants';
	import { cn, type ClassValue } from '../cn.js';
	import Button from './Button.svelte';

	interface Props {
		open: boolean;
		onOpenChange?: (open: boolean) => void;
		title: string;
		description?: string;
		side?: 'right' | 'bottom';
		/** Let bits-ui close it on Escape (off when the app's Back handling does it). */
		escapeToClose?: boolean;
		onOpenAutoFocus?: (e: Event) => void;
		onCloseAutoFocus?: (e: Event) => void;
		closeAttach?: Attachment<HTMLElement>;
		class?: ClassValue;
		children: Snippet;
		footer?: Snippet;
		[key: string | symbol]: unknown;
	}
	let {
		open,
		onOpenChange,
		title,
		description,
		side = 'right',
		escapeToClose = true,
		onOpenAutoFocus,
		onCloseAutoFocus,
		closeAttach,
		class: className,
		children,
		footer,
		...rest
	}: Props = $props();

	const drawer = tv({
		// The remote's ring sits on the drawer's own colour, flat: its gap and shadow are made for the page.
		base: 'fixed z-50 flex flex-col gap-3 border-rule bg-surface p-5 text-ink shadow-[0_24px_60px_-20px_rgb(0_0_0/0.6)] outline-none font-serif [--tv-focus-gap:var(--tv-raised)] [--tv-focus-shadow:0_0_#0000]',
		variants: {
			side: {
				right: 'inset-y-0 right-0 h-dvh w-[min(400px,100vw)] rounded-l-2xl border-l pt-[max(1.25rem,env(safe-area-inset-top))] animate-drawer-right',
				bottom: 'inset-x-0 bottom-0 max-h-[85dvh] w-full rounded-t-2xl border-t pb-[max(1.25rem,env(safe-area-inset-bottom))] animate-drawer-bottom'
			}
		}
	});
</script>

<Dialog.Root {open} {onOpenChange}>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]" />
		<Dialog.Content
			class={cn(drawer({ side }), className)}
			escapeKeydownBehavior={escapeToClose ? 'close' : 'ignore'}
			{onOpenAutoFocus}
			{onCloseAutoFocus}
			data-ui="drawer"
			{...rest}
		>
			<div class="flex items-center justify-between gap-3">
				<Dialog.Title class="m-0 text-[18px] leading-tight font-semibold">{title}</Dialog.Title>
				<Dialog.Close>
					{#snippet child({ props })}
						<Button {...props} variant="ghost" size="icon" aria-label="Close" {@attach closeAttach}><X size={18} aria-hidden="true" /></Button>
					{/snippet}
				</Dialog.Close>
			</div>
			{#if description}<Dialog.Description class="m-0 text-[14px] text-faint">{description}</Dialog.Description>{/if}
			<!-- A list that scrolls cuts off whatever leaves it: on TV the rows do not lift, and there is room
			     around each for the whole ring (7px), so it is never cut at the sides or laid over a neighbour. -->
			<div class="-mx-2 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-2 py-1 [--tv-focus-lift:1] tv:-mx-3 tv:gap-2.5 tv:px-3 tv:py-2">
				{@render children()}
			</div>
			{#if footer}<div class="border-t border-rule pt-3">{@render footer()}</div>{/if}
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
