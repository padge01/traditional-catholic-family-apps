// Unit tests for the site scripts and the content package's readers.
import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: { include: ['scripts/*.test.mjs', '../content/src/**/*.test.ts'] }
});
