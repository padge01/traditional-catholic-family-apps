// The assembled GitHub Pages site (pnpm pages:build), served on loopback as Pages serves it, under its project folder.
import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5393/traditional-catholic-family-apps/';

export default defineConfig({
	testDir: 'github-pages',
	// Beside the release checks' own results, which a run here would otherwise clear.
	outputDir: 'test-results/github-pages',
	workers: 2,
	reporter: 'list',
	use: { baseURL, channel: process.env.CI ? 'chromium' : 'chrome', timezoneId: 'America/Los_Angeles' },
	webServer: { command: 'node ../../../pages/serve.mjs --port 5393', url: baseURL, reuseExistingServer: false }
});
