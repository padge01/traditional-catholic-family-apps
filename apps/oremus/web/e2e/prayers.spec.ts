import { expect, test } from '@playwright/test';

test.describe('Prayers', () => {
	test('renders family prayers, filters by category, toggles Latin, and shows Regina Caeli in Eastertide', async ({ page }) => {
		const errors: string[] = [];
		page.on('pageerror', (e) => errors.push(String(e)));
		page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto('/prayers');

		await expect(page.getByRole('heading', { name: 'Guardian Angel', level: 2 })).toBeVisible();
		await expect(page.getByText('Angel of God, my guardian dear')).toBeVisible();

		// Switch to Latin
		await page.getByRole('switch').click();
		await expect(page.getByText('Ángele Dei, qui custos es mei')).toBeVisible();

		// Filter to Marian and open The Angelus
		await page.getByRole('button', { name: 'Marian' }).click();
		await page.getByRole('button', { name: 'The Angelus' }).click();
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
		await expect(page.getByRole('heading', { name: 'Guardian Angel', level: 2 })).toBeVisible();
		const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
		expect(overflow).toBeLessThanOrEqual(1);
		expect(errors).toEqual([]);
	});
});
