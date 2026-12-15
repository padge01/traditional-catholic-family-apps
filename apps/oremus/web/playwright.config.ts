// Browser tests: the site as people see it, in Chrome, against its own dev server (so it never meets one already running).
import { defineConfig } from '@playwright/test';

const PORT = 5391;

export default defineConfig({
	testDir: 'e2e',
	fullyParallel: true,
	reporter: 'list',
	use: {
		baseURL: `http://localhost:${PORT}`,
		channel: process.env.CI ? 'chromium' : 'chrome',
		// Scrollbars that take room, as on Windows or a Mac set to always show them, so a page that moves sideways is caught.
		launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] }
	},
	webServer: { command: `pnpm dev --port ${PORT} --strictPort`, url: `http://localhost:${PORT}`, reuseExistingServer: false }
});
