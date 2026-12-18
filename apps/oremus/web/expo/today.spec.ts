import { expect, test } from '@playwright/test';

for (const width of [390, 1024, 1440]) {
	test(`Expo Today at ${width}px keeps the reading font, date controls and evening mode`, async ({ page }) => {
		const errors: string[] = [];
		page.on('pageerror', (error) => errors.push(error.message));
		page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/?date=2026-12-17');
		const story = page.getByText(/t\. Paul says/).first();
		const heading = page.getByRole('heading', { level: 1 });
		const font = page.getByRole('button', { name: 'Literata reading font' });
		await expect(story).toHaveCSS('font-family', /Alagard/, { timeout: 25000 });
		await expect(story).toContainText('St. Paul says');
		const art = page.getByRole('img', { name: 'The Spirit of God Moving upon the Waters' });
		await expect(art).toBeVisible();
		const before = await art.boundingBox();
		await font.click();
		await expect(story).toHaveCSS('font-family', /Literata/);
		await expect(heading).toHaveCSS('font-family', /Jacquard/);
		expect(await art.boundingBox()).toEqual(before);
		await page.getByRole('button', { name: 'Evening' }).click();
		await page.reload();
		await expect(page.getByRole('button', { name: 'Day', exact: true })).toBeVisible();
		await expect(story).toHaveCSS('font-family', /Literata/);
		await page.getByRole('button', { name: 'Next day' }).click();
		await expect(heading).toHaveText('Ember Friday of Advent');
		await page.getByText('Gospel', { exact: true }).click();
		await expect(page.getByText('The Collect of the day')).toBeVisible();
		await expect(page.getByText(/Mary arose and went/).first()).toHaveCSS('font-family', /Literata/);
		await font.click();
		await expect(page.getByText(/Mary arose and went/).first()).toHaveCSS('font-family', /Alagard/);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
		expect(errors).toEqual([]);
	});
}

for (const width of [390, 950, 1024, 1440]) {
	test(`the date bar holds still, marks only other days and returns to today at ${width}px`, async ({ page }) => {
		await page.clock.setFixedTime(new Date(2026, 8, 30, 12));
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/');
		// The longest date of the year: a Wednesday in September.
		const date = page.getByText('Wednesday, September 30, 2026', { exact: true });
		await expect(date).toBeVisible({ timeout: 25000 });
		const today = page.getByRole('button', { name: 'Go to today' }).getByText('Today', { exact: true });
		await expect(today).toHaveCSS('opacity', '0');
		const before = await date.boundingBox();
		await page.getByRole('button', { name: 'Previous day' }).click();
		const yesterday = page.getByText('Tuesday, September 29, 2026', { exact: true });
		await expect(yesterday).toBeVisible();
		await expect(today).toHaveCSS('opacity', '1');
		expect((await yesterday.boundingBox())?.y).toBe(before?.y);
		await page.getByRole('button', { name: 'Go to today' }).click();
		await expect(date).toBeVisible();
		await expect(page).not.toHaveURL(/date=/);
		await expect(today).toHaveCSS('opacity', '0');
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
	});
}
