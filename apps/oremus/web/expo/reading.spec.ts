import type { Page } from '@playwright/test';
import { button, choose, chooser, expect, fitsAcross, goTo, onComputer, pagesFor, readIn, start, test } from './controls';

const section = (page: Page) => page.getByRole('heading', { level: 2 });
/** The order is in view on a computer, and behind the button that says the place elsewhere. */
async function openPart(page: Page, name: string | RegExp) {
	if (!onComputer(page)) await page.getByRole('button', { name: /^\d+ of \d+: / }).click();
	await page.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
}

for (const width of [390, 820, 1024, 1440]) {
	test(`the Christmas Masses, full order and bilingual text at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/mass?date=2026-12-25&part=5');
		await expect(section(page)).toHaveText('Gospel', start);
		await expect(page.locator('body')).toContainText('In the beginning was the Word');
		await choose(page, 'Which Mass', 'At Midnight');
		await expect(section(page)).toHaveText('Gospel');
		await expect(page.locator('body')).toContainText('there went forth a decree from Caesar Augustus');
		await choose(page, 'Mass text', 'Full Mass');
		await expect(page).toHaveURL(/mass=1.*view=full/);
		await expect(section(page)).toHaveText('Gospel');
		await openPart(page, 'Canon');
		await expect(section(page)).toHaveText('Canon');
		await choose(page, 'Which Mass', 'At Dawn');
		await expect(section(page)).toHaveText('Canon');
		await choose(page, 'Mass text', 'Propers');
		await expect(section(page)).toHaveText('Introit');
		await button(page, 'Next: Collect').click();
		await expect(section(page)).toHaveText('Collect');
		await button(page, 'Previous: Introit').click();
		await choose(page, 'Language', 'Latin');
		await expect(page.locator('body')).toContainText('Lux fulgébit');
		await expect(page.locator('body')).not.toContainText('A light shall shine');
		await choose(page, 'Language', 'Both');
		await pagesFor(page, 'Evening');
		await readIn(page, 'Literata');
		await expect(page.getByText(/Lux fulgébit/).first()).toHaveCSS('font-family', /Literata/);
		await expect(page.locator('body')).toContainText('A light shall shine');
		await page.goto('/mass?date=2026-12-04');
		await expect(page.locator('html')).toHaveClass(/dark/);
		await expect(page.locator('body')).toContainText('In médio Ecclésiæ apéruit os eius');
		await expect(page.locator('body')).toContainText('In the midst of the assembly');
		await fitsAcross(page);
	});

	test(`the Office changes its own title at first Vespers and keeps the chosen section at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/office?date=2026-12-24&hour=invalid&section=9999');
		await expect(section(page)).toHaveText('Start', start);
		await expect(page.locator('body')).toContainText('In Vigilia Nativitatis Domini');
		await choose(page, 'Language', 'Both');
		await expect(page.locator('body')).toContainText('O God, ✠ come to my assistance');
		await expect(page.locator('body')).toContainText('Deus ✠ in adiutórium meum');
		await expect(page.locator('body')).toContainText('Incipit');
		await button(page, 'Next: Psalms').click();
		await expect(section(page)).toHaveText('Psalms');
		await choose(page, 'Hour', 'Vespers');
		await expect(section(page)).toHaveText('Start');
		await expect(page.locator('body')).toContainText('In Nativitate Domini');
		await openPart(page, 'Canticle: Magnificat');
		await expect(page).toHaveURL(/section=8/);
		await page.reload();
		await expect(section(page)).toHaveText('Canticle: Magnificat');
		await button(page, 'Next day').click();
		await expect(page).toHaveURL(/date=2026-12-25.*hour=vespers/);
		await expect(section(page)).toHaveText('Start');
		await fitsAcross(page);
		// Before the first part, and after the last, is the day.
		await page.getByRole('link', { name: 'Back to the day' }).click();
		await expect(page).toHaveURL(/\?date=2026-12-25$/);
	});
}

test('all eight hours and the phone order open at the calendar boundary', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/office?date=2026-01-01');
	await expect(button(page, 'Previous day')).toBeDisabled(start);
	for (const hour of ['Matins', 'Lauds', 'Prime', 'Terce', 'Sext', 'None', 'Vespers', 'Compline']) {
		await choose(page, 'Hour', hour);
		await expect(page.getByRole('heading', { level: 1 })).toContainText(hour);
		await expect(section(page)).toHaveText('Start');
	}
	await openPart(page, /Final Antiphon/);
	await expect(section(page)).toContainText('Final Antiphon');
	await page.getByRole('link', { name: 'Back to the day' }).click();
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
	await expect(section(page)).toHaveText('Not in Oremus yet', start);
	await expect(chooser(page, 'Mass text')).toHaveCount(0);
	await button(page, 'Next day').click();
	await expect(chooser(page, 'Mass text', 'Full Mass')).toBeVisible();
});

test('unavailable books offer alternatives and recover after a retry', async ({ page }) => {
	await page.route('**/content/full-mass/index.json', route => route.fulfill({ json: {} }));
	await page.goto('/mass?date=2026-12-04&view=full');
	await expect(section(page)).toHaveText('Full Mass unavailable', start);
	await choose(page, 'Mass text', 'Propers');
	await expect(section(page)).toHaveText('Introit');
	await page.route('**/content/office/2026-12.json', route => route.fulfill({ json: {} }), { times: 1 });
	await page.goto('/office?date=2026-12-04');
	await expect(section(page)).toHaveText('Divine Office unavailable');
	await button(page, 'Try again').click();
	await expect(section(page)).toHaveText('Start');
});

test('the whole order of the Mass, the Office and the Rosary is in view on a small computer', async ({ page }) => {
	for (const width of [1024, 1280]) {
		await page.setViewportSize({ width, height: 720 });
		for (const [address, label] of [
			['/mass?date=2026-12-25&view=full', 'The order of the Mass'], ['/mass?date=2026-12-16', 'The order of the Mass'],
			['/office?date=2026-12-24&hour=matins', 'The order of the Office'], ['/office?date=2026-12-24&hour=vespers', 'The order of the Office'], ['/rosary?date=2026-10-07', 'The order of the Rosary']
		]) {
			await page.goto(address);
			const parts = page.getByRole('navigation', { name: label }).getByRole('button');
			await expect(parts.first()).toBeVisible(start);
			for (const part of await parts.all()) await expect(part, `${address} at ${width}px`).toBeInViewport({ ratio: 1 });
			await expect(page.getByRole('navigation', { name: label }).locator('[aria-current=step]')).toHaveCount(1);
		}
	}
});

test('a long order keeps the open part in view as the reader advances', async ({ page }) => {
	await page.setViewportSize({ width: 1024, height: 560 });
	await page.goto('/mass?date=2026-12-25&view=full&part=8');
	await button(page, 'Next: Creed').click(start);
	await expect(button(page, 'Creed')).toBeInViewport({ ratio: 1 });
	await expect(button(page, 'Creed')).toHaveAttribute('aria-current', 'step');
});

test('the menu opens both books on the pinned day and returns to the same date', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/?date=2026-12-24');
	for (const [label, path] of [['Mass', 'mass'], ['Office', 'office']]) {
		await goTo(page, label);
		await expect(page).toHaveURL(new RegExp('/' + path + '\\?date=2026-12-24$'));
		await expect(section(page)).toBeVisible();
		await page.getByRole('link', { name: 'Back to the day' }).click();
		await expect(page).toHaveURL(/\/\?date=2026-12-24$/);
	}
});
