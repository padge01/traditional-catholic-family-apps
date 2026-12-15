import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5392';

export default defineConfig({
	testDir: 'release',
	workers: 2,
	use: { baseURL, channel: process.env.CI ? 'chromium' : 'chrome', timezoneId: 'America/Los_Angeles' },
	webServer: {
		command: 'vite preview --config release/preview.ts --host 127.0.0.1 --port 5392 --strictPort',
		url: baseURL,
		reuseExistingServer: false
	}
});
