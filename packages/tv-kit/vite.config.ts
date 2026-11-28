import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// The demo app in src/routes shows tv-kit at work and is what the Playwright tests drive.
export default defineConfig({
	plugins: [sveltekit()],
	server: { port: 5199, strictPort: true },
	test: {
		include: ['tests/unit/**/*.test.ts'],
		environment: 'jsdom'
	}
});
