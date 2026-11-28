import { expect, test } from '@playwright/test';
import { backReachesMenu, look, walk } from '@family/tv-kit/testing';

/** A fixed day, so the walk sees the same screens whenever it runs. */
const DAY = '2026-11-27';
const SCREENS = [
	['Today', `/?date=${DAY}&tv`],
	['Jesse Tree', '/jesse-tree?tv'],
	['Stations', '/stations?tv'],
	['Rosary', `/rosary?date=${DAY}&tv`],
	['Office', `/office?date=${DAY}&tv`],
	['Mass Readings', `/office?date=${DAY}&view=mass&tv`],
	['Prayers', '/prayers?tv'],
	['Calendar', '/calendar?tv']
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
		const report = await walk(page, { menu: 'topbar' });
		expect(report.items.length).toBeGreaterThan(5);
		expect.soft(report.problems, 'the walk').toEqual([]);
		expect.soft(await backReachesMenu(page, 'topbar'), 'Back').toEqual([]);
		expect.soft(await look(page), 'the screen').toEqual([]);
		expect.soft(errors, 'errors').toEqual([]);
	});
}
