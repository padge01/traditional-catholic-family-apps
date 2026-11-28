import { expect, test } from '@playwright/test';
import { look, walk } from '@family/tv-kit/testing';

const SCREENS = [
	['The shelf', '/?tv'],
	['A book', '/book/peter-rabbit?tv'],
	['Listen', '/listen?tv']
] as const;

test.beforeEach(async ({ context }) => {
	// The walk only reads: nothing it presses may save or change anything on the server.
	await context.route('**/*', (route) => (route.request().method() === 'GET' ? route.continue() : route.abort()));
});

for (const [name, path] of SCREENS) {
	test(`${name}: the remote reaches everything, and everything it reaches can be seen`, async ({ page }) => {
		const errors: string[] = [];
		page.on('pageerror', (e) => errors.push(`script error: ${e.message}`));
		page.on('response', (r) => {
			if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
		});
		await page.goto(path);
		const report = await walk(page);
		expect(report.items.length).toBeGreaterThan(2);
		expect.soft(report.problems, 'the walk').toEqual([]);
		expect.soft(await look(page), 'the screen').toEqual([]);
		expect.soft(errors, 'errors').toEqual([]);
	});
}
