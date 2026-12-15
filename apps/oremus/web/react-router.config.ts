import type { Config } from '@react-router/dev/config';

// A static site: every page is built to plain files (GitHub Pages or any web server), and each day's content is read in the browser.
export default {
	ssr: false,
	prerender: ['/', '/rosary', '/prayers', '/about']
} satisfies Config;
