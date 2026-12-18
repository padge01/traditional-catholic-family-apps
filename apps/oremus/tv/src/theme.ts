import type { Day } from '@oremus/content/schema';

export type Mode = 'dark' | 'light';

/** The six liturgical ribbon colours, each with the ink its name is woven in. */
export const LITURGICAL_SWATCH: Record<Day['color'], { bg: string; ink: string; bordered?: boolean }> = {
	albus: { bg: '#f7f2e4', ink: '#3a2a1c', bordered: true },
	ruber: { bg: '#a3271f', ink: '#fff3e6' },
	viridis: { bg: '#3f6e3a', ink: '#f2f7e8' },
	violaceus: { bg: '#5b3a7e', ink: '#f3e9ff' },
	roseus: { bg: '#d48aa0', ink: '#3a1a24' },
	niger: { bg: '#1f1a1a', ink: '#efe6d6', bordered: true }
};

/** The browser preview's frame around the TV stage: always dark, whatever pages are open on the TV. */
export { default as PREVIEW_FRAME } from './preview-frame.json';

/**
 * The paper of day and evening pages (global.css --background). On the web it also colours the phone's status bar and,
 * once on a home screen, the app's opening screen, so the page head and the site's manifest both read paper.json.
 */
export { default as PAPER } from './paper.json';

/** Where the day or evening choice is kept. The website kept it under `theme`; its choice carries over. */
export const THEME_KEY = 'oremus.theme';
export const WEBSITE_THEME_KEY = 'theme';

export const FONTS = {
	heading: 'Jacquard',
	sans: 'Alagard'
} as const;
