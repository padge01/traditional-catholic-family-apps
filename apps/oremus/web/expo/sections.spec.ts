import { button, expect, goTo, start, test } from './controls';

for (const width of [390, 820, 1024, 1440]) {
	test(`Today opens the day's painting, Jesse Tree, readings and every section at ${width}px`, async ({ page }) => {
		const link = (name: string) => page.getByRole('link', { name, exact: true });
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/?date=2026-12-17');
		await button(page, 'View painting').click(start);
		await expect(page.getByRole('dialog')).toContainText('J. Paul Getty Museum');
		await button(page, 'Close').click();
		await page.getByRole('link', { name: /Jesse Tree · Day 17/ }).click();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Isaiah Promises Emmanuel');
		await goTo(page, 'Today');
		await button(page, 'Gospel').click();
		await link('Read the Mass propers').click();
		await expect(page.getByRole('heading', { level: 2 })).toHaveText('Introit');
		for (const [name, route] of [['Rosary', 'rosary'], ['Mass', 'mass'], ['Office', 'office'], ['Prayers', 'prayers'], ['Calendar', 'calendar'], ['About', 'about'], ['Today', '']]) {
			await goTo(page, name);
			await expect(page).toHaveURL(new RegExp('/' + route + '\\?date=2026-12-17$'));
			await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
			if (name === 'About') {
				await expect(link('Gregorian chants')).toHaveAttribute('href', /commons.wikimedia.org/);
				await expect(link('Oremus licence')).toHaveAttribute('href', /licenses\/Oremus.txt/);
			}
		}
		await page.goto('/?date=2026-12-26');
		await expect(button(page, 'View painting')).toBeVisible();
		await expect(page.getByRole('link', { name: /Jesse Tree/ })).toHaveCount(0);
	});
}
