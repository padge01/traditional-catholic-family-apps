import { defineConfig } from '@playwright/test';

// The remote walk: every TV screen, driven with the arrows at the TV stick's size.
export default defineConfig({
	testDir: 'tests/e2e',
	testMatch: '**/*.e2e.ts', // not *.spec.ts or *.test.ts: those are Vitest's
	timeout: 300_000,
	workers: 4,
	use: {
		baseURL: process.env.STORYBOOK_URL ?? 'http://localhost:5274',
		viewport: { width: 960, height: 540 },
		channel: 'chrome'
	},
	// STORYBOOK_URL points the walk at a running copy (the family's server); it only ever reads.
	webServer: process.env.STORYBOOK_URL
		? undefined
		: { command: 'npx vite dev --port 5274 --strictPort', url: 'http://localhost:5274', reuseExistingServer: true, timeout: 120_000 }
});
