import { defineConfig } from '@playwright/test';

// The TV build (EXPO_TV=1) in the browser: the 16:9 stage driven with arrows, Enter and Escape like a remote.
const baseURL = 'http://127.0.0.1:5397';
export default defineConfig({
	testDir: 'expo-tv',
	workers: 2,
	use: { baseURL, viewport: { width: 1320, height: 800 }, channel: process.env.CI ? 'chromium' : 'chrome' },
	webServer: {
		command: 'cd ../tv && pnpm prepare-content && EXPO_TV=1 BROWSER=none pnpm exec expo start --localhost --port 5397',
		url: baseURL,
		timeout: 180000,
		reuseExistingServer: false
	}
});
