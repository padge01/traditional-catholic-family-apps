/**
 * Pure decisions, kept free of the DOM and SvelteKit so they can be unit-tested.
 */

export type Direction = 'up' | 'down' | 'left' | 'right';

/** What one press of Back does, in the one order every family app follows. */
export type BackStep = 'close-overlay' | 'pause' | 'menu' | 'back' | 'home' | 'exit';

export interface BackState {
	/** An overlay (dialog, sheet, drawer, sub-view) is open. */
	overlayOpen: boolean;
	/** Something is being read aloud or played. */
	playing: boolean;
	/** The current screen is the app's home screen. */
	atHome: boolean;
	/** There is an earlier screen of this app in history to go back to. */
	canGoBack: boolean;
	/**
	 * For an app whose screens are tabs of a menu bar (TV mode): 'away' when the remote is in the page,
	 * 'in' when it is on the menu bar. Left out, or 'none', when there is no menu bar to go to.
	 */
	menu?: 'none' | 'away' | 'in';
}

/**
 * 1. close the open overlay; 2. else pause any reading or playing; 3. else go back a screen
 * (or, when this screen was opened directly, to home); 4. only from the home screen, exit.
 *
 * With a menu bar, step 3 is: from the page, up to the menu bar; from the menu bar, to the home tab.
 * So Back never leaves the app from inside a page, and the way out is always Back, Back, Back.
 */
export function decideBack(s: BackState): BackStep {
	if (s.overlayOpen) return 'close-overlay';
	if (s.playing) return 'pause';
	if (s.menu === 'away') return 'menu';
	if (!s.atHome) return s.menu === 'in' ? 'home' : s.canGoBack ? 'back' : 'home';
	return 'exit';
}

const ARROWS: Record<string, Direction> = {
	ArrowUp: 'up',
	ArrowDown: 'down',
	ArrowLeft: 'left',
	ArrowRight: 'right'
};

/** The remote's D-pad as a direction, or null. */
export function arrowOf(key: string): Direction | null {
	return ARROWS[key] ?? null;
}

/** Keys that TV remotes, browsers and keyboards send for Back. */
export function isBackKey(key: string): boolean {
	return key === 'Escape' || key === 'Backspace' || key === 'GoBack' || key === 'BrowserBack';
}

/** Typing in a field keeps its own arrows, Backspace and Enter. */
export function isEditable(target: EventTarget | null): boolean {
	if (!target || !(target as Element).closest) return false;
	const el = target as HTMLElement;
	if (el.isContentEditable) return true;
	const field = el.closest('input, textarea, select');
	if (!field) return false;
	if (field instanceof HTMLInputElement) {
		return !['button', 'checkbox', 'radio', 'range', 'reset', 'submit', 'color', 'file', 'image'].includes(field.type);
	}
	return true;
}

/** `stop` as given to tvArea, as the directions in which focus may not leave the area. */
export function stopDirections(stop: Direction[] | 'row' | 'column' | 'all' | undefined): Direction[] | undefined {
	if (!stop) return undefined;
	if (stop === 'row') return ['left', 'right'];
	if (stop === 'column') return ['up', 'down'];
	if (stop === 'all') return ['up', 'down', 'left', 'right'];
	return stop;
}

/**
 * media-chrome hides its controls while the viewer is inactive and the media is playing. Hidden
 * controls must never keep focus, so OK can never press an invisible button.
 */
export function mediaControlsHidden(controller: Element): boolean {
	return (
		controller.hasAttribute('userinactive') &&
		!controller.hasAttribute('mediapaused') &&
		!controller.hasAttribute('audio') &&
		!controller.hasAttribute('noautohide')
	);
}

/**
 * Whether an element can take remote focus right now: in the page, not inert, not behind an open
 * modal dialog, rendered and visible (not display:none, visibility:hidden or opacity 0), and not an
 * auto-hidden media control.
 */
export function isAvailable(el: Element, doc: Document = el.ownerDocument): boolean {
	if (!el.isConnected) return false;
	if (el.closest('[inert], [hidden], [aria-hidden="true"]')) return false;
	const modal = openModal(doc);
	if (modal && !modal.contains(el)) return false;
	const controller = el.closest('media-controller');
	if (controller && controller !== el && mediaControlsHidden(controller) && !el.closest('[noautohide]')) return false;
	const check = (el as HTMLElement).checkVisibility;
	if (typeof check === 'function') {
		return check.call(el, {
			opacityProperty: true,
			visibilityProperty: true,
			checkOpacity: true,
			checkVisibilityCSS: true
		} as CheckVisibilityOptions);
	}
	if (el.getClientRects().length === 0) return false;
	const view = doc.defaultView;
	if (view) {
		const cs = view.getComputedStyle(el);
		if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return false;
		const op = Number.parseFloat(cs.opacity);
		if (!Number.isNaN(op) && op <= 0) return false;
	}
	return true;
}

/** The modal `<dialog>` on top, if one is open. */
export function openModal(doc: Document): HTMLDialogElement | null {
	const open = Array.from(doc.querySelectorAll<HTMLDialogElement>('dialog[open]'));
	for (let i = open.length - 1; i >= 0; i--) {
		if (isModal(open[i])) return open[i];
	}
	return null;
}

function isModal(d: HTMLDialogElement): boolean {
	// data-tv-modal lets tests without :modal support (jsdom) mark a dialog as modal.
	if (d.dataset.tvModal === 'true') return true;
	try {
		return d.matches(':modal');
	} catch {
		return false;
	}
}
