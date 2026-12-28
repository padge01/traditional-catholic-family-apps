import type { ReactNode } from 'react';
import { SpatialNavigationNode } from 'react-tv-space-navigation';

/**
 * Holds a place in a D-pad row for a control that comes and goes. The remote walks a row in the order its controls
 * were added, so without this a control that appears late goes to the end of the row, wherever it is drawn.
 * An empty slot is stepped over, and it draws nothing of its own.
 */
export function FocusSlot({ children }: { children: ReactNode }) {
	return <SpatialNavigationNode orientation="horizontal"><>{children}</></SpatialNavigationNode>;
}
