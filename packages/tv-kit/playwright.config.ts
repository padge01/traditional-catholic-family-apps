import { defineConfig } from '@playwright/test';

// Drives the demo page with the keyboard only, at the TV stick's CSS size.
export default defineConfig({
	testDir: 'tests/e2e',
	use: {
		baseURL: 'http://localhost:5199',
		viewport: { width: 960, height: 540 },
		channel: 'chrome'
	},
	webServer: {
		command: 'npx vite dev',
		url: 'http://localhost:5199',
		reuseExistingServer: true
	}
});
