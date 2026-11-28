import { defineConfig } from '@playwright/test';

// The remote walk: every TV screen, driven with arrows, OK and Back at the TV stick's size.
export default defineConfig({
	testDir: 'tests/e2e',
	testMatch: '**/*.e2e.ts', // not *.spec.ts or *.test.ts: those are Vitest's
	timeout: 180_000,
	workers: 4,
	use: {
		baseURL: process.env.OREMUS_URL ?? 'http://localhost:5275',
		viewport: { width: 960, height: 540 },
		channel: 'chrome'
	},
	// OREMUS_URL points the walk at a running copy (the family's server); it only ever reads.
	webServer: process.env.OREMUS_URL
		? undefined
		: { command: 'npx vite dev --port 5275 --strictPort', url: 'http://localhost:5275', reuseExistingServer: true, timeout: 120_000 }
});
