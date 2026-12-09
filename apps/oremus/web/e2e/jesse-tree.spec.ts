import { expect, test, type Page } from '@playwright/test';

// Friday 4 December 2026: the fourth day of the Jesse Tree.
const DEC_4 = '/jesse-tree?date=2026-12-04';

/** Console errors and uncaught errors, gathered for the whole test. */
function errorsOn(page: Page) {
	const errors: string[] = [];
	page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
	page.on('pageerror', (e) => errors.push(String(e)));
	return errors;
}

/** The day's painting as drawn on this screen (the computer's column, or the phone's inline one). */
const painting = (page: Page) => page.getByRole('button', { name: /see it full screen/ }).filter({ visible: true }).locator('img');

for (const width of [390, 1440])
	for (const scheme of ['light', 'dark'] as const)
		test(`day 4 opens with its painting and text at ${width}px, ${scheme}, with nothing off the side`, async ({ page }) => {
			const errors = errorsOn(page);
			await page.emulateMedia({ colorScheme: scheme });
			await page.setViewportSize({ width, height: 900 });
			await page.goto(DEC_4);
			const main = page.locator('#main');
			await expect(main.getByRole('heading', { level: 2, name: 'Abraham Counts the Stars' })).toBeVisible();
			await expect(main.getByText('The Jesse Tree · December 4')).toBeVisible();
			await expect(main).toContainText('Genesis 15:5');
			await expect(main).toContainText('Look up to heaven and number the stars');
			await expect(main).toContainText('Look closely:');
			await expect(page.locator('html')).toHaveClass(scheme === 'dark' ? /\bdark\b/ : /^(?!.*\bdark\b)/);

			const img = painting(page);
			await expect(img).toHaveCount(1);
			await expect(img).toHaveAttribute('src', /media\/jesse-tree\/04-abraham\.jpg$/);
			await expect(img).toHaveJSProperty('complete', true);
			expect(await img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1124);

			// Nothing in the page runs past the screen's edge.
			const past = await main.evaluate((m) => {
				const w = document.documentElement.clientWidth;
				return [...m.querySelectorAll('*')].filter((el) => el.checkVisibility() && el.getBoundingClientRect().right > w + 0.5).map((el) => el.outerHTML.slice(0, 80));
			});
			expect(past).toEqual([]);
			expect(errors).toEqual([]);
		});

test('the painting holds its shape before it loads, so nothing moves', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	// Hold the painting back, and measure its frame while it is still on its way.
	await page.route('**/media/jesse-tree/04-abraham.jpg', () => {});
	await page.goto(DEC_4);
	const img = page.getByRole('button', { name: /see it full screen/ }).filter({ visible: true }).locator('img');
	const box = (await img.boundingBox())!;
	expect(Math.abs(box.width / box.height - 1124 / 911)).toBeLessThan(0.02);
});

test('Next steps to day 5 and Previous comes back, keeping the date', async ({ page }) => {
	const errors = errorsOn(page);
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto(DEC_4);
	await page.getByRole('button', { name: /Next: Day 5/ }).click();
	await expect(page).toHaveURL(/\/jesse-tree\?date=2026-12-04&day=5$/);
	await expect(page.getByRole('heading', { level: 2, name: 'God Provides the Ram for Isaac' })).toBeVisible();
	await expect(painting(page)).toHaveAttribute('alt', 'God Provides the Ram for Isaac');
	await expect(painting(page)).toHaveJSProperty('complete', true);

	// Back to the date's own day, which needs no ?day= in the address.
	await page.getByRole('button', { name: /Previous: Day 4/ }).click();
	await expect(page).toHaveURL(/\/jesse-tree\?date=2026-12-04$/);
	await expect(page.getByRole('heading', { level: 2, name: 'Abraham Counts the Stars' })).toBeVisible();
	expect(errors).toEqual([]);
});

test('on a computer the 25 days sit under the painting, the day marked with an arrow', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto(DEC_4);
	const days = page.getByRole('navigation', { name: 'All 25 days' });
	await expect(days.getByRole('button')).toHaveCount(25);
	const current = days.locator('[aria-current="step"]');
	await expect(current).toContainText('Abraham Counts the Stars');
	await expect(current.locator('svg')).toHaveCount(1);

	await days.getByRole('button', { name: /Jonah & the Great Fish/ }).click();
	await expect(page).toHaveURL(/\/jesse-tree\?date=2026-12-04&day=18$/);
	await expect(page.getByRole('heading', { level: 2, name: 'Jonah & the Great Fish' })).toBeVisible();
	await expect(days.locator('[aria-current="step"]')).toContainText('Jonah & the Great Fish');
	await expect(painting(page)).toHaveJSProperty('complete', true);
});

test('on a phone the day button opens all 25 days in a sheet', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto(DEC_4);
	await page.getByRole('button', { name: /Day 4 of 25/ }).click();
	const sheet = page.getByRole('dialog');
	await expect(sheet.getByRole('button', { name: /Abraham Counts the Stars/ })).toHaveAttribute('aria-current', 'step');
	await sheet.getByRole('button', { name: /The Nativity/ }).click();
	await expect(sheet).toHaveCount(0);
	await expect(page).toHaveURL(/\/jesse-tree\?date=2026-12-04&day=25$/);
	await expect(page.getByRole('heading', { level: 2, name: /The Nativity/ })).toBeVisible();
	// The last day ends on the way back to the day.
	await expect(page.getByRole('link', { name: 'Back to the day' })).toHaveAttribute('href', '/?date=2026-12-04');
	expect(await page.evaluate(() => document.getElementById('page')!.scrollWidth - document.getElementById('page')!.clientWidth)).toBeLessThanOrEqual(1);
});

test('pressing the painting opens it full screen', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto(DEC_4);
	await page.getByRole('button', { name: /see it full screen/ }).filter({ visible: true }).click();
	const dialog = page.getByRole('dialog', { name: 'Abraham Counts the Stars' });
	await expect(dialog).toBeVisible();
	await expect(dialog).toContainText('Julius Schnorr von Carolsfeld');
	await dialog.getByRole('button', { name: 'Close' }).click();
	await expect(dialog).toHaveCount(0);
});

test('without a ?day=, a day outside December 1 to 25 opens on the first', async ({ page }) => {
	await page.goto('/jesse-tree?date=2026-11-04');
	await expect(page.getByRole('heading', { level: 2, name: /Creation/ })).toBeVisible();
});

test('Today leads to the Jesse Tree from December 1 to 25, and not otherwise', async ({ page }) => {
	await page.goto('/?date=2026-12-04');
	await page.getByRole('link', { name: /Jesse Tree · Day 4: Abraham Counts the Stars/ }).click();
	await expect(page).toHaveURL(/\/jesse-tree\?date=2026-12-04$/);
	await expect(page.getByRole('heading', { level: 2, name: 'Abraham Counts the Stars' })).toBeVisible();

	await page.goto('/?date=2026-12-26');
	await expect(page.getByRole('tab', { name: 'Story' })).toBeVisible();
	await expect(page.getByRole('link', { name: /Jesse Tree/ })).toHaveCount(0);
});
