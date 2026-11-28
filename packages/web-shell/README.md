# @family/web-shell

One build setup for every family app, so the same source makes every version:

| Command | Target | Adapter | Saved places |
|---|---|---|---|
| `npm run build` | server version on Jess | adapter-node → `build/` | on the server (and localStorage) |
| `npm run build:offline` | static version for the APK and the desktop app | adapter-static → `build-offline/` | localStorage |
| `npm run build:pages` | static version as an offline web app for GitHub Pages | adapter-static + service worker → `build-offline/` | localStorage |

`BASE_PATH=/<repo>` serves it under a sub-path (a Pages project site without a custom domain).

App code asks `import.meta.env.VITE_OFFLINE === '1'` (no server: skip `/api`, prerender) and
`import.meta.env.VITE_PWA === '1'`; both are set by the helper, so scripts only set `OFFLINE=1` or `PAGES=1`.

## Use

```ts
// apps/oremus/vite.config.ts
import { familyApp } from '@family/web-shell/vite';

export default familyApp({
	name: 'Oremus',
	description: 'Traditional Catholic family prayer, Saint of the Day, and 1962 Ordo',
	background: '#1a1612',
	fallback: 'index.html', // static target: render other routes on the client
	prerender: { entries: [] }
});
```

```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
	import Pwa from '@family/web-shell/Pwa.svelte';
</script>

<Pwa />
```

`static/` keeps `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` and `apple-touch-icon.png`;
the web manifest is generated from the options. In `app.html`, use `%sveltekit.assets%/icon-192.png`
rather than `/icon-192.png` so a sub-path works.

## The offline web app

[`@vite-pwa/sveltekit`](https://github.com/vite-pwa/sveltekit) 2 (Workbox) builds the service worker
on the Pages build only:

- It precaches the app itself (code, styles, fonts, prerendered pages, icons), never the media.
  Pictures listed in `offlineImages` are kept as they are viewed (up to 400); audio is streamed.
- Updates are quiet: a new version is fetched in the background and applied when the next screen
  opens, never in the middle of a page.
- It never asks to be installed: `beforeinstallprompt` is turned down, so Chrome shows no install
  prompt or mini-infobar. Installing from the browser's own menu still works.

Other builds contain an unused `sw.js` (the plugin's `disable` option does not yet stop its SvelteKit
integration from building one); nothing registers it.
