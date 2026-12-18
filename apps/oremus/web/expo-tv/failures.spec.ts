import { expect, test } from '@playwright/test';

test('a day that cannot load offers Try again, and recovers when the file returns', async ({ page }) => {
	let fail = true;
	await page.route('**/content/calendar/2026.json', route => (fail ? route.abort() : route.continue()));
	await page.goto('/?date=2026-12-17');
	await expect(page.getByText('This day could not be loaded.')).toBeVisible({ timeout: 25000 });
	fail = false;
	await page.keyboard.press('Enter');
	await expect(page.getByText('Thursday, December 17, 2026 · Advent')).toBeVisible({ timeout: 15000 });
});

test('a picture list that cannot load leaves the rest of the day in place', async ({ page }) => {
	await page.route('**/content/pictures.json', route => route.abort());
	await page.goto('/?date=2026-12-17');
	await expect(page.getByText('Thursday, December 17, 2026 · Advent')).toBeVisible({ timeout: 25000 });
	await expect(page.getByText(/The Lord is near/)).toBeVisible();
	await expect(page.getByRole('button', { name: 'Pray Joyful Mysteries' })).toBeVisible();
});

test('the Rosary waits for the open day, so its mysteries always match it', async ({ page }) => {
	await page.goto('/rosary?date=2026-12-18');
	await expect(page.getByText('The Sorrowful Mysteries', { exact: true })).toBeVisible({ timeout: 25000 });
});
