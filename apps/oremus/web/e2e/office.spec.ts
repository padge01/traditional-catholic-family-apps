import { expect, test } from '@playwright/test';

test('an Office link keeps the hour and date, with a new title at first Vespers', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/?date=2026-12-24');
	await page.getByRole('link', { name: 'Office', exact: true }).click();
	const main = page.getByRole('main');
	await expect(main).toContainText('In Vigilia Nativitatis Domini');
	await expect(main).toContainText('O God, ✠ come to my assistance');
	await main.getByRole('button', { name: 'Side by side' }).click();
	await expect(main).toContainText('Deus ✠ in adiutórium meum');
	await main.getByRole('button', { name: 'Next: Psalms', exact: true }).click();
	await expect(page).toHaveURL(/section=2/);
	await main.getByRole('button', { name: 'Vespers', exact: true }).click();
	await expect(page).toHaveURL(/date=2026-12-24&hour=vespers$/);
	await expect(main).toContainText('In Nativitate Domini');
	await main.getByRole('button', { name: 'Canticle: Magnificat', exact: true }).click();
	await expect(page.locator('#part-title')).toHaveText('Canticle: Magnificat');
	await page.reload();
	await expect(page.locator('#part-title')).toHaveText('Canticle: Magnificat');
	await expect(main.getByRole('button', { name: 'Side by side' })).toHaveAttribute('aria-pressed', 'true');
});

test('all eight hours open on a phone, from an unknown hour and section in the address', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/office?date=2026-03-27&hour=invalid&section=9999');
	await expect(page.locator('#part-title')).toHaveText('Start');
	for (const name of ['Matins', 'Lauds', 'Prime', 'Terce', 'Sext', 'None', 'Vespers', 'Compline']) {
		await page.getByRole('button', { name, exact: true }).click();
		await expect(page.locator('main h2')).toContainText(name);
		await expect(page.locator('#part-title')).toBeVisible();
	}
	await page.getByRole('button', { name: /1 of \d+ Start/ }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Final Antiphon', exact: false }).click();
	await expect(page.locator('#part-title')).toContainText('Final Antiphon');
});

test('unavailable Office files leave a way back to the correct day', async ({ page }) => {
	await page.route('**/content/office/*.json', route => route.fulfill({ json: {} }));
	await page.goto('/office?date=2027-12-01');
	await expect(page.getByRole('heading', { name: 'Divine Office unavailable' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Back to the day' })).toHaveAttribute('href', '/?date=2027-12-01');
});
