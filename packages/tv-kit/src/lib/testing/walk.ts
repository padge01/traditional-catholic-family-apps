/**
 * The remote walk: a Playwright helper that uses a screen the way the TV remote does and reports
 * everything a person with only arrows, OK and Back could not do or could not see.
 *
 *   import { walk } from '@family/tv-kit/testing';
 *   const report = await walk(page, { menu: 'topbar' });
 *   expect(report.problems).toEqual([]);
 *
 * It stands on every item in turn (through window.familyTv, which TvKit provides), presses each of
 * the four arrows and notes where focus lands. From that it checks:
 *   - every item can be reached with the arrows from where the screen opens;
 *   - from every item the menu bar can be reached (when the app has one);
 *   - focus is never lost, and the focused item is whole on screen and not covered by anything;
 *   - every part of a page that scrolls comes into view at some item, so nothing is out of reach.
 */
import type { Page } from '@playwright/test';

const ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] as const;
type Arrow = (typeof ARROWS)[number];

export interface WalkOptions {
	/** The id of the menu bar's tvArea. Every item must be able to reach it. */
	menu?: string;
	/**
	 * Items whose arrows do something other than move focus (change the day, turn a page). Their
	 * arrows are still pressed and focus must survive, but they may change the screen.
	 */
	acts?: (key: string) => boolean;
	/** Milliseconds to let the screen settle after a key. */
	settle?: number;
}

export interface WalkReport {
	/** Where focus was when the screen opened. */
	start: string | null;
	/** Every item the remote could land on. */
	items: string[];
	/** Where each arrow leads from each item. */
	moves: Record<string, Record<Arrow, string | null>>;
	/** How far each scrolling box had scrolled at each item: [top, bottom, full height]. */
	scrolls: Record<string, Record<string, [number, number, number]>>;
	problems: string[];
}

interface Seen {
	focus: string | null;
	/** Why the focused item cannot be seen whole, or ''. */
	hidden: string;
	/** What is wrong with the ring around the focused item (cut off, or laid over a neighbour), or ''. */
	ring: string;
	scrollers: { id: string; top: number; view: number; height: number }[];
}

/** Where focus is, whether it can be seen, and how far each scrolling box has scrolled. */
function see(page: Page): Promise<Seen> {
	return page.evaluate(() => {
		const active = document.activeElement as HTMLElement | null;
		const item = active?.closest<HTMLElement>('[data-tv-key]') ?? null;
		let hidden = '';
		if (item) {
			const r = item.getBoundingClientRect();
			const w = window.innerWidth;
			const h = window.innerHeight;
			if (r.width < 1 || r.height < 1) hidden = 'has no size';
			else if (r.left < -1 || r.right > w + 1) hidden = `is off the side of the screen (${Math.round(r.left)} to ${Math.round(r.right)} of ${w})`;
			else if (r.top < -1 || (r.bottom > h + 1 && r.height <= h))
				hidden = `is off the screen (${Math.round(r.top)} to ${Math.round(r.bottom)} of ${h})`;
			else {
				const x = Math.min(w - 2, Math.max(1, r.left + r.width / 2));
				const points = [r.top + Math.min(4, r.height / 2), r.top + r.height / 2, Math.min(h - 2, r.bottom - Math.min(4, r.height / 2))];
				for (const y of points) {
					const top = document.elementFromPoint(x, y);
					if (top && !item.contains(top) && !top.contains(item)) {
						hidden = `is covered by <${top.localName}${top.className && typeof top.className === 'string' ? ` class="${top.className.slice(0, 40)}"` : ''}>`;
						break;
					}
				}
			}
		}
		// The ring: the item's box once it has finished lifting, plus the outline around it. Whatever
		// clips its children (a scrolling list, a rounded card) cuts the ring too.
		let ring = '';
		if (item && !hidden) {
			for (const a of item.getAnimations()) a.finish();
			const cs = getComputedStyle(item);
			const out = cs.outlineStyle === 'none' ? 0 : Math.max(0, parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset));
			const r = item.getBoundingClientRect();
			const box = { left: r.left - out, right: r.right + out, top: r.top - out, bottom: r.bottom + out };
			const beyond = (left: number, top: number, right: number, bottom: number, x: boolean, y: boolean) =>
				Math.max(x ? left - box.left : 0, x ? box.right - right : 0, y ? top - box.top : 0, y ? box.bottom - bottom : 0);
			const offScreen = beyond(0, 0, window.innerWidth, window.innerHeight, true, true);
			if (offScreen > 1) ring = `its ring is cut ${Math.round(offScreen)}px by the edge of the screen`;
			let fixed = cs.position === 'fixed';
			for (let a = item.parentElement; a && a !== document.body && !fixed && !ring; a = a.parentElement) {
				const s = getComputedStyle(a);
				const c = a.getBoundingClientRect();
				const left = c.left + a.clientLeft;
				const top = c.top + a.clientTop;
				const cut = beyond(left, top, left + a.clientWidth, top + a.clientHeight, s.overflowX !== 'visible', s.overflowY !== 'visible');
				if (cut > 1) ring = `its ring is cut ${Math.round(cut)}px by <${a.localName}${typeof a.className === 'string' && a.className ? ` class="${a.className.slice(0, 40)}"` : ''}>`;
				fixed = s.position === 'fixed';
			}
			for (const other of ring ? [] : document.querySelectorAll<HTMLElement>('[data-tv-item]')) {
				if (other === item || other.contains(item) || item.contains(other) || !other.checkVisibility()) continue;
				const o = other.getBoundingClientRect();
				const over = Math.min(Math.min(box.right, o.right) - Math.max(box.left, o.left), Math.min(box.bottom, o.bottom) - Math.max(box.top, o.top));
				if (over <= 1.5) continue;
				// Only a neighbour that can be seen there counts: not a row scrolled beneath the menu bar,
				// nor the page behind an open drawer.
				const x = [Math.max(box.left, o.left) + 0.5, Math.min(box.right, o.right) - 0.5];
				const y = [Math.max(box.top, o.top) + 0.5, Math.min(box.bottom, o.bottom) - 0.5];
				const points = [[(x[0] + x[1]) / 2, (y[0] + y[1]) / 2], [x[0], y[0]], [x[1], y[0]], [x[0], y[1]], [x[1], y[1]]];
				if (points.some(([px, py]) => other.contains(document.elementFromPoint(px, py)))) {
					ring = `its ring lies ${Math.round(over)}px over ${other.dataset.tvKey ?? other.localName}`;
					break;
				}
			}
		}
		// A name for a scrolling box that stays the same when the page adds or removes things around it.
		const path = (el: Element) => {
			const parts: string[] = [];
			for (let e: Element | null = el; e && e !== document.body && parts.length < 3; e = e.parentElement) {
				const ui = e.getAttribute('data-ui') ?? e.getAttribute('data-tv-key');
				parts.unshift(e.id ? `#${e.id}` : ui ? `${e.localName}[${ui}]` : `${e.localName}${e.classList[0] ? `.${e.classList[0]}` : ''}`);
			}
			return parts.join(' > ') || 'page';
		};
		const scrollers = [];
		for (const el of [document.scrollingElement!, ...document.querySelectorAll('body *')]) {
			if (el.scrollHeight <= el.clientHeight + 1 || !el.clientHeight) continue;
			const overflow = getComputedStyle(el).overflowY;
			if (el !== document.scrollingElement && overflow !== 'auto' && overflow !== 'scroll') continue;
			if (el !== document.scrollingElement && !(el as HTMLElement).checkVisibility()) continue;
			scrollers.push({ id: path(el), top: el.scrollTop, view: el.clientHeight, height: el.scrollHeight });
		}
		return { focus: item?.dataset.tvKey ?? null, hidden, ring, scrollers };
	});
}

/**
 * Stands on every item of the screen as it is now (a dialog or drawer a test has opened) and says
 * what is wrong with each ring. Focus ends on the last item.
 */
export async function rings(page: Page, settle = 60): Promise<string[]> {
	const faults: string[] = [];
	for (const key of await page.evaluate(() => window.familyTv!.items())) {
		await page.evaluate((k) => window.familyTv!.focus(k), key);
		await page.waitForTimeout(settle);
		const here = await see(page);
		if (here.focus === key && here.ring) faults.push(`${key}: ${here.ring}`);
	}
	return faults;
}

/** Waits until the screen has put focus somewhere and its fonts have loaded. */
export async function ready(page: Page) {
	await page.waitForFunction(() => Boolean(window.familyTv && (document.activeElement as HTMLElement | null)?.closest('[data-tv-key]')));
	await page.evaluate(() => document.fonts.ready);
}

export async function walk(page: Page, options: WalkOptions = {}): Promise<WalkReport> {
	const settle = options.settle ?? 90;
	const problems: string[] = [];
	const url = page.url();
	await ready(page);
	const start = (await see(page)).focus;
	const items = await page.evaluate(() => window.familyTv!.items());
	const same = (a: string[]) => a.length === items.length && a.every((k, i) => k === items[i]);
	const moves: WalkReport['moves'] = {};
	const scrolls: WalkReport['scrolls'] = {};

	/** Puts the screen back as it opened, when a key has changed it. */
	const reopen = async () => {
		await page.goto(url);
		await ready(page);
	};

	for (const key of items) {
		moves[key] = { ArrowUp: null, ArrowDown: null, ArrowLeft: null, ArrowRight: null };
		let judged = false;
		for (const arrow of ARROWS) {
			if (page.url() !== url || !same(await page.evaluate(() => window.familyTv!.items()))) await reopen();
			await page.evaluate((k) => window.familyTv!.focus(k), key);
			await page.waitForTimeout(settle);
			const here = await see(page);
			if (here.focus !== key) {
				if (!judged) problems.push(`${key} does not take focus (focus is on ${here.focus ?? 'nothing'})`);
				judged = true;
				continue;
			}
			if (!judged) {
				judged = true;
				if (here.hidden) problems.push(`${key} ${here.hidden} when it has focus`);
				if (here.ring) problems.push(`${key}: ${here.ring}`);
				for (const s of here.scrollers) (scrolls[s.id] ??= {})[key] = [s.top, s.top + s.view, s.height];
			}
			await page.keyboard.press(arrow);
			await page.waitForTimeout(settle);
			const after = await see(page);
			moves[key][arrow] = after.focus;
			if (!after.focus) problems.push(`${arrow} from ${key} loses focus`);
			else if (after.hidden && after.focus !== key) problems.push(`${after.focus} ${after.hidden} after ${arrow} from ${key}`);
		}
	}
	if (page.url() !== url || !same(await page.evaluate(() => window.familyTv!.items()))) await reopen();

	// Reachability, over the map of moves.
	const reach = (from: string) => {
		const seen = new Set([from]);
		const queue = [from];
		for (let k = queue.shift(); k; k = queue.shift()) {
			for (const to of Object.values(moves[k] ?? {})) {
				if (to && !seen.has(to)) {
					seen.add(to);
					queue.push(to);
				}
			}
		}
		return seen;
	};
	if (!start) problems.push('nothing has focus when the screen opens');
	else {
		const got = reach(start);
		for (const key of items) if (!got.has(key) && !options.acts?.(key)) problems.push(`${key} cannot be reached with the arrows from ${start}`);
	}
	if (options.menu) {
		const inMenu = (k: string) => k.startsWith(`${options.menu}/`);
		if (!items.some(inMenu)) problems.push(`the menu bar (${options.menu}) has nothing to focus`);
		else for (const key of items) if (![...reach(key)].some(inMenu)) problems.push(`the menu bar cannot be reached from ${key}`);
	}

	// Scrolling: between them, the items must bring every part of a scrolling box into view. (A box
	// may change height as focus moves, so each sighting is judged against its own height.)
	for (const [id, at] of Object.entries(scrolls)) {
		const list = Object.values(at).sort((a, b) => a[0] - b[0]);
		let covered = 0;
		for (const [top, bottom] of list) {
			if (top > covered + 2) problems.push(`${id}: ${Math.round(top - covered)}px of the page (from ${Math.round(covered)}) never comes into view`);
			covered = Math.max(covered, bottom);
		}
		const short = Math.min(...list.map(([, bottom, height]) => height - bottom));
		if (short > 2) problems.push(`${id}: the last ${Math.round(short)}px of the page never comes into view`);
	}

	return { start, items, moves, scrolls, problems: [...new Set(problems)] };
}

/** Back from the page goes up to the menu bar (apps that give TvKit a menu). */
export async function backReachesMenu(page: Page, menu: string): Promise<string[]> {
	await ready(page);
	const items = await page.evaluate(() => window.familyTv!.items());
	const outside = items.find((k) => !k.startsWith(`${menu}/`));
	if (!outside) return [];
	await page.evaluate((k) => window.familyTv!.focus(k), outside);
	await page.waitForTimeout(90);
	const said = await page.evaluate(() => window.familyTv!.back());
	await page.waitForTimeout(90);
	const focus = (await see(page)).focus;
	const problems = [];
	if (said !== 'handled') problems.push(`Back from ${outside} would leave the app`);
	if (!focus?.startsWith(`${menu}/`)) problems.push(`Back from ${outside} lands on ${focus ?? 'nothing'}, not the menu bar`);
	return problems;
}

/** What is wrong with the screen as it stands: pictures that did not load, text that is cut short or too small. */
export function look(page: Page, options: { minText?: number; allowCut?: string } = {}): Promise<string[]> {
	return page.evaluate(async ({ minText, allowCut }) => {
		const out: string[] = [];
		const shown = (el: Element) => (el as HTMLElement).checkVisibility({ visibilityProperty: true, opacityProperty: true });
		const images = [...document.querySelectorAll('img')].filter(shown);
		await Promise.all(images.map((i) => (i.complete ? 0 : new Promise((r) => (i.onload = i.onerror = r)))));
		for (const img of images) if (!img.naturalWidth) out.push(`picture did not load: ${img.getAttribute('src')}`);
		let small = 0;
		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		for (let n = walker.nextNode(); n; n = walker.nextNode()) {
			const el = n.parentElement;
			if (!n.textContent?.trim() || !el || !shown(el) || el.closest('.sr-only, [aria-hidden="true"]')) continue;
			// Text for screen readers only (SvelteKit's route announcer) is a 1px box.
			if (el.getBoundingClientRect().width <= 1) continue;
			const cs = getComputedStyle(el);
			if (parseFloat(cs.fontSize) < minText) small++;
			if (allowCut && el.closest(allowCut)) continue;
			const clip = (v: string) => v === 'hidden' || v === 'clip';
			const words = n.textContent.trim().replace(/\s+/g, ' ').slice(0, 40);
			if (clip(cs.overflowX) && el.scrollWidth > el.clientWidth + 1) out.push(`text cut short at the side: "${words}"`);
			else if (clip(cs.overflowY) && el.scrollHeight > el.clientHeight + 1 && cs.display !== 'inline') out.push(`text cut short at the bottom: "${words}"`);
		}
		if (small) out.push(`${small} pieces of text under ${minText}px`);
		if (document.documentElement.scrollWidth > window.innerWidth + 1) out.push('the page is wider than the screen');
		return [...new Set(out)];
	}, { minText: options.minText ?? 13, allowCut: options.allowCut ?? '' });
}
