/**
 * One Back policy for every screen, every app and every way Back arrives (the remote in the APK,
 * Escape or Backspace on a keyboard, the phone's back gesture, a TV browser's Back):
 *
 *   1. close the open overlay;
 *   2. else pause any reading or playing;
 *   3. else go back a screen (or to home, when this screen was opened directly); in an app with a
 *      menu bar on TV: from the page up to the menu bar, and from the menu bar to the home tab;
 *   4. only from the home screen, exit.
 *
 * Overlays and sub-views are SvelteKit shallow-routing history entries (page.state.tvOverlay), so the
 * browser's own Back closes them too, and the APK, the phone and the TV browser all agree.
 */
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { decideBack, openModal, type BackStep } from './policy.js';
import { areaAvailable, currentFocus, focusCurrent, focusWithin, restoreFocus, settled } from './spatial.js';

declare global {
	interface Window {
		/** Read by packages/android-shell: the page runs Back and says whether it handled it. */
		familyTv?: { back: () => 'handled' | 'exit'; items: () => string[]; focus: (key: string) => void };
	}
	namespace App {
		interface PageState {
			/** The overlay or sub-view open on this history entry (see openOverlay). */
			tvOverlay?: string;
		}
	}
}

export interface Pausable {
	/** True while this thing is reading aloud, playing or turning pages by itself. */
	playing: () => boolean;
	pause: () => void;
}

const config = { home: '/', exitGuard: true, exitGuardMs: 2200, menu: '', tv: false };
/** Where focus was when each overlay opened, so it goes back there when the overlay closes. */
const openedFrom = new Map<string, string>();
const pausables = new Set<Pausable>();

// Fallback in-app history depth for WebViews lacking the Navigation API (e.g., Android 12 WebView).
let fallbackDepth = 0;
let closingOverlay = false;
let exitArmedUntil = 0;
let exitGuardTimer: ReturnType<typeof setTimeout> | undefined;
let exitPrompt = $state('');

export function configureBack(options: { home?: string; exitGuard?: boolean; exitGuardMs?: number; menu?: string; tv?: boolean }) {
	if (options.home) config.home = options.home;
	if (options.menu !== undefined) config.menu = options.menu;
	if (options.tv !== undefined) config.tv = options.tv;
	if (options.exitGuard !== undefined) config.exitGuard = options.exitGuard;
	if (options.exitGuardMs !== undefined) config.exitGuardMs = options.exitGuardMs;
}

/** Reactive prompt shown briefly when the double-Back exit guard arms on the home screen. */
export function exitGuardMessage(): string {
	return exitPrompt;
}

export function clearExitGuard() {
	exitArmedUntil = 0;
	exitPrompt = '';
	if (exitGuardTimer) {
		clearTimeout(exitGuardTimer);
		exitGuardTimer = undefined;
	}
}

/** Called from TvKit afterNavigate to keep the fallback route stack accurate when Navigation API is absent. */
export function noteNavigation(type: string, delta?: number | null) {
	closingOverlay = false;
	clearExitGuard();
	if (type === 'link' || type === 'goto') {
		fallbackDepth++;
	} else if (type === 'popstate') {
		fallbackDepth = Math.max(0, fallbackDepth + (delta ?? -1));
	}
}

/**
 * Registers something Back should pause before leaving the screen, beyond <audio> and <video>
 * (which are found by themselves). Returns the unregister function, so it fits in $effect:
 *   $effect(() => onBackPause({ playing: () => autoTurning, pause: () => (autoTurning = false) }));
 */
export function onBackPause(p: Pausable): () => void {
	pausables.add(p);
	return () => pausables.delete(p);
}

/** Audio and video that are playing. Mark background music with data-tv-back-ignore to leave it alone. */
function playingMedia(): HTMLMediaElement[] {
	return Array.from(document.querySelectorAll<HTMLMediaElement>('audio, video')).filter(
		(m) => !m.paused && !m.ended && !m.closest('[data-tv-back-ignore]')
	);
}

/** Whether an overlay is open: any, or the one with this id. */
export function overlayOpen(id?: string): boolean {
	const open = page.state.tvOverlay;
	return id ? open === id : Boolean(open);
}

/**
 * Opens an overlay (dialog, sheet, drawer, player view) as a history entry. `state` is anything the
 * screen wants to keep with it (e.g. which mode the player opened in). When the overlay closes,
 * focus returns to where it was.
 */
export function openOverlay(id: string, state: Partial<App.PageState> = {}): Promise<void> {
	const from = currentFocus();
	if (from) openedFrom.set(id, from);
	return goto(page.url.href, { shallow: true, state: { ...page.state, ...state, tvOverlay: id } });
}

/** Puts focus back where it was when this overlay opened (TvKit calls it as the overlay closes). */
export function returnFocus(id: string) {
	restoreFocus(openedFrom.get(id));
	openedFrom.delete(id);
}

/** Closes the open overlay by stepping back through history, as Back would. Guarded against double-Back races. */
export function closeOverlay() {
	if (!page.state.tvOverlay || closingOverlay) return;
	closingOverlay = true;
	history.back();
	setTimeout(() => {
		closingOverlay = false;
	}, 250);
}

function atHome(): boolean {
	return page.url.pathname === config.home;
}

type NavigationLike = {
	canGoBack: boolean;
	currentEntry: { index: number } | null;
	entries: () => { key: string; url: string | null; index: number }[];
	traverseTo: (key: string) => unknown;
};

/** The Navigation API lists only this app's own (same-origin) history entries. */
function nav(): NavigationLike | undefined {
	return (globalThis as { navigation?: NavigationLike }).navigation;
}

/** The home URL, keeping ?tv when the app is in TV mode. */
function homeUrl(): URL {
	const url = new URL(config.home, page.url.href);
	if (page.url.searchParams.has('tv')) url.search = '?tv';
	return url;
}

/** Goes back to the home screen: to its history entry if there is one, else replacing this screen. */
export function goHome(): Promise<unknown> {
	const n = nav();
	const here = n?.currentEntry?.index ?? -1;
	const entry = n
		?.entries()
		.filter((e) => e.index < here && e.url && new URL(e.url).pathname === config.home)
		.at(-1);
	if (n && entry) return Promise.resolve(n.traverseTo(entry.key));
	return goto(homeUrl(), { replace: true });
}

function hasBackHistory(): boolean {
	const n = nav();
	if (n) return Boolean(n.canGoBack);
	return fallbackDepth > 0;
}

/** Goes back one screen, or home when this screen was opened directly. */
export function goBack(): Promise<unknown> {
	if (hasBackHistory()) {
		history.back();
		return Promise.resolve();
	}
	return goto(homeUrl(), { replace: true });
}

/** Runs one press of Back. 'exit' means the app may close (only on the home screen, after double-Back if enabled). */
export function handleBack(): 'handled' | 'exit' {
	const modal = openModal(document);
	const media = playingMedia();
	const step: BackStep = decideBack({
		overlayOpen: overlayOpen() || Boolean(modal),
		playing: media.length > 0 || Array.from(pausables).some((p) => p.playing()),
		atHome: atHome(),
		canGoBack: hasBackHistory(),
		menu: !config.tv || !config.menu || !areaAvailable(config.menu) ? 'none' : focusWithin(config.menu) ? 'in' : 'away'
	});
	switch (step) {
		case 'close-overlay':
			clearExitGuard();
			if (overlayOpen()) closeOverlay();
			else modal?.close();
			return 'handled';
		case 'pause':
			clearExitGuard();
			for (const m of media) m.pause();
			for (const p of pausables) if (p.playing()) p.pause();
			return 'handled';
		case 'menu':
			clearExitGuard();
			focusCurrent(config.menu);
			return 'handled';
		case 'back':
			clearExitGuard();
			history.back();
			return 'handled';
		case 'home':
			clearExitGuard();
			// From the menu bar Back goes to the home tab: the remote lands on it too.
			goto(homeUrl(), { replace: true })
				.then(settled)
				.then(() => {
					if (config.tv && config.menu) focusCurrent(config.menu);
				});
			return 'handled';
		case 'exit':
			if (config.exitGuard) {
				const now = Date.now();
				if (now > exitArmedUntil) {
					exitArmedUntil = now + config.exitGuardMs;
					exitPrompt = 'Press Back again to exit';
					if (exitGuardTimer) clearTimeout(exitGuardTimer);
					exitGuardTimer = setTimeout(() => {
						exitPrompt = '';
						exitArmedUntil = 0;
						exitGuardTimer = undefined;
					}, config.exitGuardMs);
					return 'handled';
				}
				clearExitGuard();
			}
			return 'exit';
	}
}
