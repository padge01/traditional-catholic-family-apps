import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5392';

// The built site (pnpm oremus:build), served from its root as a plain web server would.
export default defineConfig({
	testDir: 'release',
	workers: 2,
	use: { baseURL, channel: process.env.CI ? 'chromium' : 'chrome', timezoneId: 'America/Los_Angeles' },
	webServer: {
		command: 'node ../../../pages/serve.mjs --root ../tv/dist/web --port 5392',
		url: baseURL,
		reuseExistingServer: false
	}
});
