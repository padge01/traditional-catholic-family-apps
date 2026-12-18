import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5396/oremus/';
export default defineConfig({
	testDir: 'expo-static',
	use: { baseURL, channel: process.env.CI ? 'chromium' : 'chrome' },
	webServer: {
		command: 'vite preview ../tv --base /oremus/ --outDir dist/preview-web --host 127.0.0.1 --port 5396 --strictPort',
		url: baseURL,
		reuseExistingServer: false
	}
});
