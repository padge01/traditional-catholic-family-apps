import type { Day } from '@oremus/content/schema';

export type Mode = 'dark' | 'light';

export interface Palette {
	bg: string;
	card: string;
	secondary: string;
	ink: string;
	muted: string;
	rubric: string;
	primary: string;
	primaryInk: string;
	gold: string;
	border: string;
	focusRing: string;
	focusBg: string;
	overlay: string;
}

/** Oremus colour tokens shared with the web app (Evening default for living-room TVs, plus Day pages). */
export const PALETTES: Record<Mode, Palette> = {
	dark: {
		bg: '#1c1220',
		card: '#22172a',
		secondary: '#2b1f33',
		ink: '#eadfc8',
		muted: '#b9a88c',
		rubric: '#e0675a',
		primary: '#e0675a',
		primaryInk: '#1c1220',
		gold: '#d9ab4f',
		border: '#4a3a4d',
		focusRing: '#f4e1a1',
		focusBg: '#372842',
		overlay: '#140c18'
	},
	light: {
		bg: '#efe4c8',
		card: '#f4ecd6',
		secondary: '#e6d8b6',
		ink: '#3a2a1c',
		muted: '#63503b',
		rubric: '#a3271f',
		primary: '#a3271f',
		primaryInk: '#fff3e6',
		gold: '#b8862b',
		border: '#cbb88f',
		focusRing: '#3a2a1c',
		focusBg: '#dfd0ab',
		overlay: '#140c18'
	}
};

export const LITURGICAL_SWATCH: Record<Day['color'], { bg: string; ink: string; bordered?: boolean }> = {
	albus: { bg: '#f7f2e4', ink: '#3a2a1c', bordered: true },
	ruber: { bg: '#a3271f', ink: '#fff3e6' },
	viridis: { bg: '#3f6e3a', ink: '#f2f7e8' },
	violaceus: { bg: '#5b3a7e', ink: '#f3e9ff' },
	roseus: { bg: '#d48aa0', ink: '#3a1a24' },
	niger: { bg: '#1f1a1a', ink: '#efe6d6', bordered: true }
};

export const FONTS = {
	heading: 'Jacquard',
	sans: 'Alagard'
} as const;
