/**
 * One build setup for every family app. An app's vite.config.ts is just:
 *
 *   import { familyApp } from '@family/web-shell/vite';
 *   export default familyApp({ name: 'Oremus', ... });
 *
 * The same source builds every target; the npm scripts choose with environment variables:
 *
 *   (none)        the server version for Jess (adapter-node): saves the family's place on the server
 *   OFFLINE=1     the static version (adapter-static, in build-offline/), with no server at all:
 *                 bundled into the Android TV APK and the desktop app; places live in localStorage
 *   PAGES=1       the static version as an offline web app for GitHub Pages: adds the service
 *                 worker, which keeps the site working offline and updates it quietly
 *   BASE_PATH=/x  serve under a sub-path (a GitHub Pages project site is /<repo>)
 *
 * App code can ask `import.meta.env.VITE_OFFLINE === '1'` (no server) and
 * `import.meta.env.VITE_PWA === '1'` (service worker on); both are set here from the above.
 * App URLs go through url() from '@family/web-shell/paths', which adds BASE_PATH.
 *
 * Tailwind CSS v4 (@tailwindcss/vite) is on for every target; @family/ui's components use it.
 */
import adapterNode from '@sveltejs/adapter-node';
import adapterStatic from '@sveltejs/adapter-static';
import tailwindcss from '@tailwindcss/vite';
import { withPwa } from '@vite-pwa/sveltekit';

/**
 * @typedef {object} FamilyAppOptions
 * @property {string} name                The app's name (manifest, install name).
 * @property {string} [shortName]
 * @property {string} [description]
 * @property {string} background          Page colour while the app opens (manifest background_color).
 * @property {string} [themeColor]        Browser UI colour (defaults to background).
 * @property {{ entries?: string[], handleHttpError?: 'fail' | 'warn' | 'ignore' }} [prerender]
 *                                        Static target: pages to prerender. Default ['*'].
 * @property {string} [fallback]          Static target: SPA fallback page for routes not prerendered
 *                                        (e.g. 'index.html' for an app that renders on the client).
 * @property {string[]} [offlineImages]   Pages target: URL prefixes of pictures to keep for offline use
 *                                        once viewed (e.g. ['/plates/']).
 * @property {import('vite').UserConfig} [vite]  Anything else for Vite.
 * @property {object} [kit]               Anything else for SvelteKit.
 */

/** @param {FamilyAppOptions} app @returns {import('vite').UserConfig} */
export function familyApp(app) {
	const pages = process.env.PAGES === '1';
	const offline = pages || process.env.OFFLINE === '1';
	const base = (process.env.BASE_PATH ?? '').replace(/\/$/, '');
	// Read by app code as import.meta.env.*; Vite loads the environment after this config.
	process.env.VITE_OFFLINE = offline ? '1' : '';
	process.env.VITE_PWA = pages ? '1' : '';
	process.env.VITE_BASE_PATH = base;

	const kit = {
		compilerOptions: {
			runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
		},
		paths: { base },
		adapter: offline
			? adapterStatic({ pages: 'build-offline', assets: 'build-offline', fallback: app.fallback, strict: false })
			: adapterNode(),
		...(offline
			? {
					prerender: {
						entries: app.prerender?.entries ?? ['*'],
						handleHttpError: app.prerender?.handleHttpError ?? 'fail',
						handleUnseenRoutes: 'ignore'
					}
				}
			: {}),
		...app.kit
	};

	const scope = `${base}/`;
	/** @type {import('@vite-pwa/sveltekit').SvelteKitPWAOptions<'generateSW', 'classic'>} */
	const pwa = {
		// Every target gets the same web manifest. The service worker is registered only on the Pages
		// build (Pwa.svelte); other builds also contain sw.js, unused, because `disable` does not yet
		// stop @vite-pwa/sveltekit 2.0 from building it.
		registerType: 'prompt',
		injectRegister: false,
		base: scope,
		scope,
		manifest: {
			name: app.name,
			short_name: app.shortName ?? app.name,
			description: app.description,
			start_url: scope,
			scope,
			display: 'standalone',
			background_color: app.background,
			theme_color: app.themeColor ?? app.background,
			icons: [
				{ src: `${base}/icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
				{ src: `${base}/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
				{ src: `${base}/icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' }
			]
		},
		kit: { adapterFallback: app.fallback, spa: app.fallback ? true : undefined },
		generateSW: {
			// The app itself (code, styles, fonts, pages and icons), never the media: pictures are
			// kept as they are viewed, up to a limit, and audio is streamed.
			globPatterns: [
				'client/**/*.{js,css,woff2,woff,ttf,svg,webmanifest}',
				'client/*.png',
				'prerendered/**/*.{html,json}'
			],
			globStrict: false, // the server build has no prerendered pages
			maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
			runtimeCaching: (app.offlineImages ?? []).map((prefix) => ({
				urlPattern: ({ url }) => url.pathname.startsWith(`${base}${prefix}`),
				handler: 'CacheFirst',
				options: { cacheName: `pictures${prefix.replaceAll('/', '-')}`, expiration: { maxEntries: 400 } }
			}))
		}
	};

	return {
		...app.vite,
		// Tailwind v4 for every target (dev, build, build:offline, build:pages): it only touches
		// stylesheets that import it (see @family/ui), so an app without Tailwind is unchanged.
		plugins: [tailwindcss(), withPwa(kit, pwa), ...(app.vite?.plugins ?? [])],
		server: { host: true, ...app.vite?.server }
	};
}
