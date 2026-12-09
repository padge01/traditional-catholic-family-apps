import { expect, test } from '@playwright/test';

test.describe('Prayers', () => {
	test('lands on visual picture-card browser, filters categories, opens a prayer, toggles Latin, and shows Regina Caeli in Eastertide', async ({
		page
	}) => {
		const errors: string[] = [];
		page.on('pageerror', (e) => errors.push(String(e)));
		page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto('/prayers');

		// Visual browser with normal header and picture cards
		await expect(page.getByRole('heading', { name: 'Daily Prayers', level: 2 })).toBeVisible();
		await expect(page.getByText('20 prayers')).toBeVisible();
		const cardImages = page.locator('main section img');
		await expect(cardImages).toHaveCount(20);

		// Open Guardian Angel from the picture card
		await page.getByRole('link', { name: /Guardian Angel/ }).click();
		await expect(page.getByRole('heading', { name: 'Guardian Angel', level: 2 })).toBeVisible();
		await expect(page.getByText('Angel of God, my guardian dear')).toBeVisible();

		// Switch to Latin
		await page.getByRole('switch').click();
		await expect(page.getByText('Ángele Dei, qui custos es mei')).toBeVisible();

		// Return to All Prayers picture grid and filter Marian
		await page.getByRole('link', { name: 'All Prayers' }).click();
		await expect(page.getByRole('heading', { name: 'Daily Prayers', level: 2 })).toBeVisible();
		await page.getByRole('button', { name: 'Marian' }).click();
		await expect(page.getByText('6 prayers')).toBeVisible();
		await page.getByRole('link', { name: /The Angelus/ }).click();
		await expect(page.getByRole('heading', { name: 'The Angelus', level: 2 })).toBeVisible();

		// In Eastertide, Regina Caeli replaces The Angelus
		await page.goto('/prayers?date=2026-04-06&id=angelus');
		await expect(page.getByRole('heading', { name: 'Regina Caeli', level: 2 })).toBeVisible();
		await expect(page.getByText('Queen of heaven, rejoice, alleluia')).toBeVisible();

		expect(errors).toEqual([]);
	});

	test('fits phone width cleanly without horizontal overflow', async ({ page }) => {
		const errors: string[] = [];
		page.on('pageerror', (e) => errors.push(String(e)));

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/prayers');
		await expect(page.getByRole('heading', { name: 'Daily Prayers', level: 2 })).toBeVisible();
		await expect(page.locator('main section img')).toHaveCount(20);
		const overflow = await page.evaluate(() => document.getElementById('page')!.scrollWidth - document.getElementById('page')!.clientWidth);
		expect(overflow).toBeLessThanOrEqual(1);
		expect(errors).toEqual([]);
	});
});
