import { expect, test } from '@playwright/test';
import { choose } from '../expo/controls';

const noon = '2026-12-11T12:00:00-08:00';

test('a first visit saves both days and the prayer book, and they open without the network', async ({ page, context }) => {
	const errors: string[] = [];
	page.on('pageerror', error => errors.push(error.message));
	await page.clock.setFixedTime(noon);
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('St. Damasus', { timeout: 25000 });
	await expect(page.locator('html[data-offline="ready"]')).toBeAttached({ timeout: 30000 });
	// Both reading fonts come from the saved copy, not only from what this browser has already fetched.
	expect(await page.evaluate(async () => {
		const saved = await Promise.all((await caches.keys()).map(async name => (await (await caches.open(name)).keys()).map(r => new URL(r.url).pathname)));
		return ['Jacquard24', 'AlagardLectern', 'Literata_400Regular'].filter(font => !saved.flat().some(path => path.includes(font) && path.endsWith('.ttf')));
	})).toEqual([]);
	await context.setOffline(true);
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('St. Damasus');
	await page.getByRole('button', { name: 'Gospel', exact: true }).click();
	await expect(page.getByText('The Collect of the day')).toBeVisible();
	await page.goto('/?date=2026-12-12');
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Saturday');
	for (const date of ['2026-12-11', '2026-12-12']) {
		for (const view of ['propers', 'full']) {
			await page.goto(`/mass?date=${date}&view=${view}`);
			await expect(page.getByRole('heading', { level: 2 })).toBeVisible();
		}
		await page.goto(`/office?date=${date}&hour=matins`);
		await expect(page.getByRole('heading', { level: 2 })).toBeVisible();
		await choose(page, 'Hour', 'Compline');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Compline · Before bed');
		await expect(page.getByRole('heading', { level: 2 })).toBeVisible();
	}
	await page.goto('/rosary?date=2026-12-11');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	await page.goto('/prayers');
	await page.getByRole('link', { name: /Guardian Angel/ }).click();
	await expect(page.getByText('Angel of God, my guardian dear')).toBeVisible();
	await page.goto('/mass?date=2033-12-25');
	await expect(page.getByText('Mass propers unavailable')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
	// A page Oremus does not have is still Oremus, not the browser's own error.
	await page.goto('/nowhere');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Not found');
	expect(errors).toEqual([]);
});

test('the app installs, and a website visitor keeps their evening pages', async ({ page, request }) => {
	const manifest = await (await request.get('/manifest.webmanifest')).json();
	expect(manifest).toMatchObject({ name: 'Oremus', start_url: '/', scope: '/', display: 'standalone' });
	for (const icon of manifest.icons) expect((await request.get('/' + icon.src)).status()).toBe(200);
	await page.addInitScript(() => { if (!localStorage.getItem('oremus.theme')) localStorage.setItem('theme', 'dark'); });
	await page.goto('/?date=2026-12-17');
	await expect(page.locator('html')).toHaveClass(/dark/);
	await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', '#1c1220');
	await expect(page.getByRole('button', { name: 'Day', exact: true })).toBeVisible({ timeout: 25000 });
	await page.getByRole('button', { name: 'Day', exact: true }).click();
	await page.reload();
	await expect(page.getByRole('button', { name: 'Evening', exact: true })).toBeVisible({ timeout: 25000 });
	await expect(page.locator('html')).not.toHaveClass(/dark/);
});
