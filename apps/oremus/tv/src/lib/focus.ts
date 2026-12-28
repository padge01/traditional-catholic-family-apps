import type { RefObject } from 'react';
import type { SpatialNavigationNodeRef } from 'react-tv-space-navigation';

/**
 * Moves focus to a chosen button from a row's `onActive`. It waits for the move in progress to finish: moving again
 * inside it draws the focus ring on both the button first landed on and the chosen one.
 */
export function focusOnEntry(ref: RefObject<SpatialNavigationNodeRef | null>) {
	queueMicrotask(() => ref.current?.focus());
}
