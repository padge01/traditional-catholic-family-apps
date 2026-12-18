import { expect, test, type Page } from '@playwright/test';

function watchErrors(page: Page) {
	const errors: string[] = [];
	page.on('pageerror', error => errors.push(error.message));
	page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
	return errors;
}

for (const width of [390, 1024, 1440]) {
	test(`Calendar at ${width}px shows the Ordo and opens the chosen date`, async ({ page }) => {
		const errors = watchErrors(page);
		const button = (name: string) => page.getByRole('button', { name, exact: true });
		const day = (n: number) => page.getByRole('link', { name: new RegExp('December ' + n + ', 2026') });
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/calendar?date=2026-12-05');
		await expect(page.getByRole('heading', { name: 'December 2026' })).toBeVisible({ timeout: 25000 });
		await expect(page.locator('#main').getByRole('link')).toHaveCount(31);
		await expect(day(5)).toHaveAttribute('aria-current', 'date');
		await expect(day(5)).toContainText('Violet');
		await expect(day(8)).toContainText('Immaculate Conception of the Blessed Virgin Mary');
		await expect(day(8)).toContainText('White');
		await expect(day(8)).toContainText('First class');
		await expect(day(8)).toContainText('Holy day');
		await expect(day(7)).toContainText('Fast & Abstinence');
		await expect(day(4)).toContainText('Abstinence');

		const [first, sixth, eighth] = await Promise.all([1, 6, 8].map(n => day(n).boundingBox()));
		expect(first!.height).toBeGreaterThanOrEqual(44);
		expect(eighth!.x).toBeCloseTo(first!.x, 0);
		expect(eighth!.y).toBeGreaterThan(first!.y);
		if (width === 390) expect(first!.width).toBeGreaterThan(300);
		else {
			expect(sixth!.x).toBeLessThan(first!.x);
			expect(sixth!.y).toBeCloseTo(eighth!.y, 0);
		}

		await button('Evening').click();
		await button('Literata reading font').click();
		await expect(day(8).getByText('First class')).toHaveCSS('font-family', /Literata/);
		await button('The month’s great days').click();
		const dialog = page.getByRole('dialog', { name: 'Great days' });
		await expect(dialog.getByRole('link', { name: /Nativity/ })).toHaveAttribute('href', '/?date=2026-12-25');
		await dialog.getByRole('button', { name: 'Close' }).click();
		await button('Next month').click();
		await expect(page.getByRole('heading')).toHaveText('January 2027');
		await expect(page).toHaveURL(/month=2027-01/);
		await button('Previous month').click();
		await expect(day(5)).toHaveAttribute('aria-current', 'date');
		await day(8).click();
		await expect(page).toHaveURL(/\/\?date=2026-12-08$/);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Immaculate Conception of the Blessed Virgin Mary');
		expect(errors).toEqual([]);
	});

	test(`Jesse Tree at ${width}px keeps the date while reading and viewing the paintings`, async ({ page }) => {
		const errors = watchErrors(page);
		const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true });
		const heading = page.getByRole('heading', { level: 1 });
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/jesse-tree?date=2026-12-17');
		await expect(heading).toHaveText('Isaiah Promises Emmanuel', { timeout: 25000 });
		await expect(page.getByText('Isaias 7:14')).toBeVisible();
		const painting = button(/see it full screen/);
		const image = painting.locator('img');
		await expect(image).toHaveAttribute('src', /jesse-tree\/17-isaiah.jpg$/);
		await expect.poll(() => image.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
		await button('Literata reading font').click();
		await expect(page.getByText(/Therefore the Lord himself/)).toHaveCSS('font-family', /Literata/);
		await button('Evening').click();
		await painting.click();
		const art = page.getByRole('dialog', { name: 'Isaiah Promises Emmanuel' });
		await expect(art).toContainText('Michelangelo');
		await expect(art).toContainText('Look closely');
		await page.keyboard.press('Escape');
		await expect(art).toHaveCount(0);
		await button(/Next: Day 18/).click();
		await expect(heading).toHaveText('Jonah & the Great Fish');
		await expect(page).toHaveURL(/date=2026-12-17&day=18$/);
		await button(/Previous: Day 17/).click();
		await expect(page).toHaveURL(/\?date=2026-12-17$/);
		// On a phone the 25 days open in a sheet; on a computer they sit under the painting.
		if (width === 390) await button(/Day 17 of 25/).click();
		const days = width === 390 ? page.getByRole('dialog', { name: 'The Jesse Tree' }) : page.getByRole('navigation', { name: 'All 25 days' });
		await expect(days.getByRole('button', { name: /^\d+ / })).toHaveCount(25);
		await expect(days.getByRole('button', { name: /Isaiah/ })).toHaveAttribute('aria-current', 'step');
		await days.getByRole('button', { name: /Nativity/ }).click();
		if (width === 390) await expect(days).toHaveCount(0);
		await expect(heading).toContainText('The Nativity');
		await button('Finish').click();
		await expect(page).toHaveURL(/\/\?date=2026-12-17$/);
		expect(errors).toEqual([]);
	});
}

test('Calendar stops at the bundled months and keeps the original date when going back', async ({ page }) => {
	await page.goto('/calendar?date=2026-01-01');
	await expect(page.getByRole('button', { name: 'Previous month' })).toBeDisabled({ timeout: 25000 });
	await page.goto('/calendar?month=2041-02&date=2026-12-04');
	await expect(page.getByRole('heading')).toHaveText('December 2040');
	await expect(page.getByRole('button', { name: 'Next month' })).toBeDisabled();
	await page.getByRole('button', { name: 'Back to Today' }).click();
	await expect(page).toHaveURL(/\/\?date=2026-12-04$/);
});

test('Jesse Tree falls back outside December and accepts an explicit day', async ({ page }) => {
	await page.goto('/jesse-tree?date=2027-02-01&day=26');
	await expect(page.getByRole('heading')).toContainText('Creation', { timeout: 25000 });
	await page.goto('/jesse-tree?date=2027-02-01&day=4');
	await expect(page.getByRole('heading')).toHaveText('Abraham Counts the Stars');
});

test('Today opens the calendar and the Jesse Tree on the selected feast', async ({ page }) => {
	const errors = watchErrors(page);
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/?date=2026-12-04');
	await page.getByRole('button', { name: 'More sections' }).click({ timeout: 25000 });
	await page.getByRole('link', { name: 'Calendar' }).click();
	await expect(page).toHaveURL(/\/calendar\?date=2026-12-04$/);
	await page.getByRole('button', { name: /great days/ }).click();
	await page.getByRole('dialog').getByRole('link', { name: /Nativity/ }).click();
	await expect(page).toHaveURL(/\/\?date=2026-12-25$/);
	await page.getByRole('link', { name: /Jesse Tree/ }).click();
	await expect(page.getByRole('heading')).toContainText('The Nativity');
	await page.getByRole('button', { name: /Previous: Day 24/ }).click();
	await page.getByRole('button', { name: 'Back to Today' }).click();
	await expect(page).toHaveURL(/\/\?date=2026-12-25$/);
	expect(errors).toEqual([]);
});
