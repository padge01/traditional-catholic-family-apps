import { expect, test, type Page } from '@playwright/test';
import { monthName } from '../app/lib/calendar';
import { today } from '../app/lib/dates';

/** Errors in the console or thrown on the page, gathered while a test runs. */
function watchErrors(page: Page) {
	const errors: string[] = [];
	page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
	page.on('pageerror', (e) => errors.push(e.message));
	return errors;
}

const dayCell = (page: Page, name: RegExp | string) => page.locator('#main ol').getByRole('link', { name });
const heading = (page: Page) => page.locator('#month-heading');

for (const scheme of ['light', 'dark'] as const)
	for (const width of [390, 1440]) {
		test(`December 2026 reads whole at ${width}px, ${scheme}: every name, colour and mark, nothing sideways`, async ({ page }) => {
			const errors = watchErrors(page);
			await page.emulateMedia({ colorScheme: scheme });
			await page.setViewportSize({ width, height: 900 });
			await page.goto('/calendar?date=2026-12-05');
			await expect(heading(page)).toHaveText('December 2026');
			await page.evaluate(() => document.fonts.ready);
			expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(scheme === 'dark');

			const immaculate = dayCell(page, /Tuesday, December 8, 2026/);
			await expect(immaculate).toContainText('Immaculate Conception of the Blessed Virgin Mary');
			await expect(immaculate).toContainText('White');
			await expect(immaculate).toContainText(width < 1080 ? 'First class' : '1st class');
			await expect(immaculate).toContainText('✠ Holy day');
			await expect(dayCell(page, /Monday, December 7, 2026/)).toContainText('Fast');
			await expect(dayCell(page, /Friday, December 4, 2026/)).toContainText('Abstinence');
			await expect(dayCell(page, /Saturday, December 5, 2026/)).toHaveAttribute('aria-current', 'date');
			await expect(dayCell(page, /Saturday, December 5, 2026/)).toContainText('Violet');

			// The month's great days, in words.
			const great = page.getByRole('region', { name: "The month's great days" });
			await expect(great.getByRole('link', { name: /Immaculate Conception/ })).toBeVisible();
			await expect(great.getByRole('link', { name: /Christmas|Nativity/ }).first()).toBeVisible();

			const sideways = await page.evaluate(() => document.getElementById('page')!.scrollWidth - document.getElementById('page')!.clientWidth);
			expect(sideways).toBe(0);
			const days = page.locator('#main ol > li');
			await expect(days).toHaveCount(31);
			const first = (await days.nth(0).boundingBox())!;
			const eighth = (await days.nth(7).boundingBox())!;
			const sixth = (await days.nth(5).boundingBox())!;
			if (width < 1080) {
				// A list, one day under the next, each as wide as the list and tall enough to tap.
				expect(Math.round(eighth.x)).toBe(Math.round(first.x));
				expect(eighth.y).toBeGreaterThan(first.y);
				expect(eighth.width).toBeGreaterThan(300);
				expect(first.height).toBeGreaterThanOrEqual(44);
			} else {
				// A grid of weeks: Tuesday 1 and Tuesday 8 in one column, Sunday 6 two columns to the left in the next row.
				expect(Math.abs(eighth.x - first.x)).toBeLessThan(1);
				expect(eighth.y).toBeGreaterThan(first.y);
				expect(sixth.x).toBeLessThan(first.x);
				expect(Math.abs(sixth.y - eighth.y)).toBeLessThan(1);
				await expect(page.getByText('Wednesday', { exact: true })).toBeVisible();
			}
			expect(errors).toEqual([]);
		});
	}

test('the months turn back and forth, keep the chosen day, and stop at 2026 and 2040', async ({ page }) => {
	const errors = watchErrors(page);
	await page.goto('/calendar?date=2026-12-08');
	await page.getByRole('link', { name: 'Next month, January 2027' }).click();
	await expect(page).toHaveURL(/\/calendar\?month=2027-01&date=2026-12-08$/);
	await expect(heading(page)).toHaveText('January 2027');
	await expect(page.locator('#main ol > li')).toHaveCount(31);
	await page.getByRole('link', { name: 'Previous month, December 2026' }).click();
	await expect(page).toHaveURL(/\/calendar\?date=2026-12-08$/);
	await page.getByRole('link', { name: 'Previous month, November 2026' }).click();
	await expect(heading(page)).toHaveText('November 2026');

	await page.goto('/calendar?month=2026-01');
	await expect(heading(page)).toHaveText('January 2026');
	await expect(page.getByRole('button', { name: 'Previous month' })).toBeDisabled();
	await page.goto('/calendar?month=2041-06');
	await expect(heading(page)).toHaveText('December 2040');
	await expect(page.getByRole('button', { name: 'Next month' })).toBeDisabled();
	expect(errors).toEqual([]);
});

test('Today leads back to this month from any other', async ({ page }) => {
	await page.goto('/calendar?month=2031-04');
	await page.locator('#main').getByRole('link', { name: 'Today', exact: true }).click();
	await expect(page).toHaveURL(/\/calendar$/);
	await expect(heading(page)).toHaveText(monthName(today().slice(0, 7)));
	await expect(page.locator('#main').getByText('This month')).toBeVisible();
});

test("a great day leads to its place in the month, and a day's square opens its page", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/calendar?month=2027-12');
	await page.getByRole('region', { name: "The month's great days" }).getByRole('link', { name: /Immaculate Conception/ }).click();
	await expect(page).toHaveURL(/\/calendar\?date=2027-12-08#day-2027-12-08$/);
	const chosen = dayCell(page, /Wednesday, December 8, 2027/);
	await expect(chosen).toHaveAttribute('aria-current', 'date');
	await expect(chosen).toBeInViewport();

	await chosen.click();
	await expect(page).toHaveURL(/\/\?date=2027-12-08$/);
	await expect(page.locator('h1:visible')).toHaveText('Immaculate Conception of the Blessed Virgin Mary');
});
