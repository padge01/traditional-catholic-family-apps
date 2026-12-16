import type { Config } from '@react-router/dev/config';
import { basePath } from './base-path.ts';

// A static site: every page is built to plain files (GitHub Pages or any web server), and each day's content is read in
// the browser. Every section is prerendered, so a direct visit opens without a server rewrite.
export default {
	ssr: false,
	basename: basePath(),
	prerender: ['/', '/rosary', '/mass', '/office', '/prayers', '/calendar', '/about', '/jesse-tree']
} satisfies Config;
