/**
 * Thin hardware/keyboard bridge for `react-tv-space-navigation` (BAM LRUD).
 * Zero spatial focus math lives here — LRUD owns the entire focus tree, focus memory, and modal focus locks.
 */
import { Directions, SpatialNavigation } from 'react-tv-space-navigation';
import { BackHandler, Platform, TVEventHandler } from 'react-native';

export type RemoteAction = 'up' | 'down' | 'left' | 'right' | 'select' | 'back';

type LrudCallback = (direction: Directions | null) => void;

const lrudListeners = new Set<LrudCallback>();
const backListeners = new Set<() => boolean>();

const WEB_KEY_TO_DIRECTION: Record<string, Directions> = {
	ArrowLeft: Directions.LEFT,
	ArrowRight: Directions.RIGHT,
	ArrowUp: Directions.UP,
	ArrowDown: Directions.DOWN,
	Enter: Directions.ENTER,
	' ': Directions.ENTER
};

const TV_EVENT_TO_DIRECTION: Record<string, Directions> = {
	left: Directions.LEFT,
	right: Directions.RIGHT,
	up: Directions.UP,
	down: Directions.DOWN,
	select: Directions.ENTER,
	playPause: Directions.ENTER
};

let configured = false;

/** Call once at module startup before rendering `SpatialNavigationRoot`. */
export function configureTVRemote() {
	if (configured) return;
	configured = true;

	SpatialNavigation.configureRemoteControl({
		remoteControlSubscriber: (callback) => {
			const lrudCb = callback as LrudCallback;
			lrudListeners.add(lrudCb);

			if (Platform.OS === 'web' && typeof window !== 'undefined') {
				const onKeyDown = (e: KeyboardEvent) => {
					if (e.altKey || e.ctrlKey || e.metaKey) return;
					if (e.key === 'Escape' || e.key === 'Backspace') {
						e.preventDefault();
						e.stopPropagation();
						dispatchBack();
						return;
					}
					const dir = WEB_KEY_TO_DIRECTION[e.key];
					if (dir) {
						e.preventDefault();
						e.stopPropagation();
						// Keep browser focus clear so Enter/Space only fires LRUD's onSelect, never a stale DOM button click.
						if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
						lrudCb(dir);
					}
				};
				window.addEventListener('keydown', onKeyDown, true);
				return () => {
					lrudListeners.delete(lrudCb);
					window.removeEventListener('keydown', onKeyDown, true);
				};
			}

			// Native Android TV / Apple TV remote hardware events.
			const sub = TVEventHandler.addListener((evt) => {
				if (!evt?.eventType) return;
				// Android TV dispatches both ACTION_DOWN (0) and ACTION_UP (1); act only on key-down so every D-pad
				// press moves one slot instead of two while still supporting held-key repeat.
				if (Platform.OS === 'android' && evt.eventKeyAction !== 0) return;
				if (evt.eventType === 'menu') {
					dispatchBack();
					return;
				}
				const dir = TV_EVENT_TO_DIRECTION[evt.eventType];
				if (dir) lrudCb(dir);
			});

			return () => {
				lrudListeners.delete(lrudCb);
				sub?.remove();
			};
		},
		remoteControlUnsubscriber: (cleanup) => {
			if (typeof cleanup === 'function') cleanup();
		}
	});
}

/** Dispatches a Back/Menu event to the most recently registered handler (dialog first, then navigator). */
export function dispatchBack(): boolean {
	const list = [...backListeners];
	for (let i = list.length - 1; i >= 0; i--) {
		if (list[i]()) return true;
	}
	return false;
}

/** Registers a Back handler (native hardware Back + Apple TV Menu + Web Escape). */
export function subscribeBack(handler: () => boolean): () => void {
	backListeners.add(handler);
	const sub = Platform.OS !== 'web' ? BackHandler.addEventListener('hardwareBackPress', handler) : null;
	return () => {
		backListeners.delete(handler);
		sub?.remove();
	};
}

/** Used by the web 16:9 preview bar buttons so clicking ◀ ▲ ▼ ▶ OK Back feeds the exact same LRUD engine. */
export function emitRemoteAction(action: RemoteAction) {
	if (action === 'back') {
		dispatchBack();
		return;
	}
	const map: Record<Exclude<RemoteAction, 'back'>, Directions> = {
		left: Directions.LEFT,
		right: Directions.RIGHT,
		up: Directions.UP,
		down: Directions.DOWN,
		select: Directions.ENTER
	};
	const dir = map[action];
	for (const cb of lrudListeners) cb(dir);
}
