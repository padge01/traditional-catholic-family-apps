import { expect, test, type Page } from '@playwright/test';

function watchErrors(page: Page) {
	const errors: string[] = [];
	page.on('pageerror', err => errors.push(err.message));
	page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
	return errors;
}

const open = (page: Page, section: string) => expect(page.getByRole('button', { name: `${section}, open now` })).toBeVisible({ timeout: 25000 });
const header = (page: Page, section: string) => page.getByRole('button', { name: section, exact: true });

test('OK opens the Rosary and Back returns to Today on the same date', async ({ page }) => {
	const errors = watchErrors(page);
	await page.goto('/?date=2026-12-17');
	await expect(page.getByRole('button', { name: 'Pray Joyful Mysteries' })).toBeVisible({ timeout: 25000 });
	await page.keyboard.press('Enter');
	await open(page, 'Rosary');
	await expect(page).toHaveURL(/\/rosary$/);
	await page.keyboard.press('Escape');
	await open(page, 'Today');
	await expect(page.getByText('Thursday, December 17, 2026 · Advent')).toBeVisible();
	expect(errors).toEqual([]);
});

test('a section from the header replaces the open one, so Back still returns to Today', async ({ page }) => {
	const errors = watchErrors(page);
	await page.goto('/office?date=2026-12-24&hour=vespers');
	await open(page, 'Office');
	await expect(page.getByRole('button', { name: 'Choose hour: Vespers' })).toBeVisible();
	await header(page, 'Mass').click();
	await open(page, 'Mass');
	await header(page, 'Office').click();
	await open(page, 'Office');
	// The address's hour applies to the visit it opened, not to later ones.
	await expect(page.getByRole('button', { name: 'Choose hour: Vespers' })).toHaveCount(0);
	await page.keyboard.press('Escape');
	await open(page, 'Today');
	await expect(page).toHaveURL(/\/$/);
	await expect(page.getByText('Thursday, December 24, 2026 · Advent')).toBeVisible();
	expect(errors).toEqual([]);
});

test('a day chosen in the Calendar opens on Today', async ({ page }) => {
	const errors = watchErrors(page);
	await page.goto('/calendar?date=2026-12-17');
	await open(page, 'Calendar');
	await expect(page.getByText('December 2026')).toBeVisible();
	await page.keyboard.press('ArrowLeft');
	await page.keyboard.press('Enter');
	await open(page, 'Today');
	await expect(page.getByText('Wednesday, December 16, 2026 · Advent')).toBeVisible();
	expect(errors).toEqual([]);
});

test('the TV has no About page, so its address opens Today', async ({ page }) => {
	const errors = watchErrors(page);
	await page.goto('/about');
	await open(page, 'Today');
	await expect(page).toHaveURL(/\/$/);
	expect(errors).toEqual([]);
});
