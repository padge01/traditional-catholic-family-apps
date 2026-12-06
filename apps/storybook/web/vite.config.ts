import { reactRouter } from '@react-router/dev/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { PAPER } from './app/lib/theme.ts';

const BUILT = String(Date.now());

export default defineConfig({
	plugins: [
		tailwindcss(),
		reactRouter(),
		// An app for the home screen: its manifest, and a worker that keeps the app and the library's lists for opening
		// without the network. The recordings are never cached or touched by the worker: the browser streams them itself,
		// with the range requests a long recording needs.
		VitePWA({
			registerType: 'autoUpdate',
			injectRegister: false,
			// React Router writes the client to build/client, and its index.html only after the bundles are closed, so
			// the page is listed by hand, with this build's time as its version.
			outDir: 'build/client',
			// The manifest is served by the dev server too (phones on the same Wi-Fi can add it); the worker is
			// registered only by a production build (root.tsx).
			devOptions: { enabled: true, suppressWarnings: true },
			manifest: {
				name: 'Storybook',
				short_name: 'Storybook',
				description: 'Picture books read aloud with each word lit as it is read, with audiobooks and calm music.',
				start_url: '/',
				scope: '/',
				display: 'standalone',
				orientation: 'any',
				theme_color: PAPER.day,
				background_color: PAPER.day,
				icons: [
					{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
					{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
					{ src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
				]
			},
			// The icons are in public/, so the files below already list them.
			includeManifestIcons: false,
			workbox: {
				globPatterns: ['**/*.{js,css,html,ttf,woff2,png,svg,ico}'],
				// Not the media, not the library's lists (cached as used, below), and only the book face's Latin letters.
				globIgnores: ['media/**', 'content/**', 'assets/alegreya-{cyrillic,greek,vietnamese}*'],
				additionalManifestEntries: [{ url: 'index.html', revision: BUILT }],
				navigateFallback: '/index.html',
				navigateFallbackDenylist: [/^\/media\//, /^\/content\//],
				runtimeCaching: [
					{
						// The library's lists: fresh when online, kept for when not.
						urlPattern: ({ url }) => url.pathname.startsWith('/content/') && url.pathname.endsWith('.json'),
						handler: 'NetworkFirst',
						options: { cacheName: 'storybook-content', networkTimeoutSeconds: 4, expiration: { maxEntries: 200 } }
					},
					{
						// Covers and pages' pictures (never the recordings).
						urlPattern: ({ url }) => url.pathname.startsWith('/media/') && /\.(jpe?g|png|webp|avif)$/i.test(url.pathname),
						handler: 'CacheFirst',
						options: { cacheName: 'storybook-pictures', expiration: { maxEntries: 600, maxAgeSeconds: 60 * 60 * 24 * 60 } }
					}
				]
			}
		})
	],
	resolve: {
		tsconfigPaths: true
	},
	// Every package a page uses, found at the dev server's start, so the first visit to a page never reloads it.
	optimizeDeps: {
		include: [
			'@base-ui/react/button',
			'@base-ui/react/dialog',
			'@base-ui/react/drawer',
			'@base-ui/react/merge-props',
			'@base-ui/react/progress',
			'@base-ui/react/scroll-area',
			'@base-ui/react/slider',
			'@base-ui/react/tabs',
			'@base-ui/react/toggle',
			'@base-ui/react/toggle-group',
			'@base-ui/react/use-render',
			'class-variance-authority',
			'cn',
			'lucide-react',
			'valibot'
		]
	}
});
