// Unit tests for the site's logic and the content package's readers. A separate config, so the React Router plugin is not loaded for tests.
import { defineConfig } from 'vitest/config';

export default defineConfig({
	resolve: { tsconfigPaths: true },
	test: { include: ['app/**/*.test.ts', 'scripts/*.test.mjs', '../content/src/**/*.test.ts'] }
});
