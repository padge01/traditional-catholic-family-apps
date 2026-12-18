import { expect, test } from '@playwright/test';

for (const width of [390, 1024, 1440]) {
	test(`Prayers at ${width}px includes every category, initial, language and the seasonal bells`, async ({ page }) => {
		const errors: string[] = [];
		page.on('pageerror', err => errors.push(err.message));
		page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
		const button = (name: string) => page.getByRole('button', { name, exact: true });
		const link = (name: string) => page.getByRole('link', { name, exact: true });
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/?date=2026-12-17');
		await link('Daily Prayers').click({ timeout: 25000 });
		await expect(page.locator('#main').getByRole('link')).toHaveCount(20);
		for (const name of ['All', 'Daily & Family', 'Marian', 'Eucharistic', 'Saints & Devotions']) {
			await expect(button(name)).toBeInViewport({ ratio: 1 });
		}
		await button('Gaeilge').click();
		await button('Literata reading font').click();
		await link('Our Father').click();
		await expect(page.locator('img[src$="initials/A-acute.png"]')).toBeVisible();
		await expect(page.getByText(/nAthair atá ar neamh/).first()).toHaveCSS('font-family', /Literata/);
		await button('Previous: Hail Mary').click();
		await expect(page.locator('img[src$="initials/S-apostrophe.png"]')).toBeVisible();
		await button('Latin').click();
		await expect(page.locator('body')).toContainText('Ave María');
		await button('All Prayers').click();
		await button('Marian').click();
		await expect(page.locator('#main').getByRole('link')).toHaveCount(6);
		await button('Evening').click();
		await link('The Angelus').click();
		await button('Ring the bells').click();
		await expect(button('Stop the bells')).toBeVisible();
		await button('Stop the bells').click();
		await expect(button('Ring the bells')).toBeVisible();
		await button('All Prayers').click();
		await expect(page.locator('#main').getByRole('link')).toHaveCount(6);
		await button('Back to Today').click();
		await expect(page).toHaveURL(/\?date=2026-12-17$/);
		await page.goto('/prayers?date=2026-04-06&id=angelus');
		await expect(page.getByRole('heading')).toHaveText('Regina Caeli');
		await expect(page.locator('body')).toContainText('Queen of Heaven, rejoice');
		await expect(button('Ring the bells')).toBeVisible();
		expect(errors).toEqual([]);
	});
}
