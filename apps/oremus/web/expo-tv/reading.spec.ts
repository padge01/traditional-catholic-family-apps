import { expect, test, type Page } from '@playwright/test';

function watchErrors(page: Page) {
	const errors: string[] = [];
	page.on('pageerror', err => errors.push(err.message));
	page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
	return errors;
}

const title = (page: Page) => page.getByRole('heading').last();
const progress = (page: Page) => page.getByText(/^Part \d+ of \d+ · Page \d+ of \d+$/);

test('the Mass keeps its part across views, Masses and languages, and pages through it', async ({ page }) => {
	const errors = watchErrors(page);
	await page.goto('/mass?date=2026-12-25&part=5');
	await expect(title(page)).toHaveText('Gospel', { timeout: 25000 });
	await expect(progress(page)).toHaveText(/^Part 5 of \d+ · Page 1 of \d+$/);

	await page.getByText('Full Mass', { exact: true }).click();
	await expect(title(page)).toHaveText('Gospel');
	await expect(progress(page)).not.toHaveText(/^Part 5 of/);

	await page.getByRole('button', { name: 'Choose Mass: During the Day' }).click();
	await page.getByRole('button', { name: '1. At Midnight' }).click();
	await expect(title(page)).toHaveText('Gospel');
	await expect(page.getByRole('button', { name: 'Choose Mass: At Midnight' })).toBeVisible();
	await expect(page.getByText(/Cleanse my heart/)).toBeVisible();

	await page.getByText('Latin', { exact: true }).click();
	await expect(progress(page)).toHaveText(/ · Page 1 of \d+$/);
	await expect(page.getByText(/Munda cor/)).toBeVisible();

	const before = await progress(page).textContent();
	await page.getByRole('button', { name: /^Next (page|part)$/ }).click();
	await expect(progress(page)).not.toHaveText(before!);
	await page.getByRole('button', { name: /^Previous (page|part)$/ }).click();
	await expect(progress(page)).toHaveText(before!);

	await page.getByText('Propers only', { exact: true }).click();
	await expect(progress(page)).toHaveText(/^Part 5 of \d+ · Page 1 of \d+$/);
	expect(errors).toEqual([]);
});

test('the Office opens the hour in its address and starts each new hour at its beginning', async ({ page }) => {
	const errors = watchErrors(page);
	await page.goto('/office?date=2026-12-24&hour=vespers&section=3');
	await expect(page.getByText(/^Section 3 of \d+ · Page 1 of \d+$/)).toBeVisible({ timeout: 25000 });
	await page.getByRole('button', { name: 'Choose hour: Vespers' }).click();
	await page.getByRole('button', { name: /^\d+\. Compline · / }).click();
	await expect(page.getByRole('button', { name: 'Choose hour: Compline' })).toBeVisible();
	await expect(page.getByText(/^Section 1 of \d+ · Page 1 of \d+$/)).toBeVisible();
	expect(errors).toEqual([]);
});
