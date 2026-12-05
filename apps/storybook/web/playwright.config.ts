// Browser tests: the app as people see it, in Chrome, against its own dev server (so it never meets one already running).
import { defineConfig } from '@playwright/test';

const PORT = 5392;

export default defineConfig({
	testDir: 'e2e',
	fullyParallel: true,
	reporter: 'list',
	use: {
		baseURL: `http://localhost:${PORT}`,
		channel: 'chrome',
		// Scrollbars that take room, as on Windows or a Mac set to always show them, so a page that moves sideways is caught.
		launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--autoplay-policy=no-user-gesture-required'] }
	},
	webServer: { command: `pnpm exec react-router dev --port ${PORT} --strictPort`, url: `http://localhost:${PORT}`, reuseExistingServer: false }
});
