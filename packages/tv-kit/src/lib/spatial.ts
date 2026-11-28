/**
 * Spatial focus for TV remotes and keyboards, built on Norigin Spatial Navigation Core
 * (@noriginmedia/norigin-spatial-navigation-core). See the README for why this library.
 *
 * Svelte attachments register DOM elements with it:
 *   <nav {@attach tvArea({ id: 'topbar', stop: ['up', 'left', 'right'] })}> … </nav>
 *   <ul {@attach tvArea({ id: 'shelf', stop: 'row', autofocus: true })}>
 *     <li><a href=… {@attach tvItem({ id: book.slug })}>…</a></li>
 *   </ul>
 *
 * Areas remember their last focused child (also across screens, when they and their items have ids).
 * Only items that can be seen take focus: inert or hidden content, anything behind a modal dialog,
 * and auto-hidden media controls are skipped. OK/Enter stays native: it clicks the focused button.
 */
import {
	GetBoundingClientRectAdapter,
	ROOT_FOCUS_KEY,
	SpatialNavigation,
	type AddEventListenersOptions,
	type FocusableComponentLayout
} from '@noriginmedia/norigin-spatial-navigation-core';
import type { Attachment } from 'svelte/attachments';
import { arrowOf, isAvailable, isEditable, mediaControlsHidden, stopDirections, type Direction } from './policy.js';

export interface AreaOptions {
	/** A stable id. Lets the area remember its last focused item across screens. */
	id?: string;
	/**
	 * Directions in which focus may not leave the area: 'row' (left and right: a row that stops at
	 * its ends), 'column', 'all' (a dialog), or a list such as ['up', 'left', 'right'] for a top bar.
	 */
	stop?: Direction[] | 'row' | 'column' | 'all';
	/** Focus this area when a screen opens and nothing else has focus. */
	autofocus?: boolean;
	/** Start at the beginning each time the area appears, forgetting where the remote was last time (a list read from the top). */
	fresh?: boolean;
}

export interface ItemOptions {
	/** A stable id within its area (e.g. a book's slug), so the area can remember it across screens. */
	id?: string;
	/** Called for each arrow pressed on this item. Return false when it handled the key, to keep focus here. */
	onArrow?: (direction: Direction) => boolean | void;
	/** Take this item out of remote navigation. */
	disabled?: boolean;
}

interface Entry {
	key: string;
	node: HTMLElement;
	area: boolean;
	opts: AreaOptions & ItemOptions;
	parent: string;
	focusable: boolean;
	preferred?: string;
	registered: boolean;
}

const entries = new Map<string, Entry>();
const pending = new Set<Entry>();
/** Area key → its last focused direct child, kept while the app is open. */
const memory = new Map<string, string>();
/** The last focused item and its areas, innermost first: where focus goes back to when it is lost. */
let chain: string[] = [];
let counter = 0;
let started = false;
let flushQueued = false;
const config = { spatial: false };

const PREFERRED = '[aria-current]:not([aria-current="false"]), [data-tv-preferred]';

/** Norigin's web adapter, with the key handling tv-kit needs. */
class TvAdapter extends GetBoundingClientRectAdapter {
	#down?: (e: KeyboardEvent) => void;
	#up?: (e: KeyboardEvent) => void;

	override addEventListeners({ keyDown, keyUp }: AddEventListenersOptions) {
		this.#down = (e) => {
			const direction = arrowOf(e.key);
			if (!direction || !config.spatial || e.defaultPrevented) return;
			if (e.altKey || e.ctrlKey || e.metaKey || isEditable(e.target)) return;
			e.preventDefault();
			refresh();
			if (!ensureFocus()) return; // the first press only shows where focus is
			if (wakeMedia()) return;
			keyDown?.(direction, e);
		};
		this.#up = (e) => {
			const direction = arrowOf(e.key);
			if (direction && config.spatial) keyUp?.(direction);
		};
		window.addEventListener('keydown', this.#down);
		window.addEventListener('keyup', this.#up);
	}

	override removeEventListeners() {
		if (this.#down) window.removeEventListener('keydown', this.#down);
		if (this.#up) window.removeEventListener('keyup', this.#up);
	}

	/**
	 * Where things are on screen (so carousels' transforms count), but without the focus lift:
	 * a focused button scaled up would otherwise overlap its neighbour and hide it from the search.
	 */
	override measureLayout = async (component: { node: HTMLElement }): Promise<FocusableComponentLayout> => {
		const node = component.node;
		const r = node.getBoundingClientRect();
		const s = Number.parseFloat(getComputedStyle(node).scale) || 1;
		// Rounded, so touching neighbours stay touching despite floating-point error from the scale.
		const px = (n: number) => Math.round(n * 100) / 100;
		const width = px(r.width / s);
		const height = px(r.height / s);
		const left = px(r.left + (r.width - r.width / s) / 2);
		const top = px(r.top + (r.height - r.height / s) / 2);
		return { node, x: left, y: top, width, height, left, top, right: left + width, bottom: top + height };
	};
}

/** Starts spatial navigation once, in the browser. `spatial: false` leaves arrow keys to the browser. */
export function startSpatial(options: { spatial?: boolean } = {}) {
	if (options.spatial !== undefined) config.spatial = options.spatial;
	if (started || typeof window === 'undefined') return;
	started = true;
	SpatialNavigation.init({
		layoutAdapter: TvAdapter,
		shouldFocusDOMNode: true,
		domNodeFocusOptions: { focusVisible: true, preventScroll: true } as FocusOptions,
		distanceCalculationMethod: 'corners'
	});
	// A tap, click or Tab moves focus too: keep the remote's idea of focus in step.
	document.addEventListener('focusin', (e) => {
		const key = keyOf(e.target as Element);
		if (key && key !== SpatialNavigation.getCurrentFocusKey()) SpatialNavigation.setFocus(key);
	});
	// On the TV, a picture that finishes loading can push what the remote is on out of view: bring it back.
	document.addEventListener(
		'load',
		() => {
			if (!document.documentElement.hasAttribute('data-tv')) return;
			const item = document.activeElement?.closest<HTMLElement>('[data-tv-item]');
			if (item) reveal(item);
		},
		true
	);
}

export function setSpatial(on: boolean) {
	config.spatial = on;
}

/** Marks a region whose items the remote moves between. */
export function tvArea(opts: AreaOptions = {}): Attachment<HTMLElement> {
	return (node) => register(node, true, opts);
}

/** Marks one thing the remote can focus: a button, link or card. */
export function tvItem(opts: ItemOptions = {}): Attachment<HTMLElement> {
	return (node) => register(node, false, opts);
}

function register(node: HTMLElement, area: boolean, opts: AreaOptions & ItemOptions) {
	node.setAttribute(area ? 'data-tv-area' : 'data-tv-item', '');
	const entry: Entry = { key: '', node, area, opts, parent: ROOT_FOCUS_KEY, focusable: false, registered: false };
	pending.add(entry);
	if (!flushQueued) {
		flushQueued = true;
		// Wait until every attachment in this render has run, so parents are known.
		queueMicrotask(flush);
	}
	return () => {
		pending.delete(entry);
		node.removeAttribute(area ? 'data-tv-area' : 'data-tv-item');
		if (!entry.registered) return;
		entries.delete(entry.key);
		SpatialNavigation.removeFocusable({ focusKey: entry.key });
	};
}

function flush() {
	flushQueued = false;
	startSpatial();
	const batch = Array.from(pending).filter((e) => e.node.isConnected);
	pending.clear();
	// Areas get their keys first (they don't depend on anything), then everything finds its area,
	// then items get keys that name their area.
	const claim = (e: Entry, key: string) => {
		if (entries.has(key)) key = `${key}#${++counter}`;
		e.key = key;
		e.node.dataset.tvKey = key;
		entries.set(key, e);
	};
	for (const e of batch) if (e.area) claim(e, e.opts.id ?? `area-${++counter}`);
	for (const e of batch) {
		const parentNode = e.node.parentElement?.closest<HTMLElement>('[data-tv-area]');
		e.parent = (parentNode && entryOf(parentNode)?.key) || ROOT_FOCUS_KEY;
	}
	for (const e of batch) if (!e.area) claim(e, e.opts.id ? `${e.parent}/${e.opts.id}` : `item-${++counter}`);
	for (const e of batch) {
		// Areas start closed; refresh() below opens the ones that have something to focus.
		e.focusable = !e.area && !e.opts.disabled && isAvailable(e.node);
		if (e.area && (e.opts as AreaOptions).fresh) memory.delete(e.key);
		e.preferred = e.area ? preferredChild(e) : undefined;
		SpatialNavigation.addFocusable({
			focusKey: e.key,
			parentFocusKey: e.parent,
			saveLastFocusedChild: true,
			trackChildren: false,
			autoRestoreFocus: true,
			forceFocus: false,
			lastFocusedChildKey: undefined,
			...payload(e)
		} as Parameters<typeof SpatialNavigation.addFocusable>[0]);
		e.registered = true;
	}
	refresh();
}

function payload(e: Entry) {
	const stop = stopDirections(e.opts.stop);
	return {
		node: e.node,
		focusable: e.focusable,
		preferredChildFocusKey: e.preferred,
		isFocusBoundary: Boolean(stop),
		focusBoundaryDirections: stop,
		onEnterPress: () => {},
		onEnterRelease: () => {},
		onArrowPress: (direction: string) => e.opts.onArrow?.(direction as Direction) !== false,
		onArrowRelease: () => {},
		onFocus: (_layout: FocusableComponentLayout) => {
			remember(e.key);
			if (!e.area) reveal(e.node);
		},
		onBlur: () => {},
		onUpdateFocus: () => {},
		onUpdateHasFocusedChild: () => {},
		accessibilityLabel: undefined,
		nextFocusResolver: undefined,
		measureChildrenLayout: true
	};
}

/** How much of the page stays in view around the focused item, and how near an end counts as "at the end". */
const REVEAL_MARGIN = 72;
const REVEAL_END = 160;

/**
 * Scrolls the page up or down (never sideways: carousels place their own slides) so the focused item
 * can be seen with some room around it. Near the top or the foot of the page it goes all the way,
 * so headings above the first row and anything under the last row come into view too.
 */
export function reveal(node: HTMLElement) {
	for (let box = node.parentElement; box; box = box.parentElement) {
		if (box.scrollHeight <= box.clientHeight + 1) continue;
		const overflow = getComputedStyle(box).overflowY;
		// The page itself scrolls whatever its overflow says; other boxes only when they are scroll boxes.
		if (box !== document.scrollingElement && (overflow === 'visible' || overflow === 'clip')) continue;
		const r = node.getBoundingClientRect();
		// The page's own box moves as it scrolls; what can be seen of it always starts at 0.
		const b = box === document.scrollingElement ? { top: 0 } : box.getBoundingClientRect();
		const top = r.top - b.top + box.scrollTop;
		const margin = Math.max(0, Math.min(REVEAL_MARGIN, (box.clientHeight - r.height) / 2));
		if (top < REVEAL_END) box.scrollTop = 0;
		else if (top + r.height > box.scrollHeight - REVEAL_END) box.scrollTop = box.scrollHeight;
		else if (r.top < b.top + margin) box.scrollTop -= b.top + margin - r.top;
		else if (r.bottom > b.top + box.clientHeight - margin) box.scrollTop += r.bottom - (b.top + box.clientHeight - margin);
	}
}

function entryOf(node: Element): Entry | undefined {
	const key = (node as HTMLElement).dataset?.tvKey;
	return key ? entries.get(key) : undefined;
}

/** The registered item at or around a DOM element (e.g. the event target of a click). */
function keyOf(target: Element | null): string | undefined {
	const el = target?.closest?.('[data-tv-item], media-controller[data-tv-area]');
	return el ? entryOf(el)?.key : undefined;
}

function remember(key: string) {
	chain = [key];
	let child = key;
	let parent = entries.get(key)?.parent;
	while (parent && parent !== ROOT_FOCUS_KEY) {
		memory.set(parent, child);
		chain.push(parent);
		child = parent;
		parent = entries.get(parent)?.parent;
	}
}

/** An area with nothing remembered prefers its current item (aria-current), e.g. the current tab. */
function preferredChild(area: Entry): string | undefined {
	const remembered = memory.get(area.key);
	if (remembered && entries.has(remembered)) return remembered;
	for (const e of entries.values()) {
		if (e.parent === area.key && (e.node.matches(PREFERRED) || e.node.querySelector(PREFERRED))) return e.key;
	}
	return undefined;
}

/**
 * Re-reads which items can take focus now (slides change, dialogs open, controls hide). An area with
 * nothing inside it to focus is closed too, so the remote passes over it instead of getting stuck there.
 */
export function refresh() {
	const items = new Map<Entry, boolean>();
	const live = new Set<string>();
	for (const e of entries.values()) {
		if (e.area || !e.registered) continue;
		const ok = !e.opts.disabled && isAvailable(e.node);
		items.set(e, ok);
		for (let p = e.parent; ok && p !== ROOT_FOCUS_KEY && !live.has(p); p = entries.get(p)?.parent ?? ROOT_FOCUS_KEY) live.add(p);
	}
	for (const e of entries.values()) {
		if (!e.registered) continue;
		// A media player can hold focus itself (when its controls have hidden).
		const focusable = e.area
			? (live.has(e.key) || e.node.localName === 'media-controller') && !e.opts.disabled && isAvailable(e.node)
			: items.get(e)!;
		const preferred = e.area ? preferredChild(e) : undefined;
		if (focusable === e.focusable && preferred === e.preferred) continue;
		e.focusable = focusable;
		e.preferred = preferred;
		SpatialNavigation.updateFocusable(e.key, payload(e));
	}
}

/**
 * Makes sure focus is on something visible. Returns true when it already was; otherwise puts focus
 * back (on the last item, its nearest visible area, an autofocus area, or the first item) and returns false.
 */
export function ensureFocus(): boolean {
	const current = entries.get(SpatialNavigation.getCurrentFocusKey());
	const active = document.activeElement;
	if (current?.focusable && active && (active === current.node || current.node.contains(active))) return true;
	focusDefault();
	return false;
}

/** Puts focus where it belongs when a screen opens or focus has been lost. */
export function focusDefault() {
	refresh();
	const back = chain.find((k) => entries.get(k)?.focusable);
	if (back) return void SpatialNavigation.setFocus(back);
	for (const e of entries.values()) {
		if (e.area && e.opts.autofocus && e.focusable) return void SpatialNavigation.setFocus(e.key);
	}
	for (const el of document.querySelectorAll('[data-tv-item]')) {
		const e = entryOf(el);
		if (e?.focusable) return void SpatialNavigation.setFocus(e.key);
	}
}

/** Moves focus into an area (to its remembered or preferred item), e.g. after opening a dialog. */
export function focusArea(id: string) {
	refresh();
	if (entries.get(id)?.focusable) SpatialNavigation.setFocus(id);
}

/** Moves focus to an area's current item (aria-current, e.g. the open tab), whatever it remembered. */
export function focusCurrent(id: string) {
	refresh();
	const area = entries.get(id);
	if (!area?.focusable) return;
	for (const e of entries.values()) {
		if (e.parent === id && e.focusable && e.node.matches(PREFERRED)) return void SpatialNavigation.setFocus(e.key);
	}
	SpatialNavigation.setFocus(id);
}

/** Whether an area can take focus now (it is on screen and has something to focus). */
export function areaAvailable(id: string): boolean {
	refresh();
	return Boolean(entries.get(id)?.focusable);
}

/** Whether the focused item is inside this area. */
export function focusWithin(id: string): boolean {
	for (let k: string | undefined = SpatialNavigation.getCurrentFocusKey(); k && k !== ROOT_FOCUS_KEY; k = entries.get(k)?.parent) {
		if (k === id) return true;
	}
	return false;
}

/** Moves focus to one item by its area and id. */
export function focusItem(area: string, id: string) {
	refresh();
	const key = `${area}/${id}`;
	if (entries.get(key)?.focusable) SpatialNavigation.setFocus(key);
}

/** Puts focus back on an item or area if it can take it (e.g. after a dialog closes), else somewhere sensible. */
export function restoreFocus(key: string | undefined) {
	refresh();
	if (key && entries.get(key)?.focusable) SpatialNavigation.setFocus(key);
	else focusDefault();
}

/** Every item the remote could land on now, in page order (for tests: see testing/walk.ts). */
export function focusableItems(): string[] {
	refresh();
	const keys: string[] = [];
	for (const el of document.querySelectorAll('[data-tv-item]')) {
		const e = entryOf(el);
		if (e?.focusable) keys.push(e.key);
	}
	return keys;
}

/** The focus key of the item that has focus now. */
export function currentFocus(): string {
	return SpatialNavigation.getCurrentFocusKey();
}

/** Registration finishes in a microtask; await this before asking where focus is. */
export function settled(): Promise<void> {
	return new Promise((resolve) => queueMicrotask(() => queueMicrotask(resolve)));
}

/**
 * When media-chrome has hidden its controls, focus rests on the player itself. The first arrow
 * shows the controls again and puts focus back on the last control, instead of leaving the player.
 */
function wakeMedia(): boolean {
	const current = entries.get(SpatialNavigation.getCurrentFocusKey());
	if (!current || current.node.localName !== 'media-controller' || document.activeElement !== current.node) return false;
	if (mediaControlsHidden(current.node)) current.node.removeAttribute('userinactive');
	refresh();
	SpatialNavigation.setFocus(current.key);
	return true;
}

/** For media.ts: register a media-chrome controller as an area that can also hold focus itself. */
export function registerArea(node: HTMLElement, opts: AreaOptions) {
	return register(node, true, opts);
}

export { SpatialNavigation };
