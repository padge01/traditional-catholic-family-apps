import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5395';
export default defineConfig({
	testDir: 'expo',
	workers: 2,
	use: { baseURL, channel: process.env.CI ? 'chromium' : 'chrome' },
	webServer: {
		command: 'cd ../tv && pnpm prepare-content && EXPO_PUBLIC_UNIVERSAL=1 BROWSER=none pnpm exec expo start --localhost --port 5395',
		url: baseURL,
		reuseExistingServer: false
	}
});
