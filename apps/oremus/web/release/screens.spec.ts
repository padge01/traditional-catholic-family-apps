import { expect, test } from '@playwright/test';

for (const width of [390, 1024, 1440]) {
	for (const colorScheme of ['light', 'dark'] as const) {
		test(`published pages at ${width}px in ${colorScheme} mode`, async ({ page }, testInfo) => {
			const errors: string[] = [];
			page.on('pageerror', (error) => errors.push(error.message));
			page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
			await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
			await page.emulateMedia({ colorScheme });
			await page.clock.setFixedTime('2026-12-10T12:00:00-08:00');
			for (const section of ['', 'rosary', 'mass', 'full-mass', 'office', 'prayers', 'calendar', 'jesse-tree', 'about']) {
				const part = section === 'rosary' ? '&step=mystery-1' : section === 'full-mass' ? '&view=full' : '';
				await page.goto(`/${section === 'full-mass' ? 'mass' : section}?date=2026-12-11${part}`);
				await expect(page.locator('main')).toContainText(/\w+/);
				await expect(page.locator('main')).not.toContainText(/Not found|could not be opened|Picture unavailable/);
				await page.evaluate(() => document.fonts.ready);
				await page.evaluate(() => Promise.all([...document.images].filter((image) => {
					const bounds = image.getBoundingClientRect();
					return image.loading !== 'lazy' || (bounds.bottom > 0 && bounds.top < innerHeight && bounds.width > 0);
				}).map((image) => image.decode())));
				expect(await page.evaluate(() => document.getElementById('page')!.scrollWidth), section).toBeLessThanOrEqual(width);
				await page.screenshot({ path: testInfo.outputPath(`${width}-${colorScheme}-${section || 'today'}.png`), animations: 'disabled' });
			}
			expect(errors).toEqual([]);
		});
	}
}
