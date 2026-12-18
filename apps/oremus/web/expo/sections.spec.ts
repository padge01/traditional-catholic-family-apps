import { expect, test } from '@playwright/test';

for (const width of [390, 1024, 1440]) {
	test(`Today opens the day's painting, Jesse Tree, readings and sources at ${width}px`, async ({ page }) => {
		const errors: string[] = [];
		page.on('pageerror', err => errors.push(err.message));
		page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
		const button = (name: string) => page.getByRole('button', { name, exact: true });
		const link = (name: string) => page.getByRole('link', { name, exact: true });
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/?date=2026-12-17');
		await button('View painting').click({ timeout: 25000 });
		await expect(page.getByRole('dialog')).toContainText('J. Paul Getty Museum');
		await button('Close').click();
		await page.getByRole('link', { name: /Jesse Tree · Day 17/ }).click();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Isaiah Promises Emmanuel');
		await button('Back to Today').click();
		await page.getByText('Gospel', { exact: true }).click();
		await link('Read the Mass propers').click();
		await expect(page.getByRole('heading', { level: 2 })).toHaveText('Introit');
		await button('Back to Today').click();
		for (const [name, route] of [['Mass', 'mass'], ['Divine Office', 'office'], ['Calendar', 'calendar'], ['About', 'about']]) {
			if (width < 950) await button('More sections').click();
			await expect(link(name)).toBeInViewport({ ratio: 1 });
			await link(name).click();
			await expect(page).toHaveURL(new RegExp('/' + route + '\\?date=2026-12-17$'));
			if (name === 'About') {
				await expect(link('Gregorian chants')).toHaveAttribute('href', /commons.wikimedia.org/);
				await expect(link('Oremus licence')).toHaveAttribute('href', /licenses\/Oremus.txt/);
			}
			await button('Back to Today').click();
			await expect(page).toHaveURL(/\/\?date=2026-12-17$/);
		}
		await page.goto('/?date=2026-12-26');
		await expect(button('View painting')).toBeVisible();
		await expect(page.getByRole('link', { name: /Jesse Tree/ })).toHaveCount(0);
		expect(errors).toEqual([]);
	});
}
