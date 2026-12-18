import { router } from 'expo-router';
import { createContext, useContext } from 'react';
import { Platform } from 'react-native';
import type { Day } from '@oremus/content/schema';
import type { TVRoute } from '../components/TVHeader';
import type { RosarySetId } from '@oremus/content/rosary';
import type { Mode } from '../theme';

/** What every TV screen shares: the open day, Day or Evening pages, and the day's colour, season and mysteries. */
export interface TVState {
	date: string;
	today: string;
	canGoToToday: boolean;
	setSelectedDate: (iso: string | null) => void;
	mode: Mode;
	toggleMode: () => void;
	dayColor: Day['color'];
	daySeason: string;
	rosary: { set: RosarySetId; month: number; easter: boolean };
}

export const TVStateContext = createContext<TVState | null>(null);

export function useTV(): TVState {
	const state = useContext(TVStateContext);
	if (!state) throw new Error('useTV needs the TV layout');
	return state;
}

const HREF = {
	Today: '/',
	Rosary: '/rosary',
	Mass: '/mass',
	Office: '/office',
	Prayers: '/prayers',
	Calendar: '/calendar',
	JesseTree: '/jesse-tree'
} as const satisfies Record<TVRoute, string>;

/** The TV route an address opens, for the screens that watch the clock. */
export function routeOfPath(pathname: string): TVRoute {
	const found = (Object.keys(HREF) as TVRoute[]).find((route) => HREF[route] === pathname);
	return found ?? 'Today';
}

/**
 * The sections stand side by side, not on top of one another: the stack is only ever Today, or Today with one section
 * above it, so Back from any section returns to Today. A switch between two sections replaces the one open.
 */
export function goToSection(from: TVRoute, to: TVRoute) {
	if (to === from) return;
	if (to === 'Today') router.dismissTo(HREF.Today);
	else if (from === 'Today') router.push(HREF[to]);
	else router.replace(HREF[to]);
}

export const backToToday = () => router.dismissTo(HREF.Today);

/** The web preview's address options (`?date=`, and reader positions such as `?hour=vespers`). */
export const previewParams =
	Platform.OS === 'web' && typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : undefined;

const firstPath = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.pathname : '/';
let previewTaken = false;

/** Reader positions from the address apply once, to the section the preview opened on, never on later visits. */
export function takePreview(route: TVRoute): URLSearchParams | undefined {
	if (previewTaken || !firstPath.endsWith(HREF[route])) return undefined;
	previewTaken = true;
	return previewParams;
}
