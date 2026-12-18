import { button, choose, expect, goTo, main, pagesFor, readIn, test } from './controls';

for (const width of [390, 820, 1024, 1440]) {
	test(`Prayers at ${width}px includes every category, initial, language and the seasonal bells`, async ({ page }) => {
		const link = (name: string) => page.getByRole('link', { name, exact: true });
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/?date=2026-12-17');
		await goTo(page, 'Prayers');
		await expect(main(page).getByRole('link')).toHaveCount(20);
		for (const name of ['All', 'Daily & Family', 'Marian', 'Eucharistic', 'Saints & Devotions']) {
			await expect(button(page, name)).toBeInViewport({ ratio: 1 });
		}
		await button(page, 'Gaeilge').click();
		await readIn(page, 'Literata');
		await link('Our Father').click();
		await expect(page.locator('img[src$="initials/A-acute.png"]')).toBeVisible();
		await expect(page.getByText(/nAthair atá ar neamh/).first()).toHaveCSS('font-family', /Literata/);
		await button(page, 'Previous: Hail Mary').click();
		await expect(page.locator('img[src$="initials/S-apostrophe.png"]')).toBeVisible();
		await choose(page, 'Prayer language', 'Latin');
		await expect(page.locator('body')).toContainText('Ave María');
		await button(page, 'All prayers').click();
		await button(page, 'Marian').click();
		await expect(main(page).getByRole('link')).toHaveCount(6);
		await pagesFor(page, 'Evening');
		await link('The Angelus').click();
		await button(page, 'Ring the bells').click();
		await expect(button(page, 'Stop the bells')).toBeVisible();
		await button(page, 'Stop the bells').click();
		await expect(button(page, 'Ring the bells')).toBeVisible();
		await button(page, 'All prayers').click();
		await expect(main(page).getByRole('link')).toHaveCount(6);
		await goTo(page, 'Today');
		await expect(page).toHaveURL(/\?date=2026-12-17$/);
		await page.goto('/prayers?date=2026-04-06&id=angelus');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Regina Caeli');
		await expect(page.locator('body')).toContainText('Queen of Heaven, rejoice');
		await expect(button(page, 'Ring the bells')).toBeVisible();
	});
}
