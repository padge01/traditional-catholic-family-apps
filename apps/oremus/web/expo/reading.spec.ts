import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const section = (page: Page) => page.getByRole('heading', { level: 2 });

const errors = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => {
	const found: string[] = [];
	errors.set(page, found);
	page.on('pageerror', error => found.push(error.message));
	page.on('console', msg => { if (msg.type() === 'error') found.push(msg.text()); });
});
test.afterEach(({ page }) => {
	expect(errors.get(page)).toEqual([]);
});

for (const width of [390, 1024, 1440]) {
	test(`the Christmas Masses, full order and bilingual text at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/mass?date=2026-12-25&part=5');
		await expect(section(page)).toHaveText('Gospel', { timeout: 25000 });
		await expect(page.locator('body')).toContainText('In the beginning was the Word');
		await button(page, 'At Midnight').click();
		await expect(section(page)).toHaveText('Gospel');
		await expect(page.locator('body')).toContainText('there went forth a decree from Caesar Augustus');
		await button(page, 'Full Mass').click();
		await expect(page).toHaveURL(/mass=1.*view=full/);
		await expect(section(page)).toHaveText('Gospel');
		if (width < 950) await page.getByRole('button', { name: /^\d+ of \d+ / }).click();
		await button(page, 'Canon').click();
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(section(page)).toHaveText('Canon');
		await button(page, 'At Dawn').click();
		await expect(section(page)).toHaveText('Canon');
		await button(page, 'Propers').click();
		await expect(section(page)).toHaveText('Introit');
		await button(page, 'Next: Collect').click();
		await expect(section(page)).toHaveText('Collect');
		await button(page, 'Previous: Introit').click();
		await button(page, 'Latin').click();
		await expect(page.locator('body')).toContainText('Lux fulgébit');
		await expect(page.locator('body')).not.toContainText('A light shall shine');
		await button(page, 'Both').click();
		await button(page, 'Evening').click();
		await button(page, 'Literata reading font').click();
		await expect(page.getByText(/Lux fulgébit/).first()).toHaveCSS('font-family', /Literata/);
		await expect(page.locator('body')).toContainText('A light shall shine');
		await page.goto('/mass?date=2026-12-04');
		await expect(button(page, 'Day')).toBeVisible();
		await expect(page.locator('body')).toContainText('In médio Ecclésiæ apéruit os eius');
		await expect(page.locator('body')).toContainText('In the midst of the assembly');
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
	});

	test(`the Office changes its own title at first Vespers and keeps the chosen section at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/office?date=2026-12-24&hour=invalid&section=9999');
		await expect(section(page)).toHaveText('Start', { timeout: 25000 });
		await expect(page.locator('body')).toContainText('In Vigilia Nativitatis Domini');
		await button(page, 'Both').click();
		await expect(page.locator('body')).toContainText('O God, ✠ come to my assistance');
		await expect(page.locator('body')).toContainText('Deus ✠ in adiutórium meum');
		await expect(page.locator('body')).toContainText('Incipit');
		await button(page, 'Next: Psalms').click();
		await expect(section(page)).toHaveText('Psalms');
		await button(page, 'Vespers').click();
		await expect(section(page)).toHaveText('Start');
		await expect(page.locator('body')).toContainText('In Nativitate Domini');
		await button(page, 'Evening').click();
		if (width < 950) await button(page, '1 of 10 Start').click();
		await button(page, 'Canticle: Magnificat').click();
		await expect(page).toHaveURL(/section=8/);
		await page.reload();
		await expect(section(page)).toHaveText('Canticle: Magnificat');
		await expect(button(page, 'Day')).toBeVisible();
		await button(page, 'Next day').click();
		await expect(page).toHaveURL(/date=2026-12-25.*hour=vespers/);
		await expect(section(page)).toHaveText('Start');
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
		await button(page, 'Back to Today').click();
		await expect(page).toHaveURL(/\?date=2026-12-25$/);
	});
}

test('all eight hours and the phone order open at the calendar boundary', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/office?date=2026-01-01');
	await expect(button(page, 'Previous day')).toBeDisabled();
	for (const hour of ['Matins', 'Lauds', 'Prime', 'Terce', 'Sext', 'None', 'Vespers', 'Compline']) {
		await button(page, hour).click();
		await expect(page.getByRole('heading', { level: 1 })).toContainText(hour);
		await expect(section(page)).toHaveText('Start');
	}
	await page.getByRole('button', { name: /^1 of \d+ Start/ }).click();
	await page.getByRole('dialog').getByRole('button', { name: /Final Antiphon/ }).click();
	await expect(section(page)).toContainText('Final Antiphon');
	await button(page, 'Back to the day').click();
	await expect(page).toHaveURL(/\?date=2026-01-01$/);
	await page.goto('/mass?date=2040-12-31&part=9999&mass=invalid');
	await expect(button(page, 'Next day')).toBeDisabled();
	await expect(section(page)).toHaveText('Introit');
});

test('an unlinked day leaves the Mass out, even with a full Mass deep link', async ({ page }) => {
	await page.route('**/content/calendar/2026.json', async route => {
		const year = await (await route.fetch()).json();
		delete year.days[0].mass;
		await route.fulfill({ json: year });
	});
	await page.goto('/mass?date=2026-01-01&view=full');
	await expect(section(page)).toHaveText('Not in Oremus yet');
	await expect(button(page, 'Full Mass')).toHaveCount(0);
	await button(page, 'Next day').click();
	await expect(button(page, 'Full Mass')).toBeVisible();
});

test('unavailable books offer alternatives and recover after a retry', async ({ page }) => {
	await page.route('**/content/full-mass/index.json', route => route.fulfill({ json: {} }));
	await page.goto('/mass?date=2026-12-04&view=full');
	await expect(section(page)).toHaveText('Full Mass unavailable');
	await button(page, 'Propers').click();
	await expect(section(page)).toHaveText('Introit');
	await page.route('**/content/office/2026-12.json', route => route.fulfill({ json: {} }), { times: 1 });
	await page.goto('/office?date=2026-12-04');
	await expect(section(page)).toHaveText('Divine Office unavailable');
	await button(page, 'Try again').click();
	await expect(section(page)).toHaveText('Start');
});

test('a long Mass keeps the current part in view as the reader advances', async ({ page }) => {
	await page.setViewportSize({ width: 1024, height: 700 });
	await page.goto('/mass?date=2026-12-25&view=full&part=8');
	await button(page, 'Next: Creed').click();
	await expect(button(page, 'Creed')).toBeInViewport({ ratio: 1 });
	await expect(button(page, 'Creed')).toHaveAttribute('aria-current', 'step');
});

test('Today opens both books on the pinned day and returns to the same date', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/?date=2026-12-24');
	for (const [label, path] of [['Mass', 'mass'], ['Divine Office', 'office']]) {
		await button(page, 'More sections').click();
		const link = page.getByRole('link', { name: label, exact: true });
		await expect(link).toHaveAttribute('href', '/' + path + '?date=2026-12-24');
		await link.click();
		await expect(section(page)).toBeVisible();
		await button(page, 'Back to Today').click();
		await expect(page).toHaveURL(/\?date=2026-12-24$/);
	}
});
