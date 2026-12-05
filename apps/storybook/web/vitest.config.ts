// Unit tests for the app's logic. A separate config, so neither the React Router nor the PWA plugin is loaded for tests.
import { defineConfig } from 'vitest/config';

export default defineConfig({
	resolve: { tsconfigPaths: true },
	test: { include: ['app/**/*.test.ts'] }
});
