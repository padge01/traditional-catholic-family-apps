import { router, useLocalSearchParams } from 'expo-router';
import { createContext, useContext, useState } from 'react';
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
	/** The open day's mysteries, month and Eastertide; undefined until that day has loaded. */
	rosary: { set: RosarySetId; month: number; easter: boolean } | undefined;
	/** The open day could not be loaded; `retryDay` tries again. */
	dayFailed: boolean;
	retryDay: () => void;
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

/**
 * Reader positions from the address (`?hour=vespers`, `?page=2`), read once when a section opens. Only the browser
 * preview has them; a section opened from the header has none.
 */
export function useOpeningParams(): URLSearchParams {
	const params = useLocalSearchParams();
	const [opening] = useState(() => {
		const search = new URLSearchParams();
		for (const [key, value] of Object.entries(params)) if (typeof value === 'string') search.set(key, value);
		return search;
	});
	return opening;
}
