import { expect, test, type Page } from '@playwright/test';

function watchErrors(page: Page) {
	const errors: string[] = [];
	page.on('pageerror', err => errors.push(err.message));
	page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
	return errors;
}

test('the Jesse Tree opens on the Advent day, steps through it, and finishes on Today', async ({ page }) => {
	const errors = watchErrors(page);
	await page.goto('/jesse-tree?date=2026-12-23');
	await expect(page.getByRole('button', { name: /^Next: Day 24, / })).toBeVisible({ timeout: 25000 });
	await expect(page.getByRole('button', { name: /^Day 22: / })).toBeVisible();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('button', { name: /^Next: Day 25, / })).toBeVisible();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('button', { name: 'Finish and go back to Today' })).toBeVisible();
	await expect(page.getByRole('button', { name: /^Day 24: / })).toBeVisible();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('button', { name: 'Today, open now' })).toBeVisible();
	await expect(page.getByText('Wednesday, December 23, 2026 · Advent')).toBeVisible();
	expect(errors).toEqual([]);
});

test('a prayer leads on to the next one in the list', async ({ page }) => {
	const errors = watchErrors(page);
	await page.goto('/prayers?date=2026-12-17');
	await page.getByRole('button', { name: /The Angelus/ }).first().click({ timeout: 25000 });
	// A long prayer offers Skip beside its next page; a short one goes straight to the next prayer.
	const onward = page.getByRole('button', { name: /^(Skip to |Next prayer: )/ }).first();
	const next = (await onward.getAttribute('aria-label'))!.replace(/^(Skip to |Next prayer: )/, '');
	expect(next).not.toBe('The Angelus');
	await onward.click();
	await expect(page.getByRole('button', { name: /^(Skip to |Next prayer: )/ }).first()).not.toHaveAttribute('aria-label', new RegExp(next));
	await expect(page.getByText(next, { exact: true }).first()).toBeVisible();
	expect(errors).toEqual([]);
});
