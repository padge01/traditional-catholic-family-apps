import type { UserConfig } from 'vite';

export interface FamilyAppOptions {
	/** The app's name (web manifest, install name). */
	name: string;
	shortName?: string;
	description?: string;
	/** Page colour while the app opens. */
	background: string;
	/** Browser UI colour; defaults to background. */
	themeColor?: string;
	/** Static targets: pages to prerender (default ['*']) and what to do with broken links. */
	prerender?: { entries?: string[]; handleHttpError?: 'fail' | 'warn' | 'ignore' };
	/** Static targets: SPA fallback page for routes that are not prerendered, e.g. 'index.html'. */
	fallback?: string;
	/** Pages target: URL prefixes of pictures kept for offline use once viewed, e.g. ['/plates/']. */
	offlineImages?: string[];
	/** Anything else for Vite. */
	vite?: UserConfig;
	/** Anything else for SvelteKit. */
	kit?: Record<string, unknown>;
}

export function familyApp(app: FamilyAppOptions): UserConfig;
