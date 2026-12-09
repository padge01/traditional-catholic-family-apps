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
		// An app for a phone's home screen: its manifest, and a worker that keeps the app, and the days and pictures
		// already opened, for prayer without the network. The recordings are never cached or touched by the worker: the
		// browser streams them itself, with the range requests a long recording needs.
		VitePWA({
			registerType: 'autoUpdate',
			injectRegister: false,
			// React Router writes the client to build/client, and its pages only after the bundles are closed, so the two
			// pages every address can open from are listed by hand, with this build's time as their version.
			outDir: 'build/client',
			// The manifest is served by the dev server too (phones on the same Wi-Fi can add it); the worker is registered
			// only by a production build (root.tsx).
			devOptions: { enabled: true, suppressWarnings: true },
			manifest: {
				name: 'Oremus',
				short_name: 'Oremus',
				description: 'Traditional Catholic family prayer for each day of the 1962 calendar.',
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
				// Not the pictures, the days' texts (both kept as they are opened, below) or the recordings.
				globIgnores: ['media/**', 'content/**', 'audio/**'],
				additionalManifestEntries: [
					{ url: 'index.html', revision: BUILT },
					{ url: '__spa-fallback.html', revision: BUILT }
				],
				navigateFallback: '/__spa-fallback.html',
				navigateFallbackDenylist: [/^\/(media|content|audio)\//, /\.(json|webmanifest)$/],
				runtimeCaching: [
					{
						// The calendar, the Masses, the stories and the chant list: fresh when online, kept for when not.
						urlPattern: ({ url }) => url.pathname.endsWith('.json'),
						handler: 'NetworkFirst',
						options: { cacheName: 'oremus-content', networkTimeoutSeconds: 4, expiration: { maxEntries: 400 } }
					},
					{
						// The day's pictures and the paintings (never the recordings).
						urlPattern: ({ url }) => url.pathname.startsWith('/media/') && /\.(jpe?g|png|webp|avif)$/i.test(url.pathname),
						handler: 'CacheFirst',
						options: { cacheName: 'oremus-pictures', expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 60 } }
					}
				]
			}
		})
	],
	resolve: {
		tsconfigPaths: true
	}
});
