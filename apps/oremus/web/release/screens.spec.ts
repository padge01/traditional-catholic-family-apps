import { expect, test } from '@playwright/test';
import { fitsAcross, onPhone, openMenu } from '../expo/controls';

const PAGES = { today: '/', rosary: '/rosary', mass: '/mass', 'full-mass': '/mass?view=full', office: '/office', prayers: '/prayers',
	prayer: '/prayers?id=hail-mary', calendar: '/calendar', 'jesse-tree': '/jesse-tree', about: '/about', 'not-found': '/+not-found.html' };

for (const width of [390, 820, 1024, 1440]) {
	for (const colorScheme of ['light', 'dark'] as const) {
		test(`published pages at ${width}px in ${colorScheme} mode`, async ({ page }, testInfo) => {
			test.slow();
			const errors: string[] = [];
			page.on('pageerror', (error) => errors.push(error.message));
			page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
			await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
			await page.emulateMedia({ colorScheme });
			await page.clock.setFixedTime('2026-12-10T12:00:00-08:00');
			for (const [name, path] of Object.entries(PAGES)) {
				await page.goto(path);
				await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
				await expect(page.locator('#main')).toContainText(/\w+/);
				await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', colorScheme === 'dark' ? '#1c1220' : '#efe4c8');
				await page.evaluate(() => document.fonts.ready);
				await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
				await fitsAcross(page, name);
				await page.screenshot({ path: testInfo.outputPath(`${width}-${colorScheme}-${name}.png`), animations: 'disabled' });
			}
			// The pages follow the device until someone chooses.
			await page.goto('/');
			if (onPhone(page)) {
				const pages = (await openMenu(page)).getByRole('group', { name: 'Pages' });
				await expect(pages.getByRole('button', { name: colorScheme === 'dark' ? 'Evening' : 'Day' })).toHaveAttribute('aria-pressed', 'true');
				await page.screenshot({ path: testInfo.outputPath(`${width}-${colorScheme}-menu.png`), animations: 'disabled' });
			} else await expect(page.getByRole('button', { name: colorScheme === 'dark' ? 'Day' : 'Evening', exact: true })).toBeVisible();
			expect(errors).toEqual([]);
		});
	}
}
