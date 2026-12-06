import type { Config } from '@react-router/dev/config';
import { COMING } from './app/lib/sections';

// A static site: every page is built to plain files (GitHub Pages, Jess), and each day's content is read in the browser.
export default {
	ssr: false,
	prerender: ['/', '/rosary', '/prayers', ...COMING.map((s) => `/${s}`)]
} satisfies Config;
