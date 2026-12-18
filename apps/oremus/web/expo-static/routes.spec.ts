import { expect, test } from '@playwright/test';

test('the exported site opens all eight sections and loads music under /oremus/', async ({ page, baseURL }) => {
	const errors: string[] = [];
	page.on('pageerror', error => errors.push(error.message));
	page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
	page.on('response', response => {
		if (response.status() >= 400 || !response.url().startsWith(baseURL!)) errors.push(response.url());
	});
	const button = (name: string) => page.getByRole('button', { name, exact: true });
	await page.setViewportSize({ width: 390, height: 844 });
	for (const route of ['', 'rosary', 'prayers', 'mass', 'office', 'calendar', 'jesse-tree', 'about']) {
		await page.goto(route + '?date=2026-12-17');
		await expect(page).toHaveTitle('Oremus');
		await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
		if (!route) {
			const rosary = page.getByRole('link', { name: 'Rosary', exact: true });
			await expect(rosary).toHaveAttribute('href', '/oremus/rosary?date=2026-12-17');
			await button('Sacred chant and polyphony').click();
			await button('Advent').click();
			await expect(button('Pause')).toBeEnabled();
			await button('Close').click();
			await rosary.click();
			await button('Play Verbum Gloriae').click();
			await button('Pause Verbum Gloriae').click();
		}
		if (route === 'mass') {
			await button('Full Mass').click();
			await expect(page.getByRole('heading', { level: 2 })).toBeVisible();
		}
		if (route === 'office') {
			await button('Vespers').click();
			await expect(page.getByRole('heading', { level: 2 })).toHaveText('Start');
		}
	}
	expect(errors).toEqual([]);
});
