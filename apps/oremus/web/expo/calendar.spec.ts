import { button, expect, goTo, main, onComputer, onPhone, openMenu, pagesFor, readIn, start, test } from './controls';

for (const width of [390, 820, 1024, 1440]) {
	test(`Calendar at ${width}px shows the Ordo and opens the chosen date`, async ({ page }) => {
		const day = (n: number) => page.getByRole('link', { name: new RegExp('December ' + n + ', 2026') });
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/calendar?date=2026-12-05');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('December 2026', start);
		await expect(page.getByRole('link', { name: /December \d+, 2026/ })).toHaveCount(31);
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
		if (!onComputer(page)) expect(first!.width).toBeGreaterThan(300);
		else {
			expect(sixth!.x).toBeLessThan(first!.x);
			expect(sixth!.y).toBeCloseTo(eighth!.y, 0);
		}

		await pagesFor(page, 'Evening');
		await readIn(page, 'Literata');
		await expect(day(8).getByText('First class')).toHaveCSS('font-family', /Literata/);
		// The great days stand in view on every screen.
		const great = page.getByRole('region', { name: 'Great days' });
		await expect(great.getByRole('link', { name: /^8 Immaculate Conception/ }).first()).toBeInViewport();
		await expect(great.getByRole('link', { name: /Nativity/ }).first()).toHaveAttribute('href', '/?date=2026-12-25');
		await button(page, 'Next month').click();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('January 2027');
		await expect(page).toHaveURL(/month=2027-01/);
		await button(page, 'Previous month').click();
		await expect(day(5)).toHaveAttribute('aria-current', 'date');
		await day(8).click();
		await expect(page).toHaveURL(/\/\?date=2026-12-08$/);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Immaculate Conception of the Blessed Virgin Mary');
	});

	test(`Jesse Tree at ${width}px keeps the date while reading and viewing the paintings`, async ({ page }) => {
		const named = (name: RegExp) => page.getByRole('button', { name });
		const heading = page.getByRole('heading', { level: 1 });
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/jesse-tree?date=2026-12-17');
		await expect(heading).toHaveText('Isaiah Promises Emmanuel', start);
		await expect(page.getByText('Isaias 7:14')).toBeVisible();
		const painting = named(/see it full screen/);
		const image = painting.locator('img');
		await expect(image).toHaveAttribute('src', /jesse-tree\/17-isaiah.jpg$/);
		await expect.poll(() => image.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
		await readIn(page, 'Literata');
		await expect(page.getByText(/Therefore the Lord himself/)).toHaveCSS('font-family', /Literata/);
		await pagesFor(page, 'Evening');
		await painting.click();
		const art = page.getByRole('dialog', { name: /Michelangelo|Isaiah|Isaias/ });
		await expect(art).toContainText('Michelangelo');
		await expect(art).toContainText('Look closely');
		await page.keyboard.press('Escape');
		await expect(art).toHaveCount(0);
		await named(/^Next: Day 18/).click();
		await expect(heading).toHaveText('Jonah & the Great Fish');
		await expect(page).toHaveURL(/date=2026-12-17&day=18$/);
		await named(/^Previous: Day 17/).click();
		await expect(page).toHaveURL(/\?date=2026-12-17$/);
		// Every screen lists the days by title behind the button; a computer has them by number under the painting too.
		await named(/^Day 17 of 25/).click();
		const titles = page.getByRole('dialog', { name: 'The Jesse Tree' });
		await expect(titles.getByRole('button', { name: /^\d+ · / })).toHaveCount(25);
		await expect(titles.getByRole('button', { name: /Isaiah/ })).toHaveAttribute('aria-current', 'step');
		await titles.getByRole('button', { name: /Nativity/ }).click();
		await expect(titles).toHaveCount(0);
		await expect(heading).toContainText('The Nativity');
		await page.getByRole('link', { name: 'Back to the day' }).click();
		await expect(page).toHaveURL(/\/\?date=2026-12-17$/);
	});
}

test('on a computer the 25 days of the Jesse Tree stay in view under the painting, the open day marked', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 720 });
	await page.goto('/jesse-tree?date=2026-12-04');
	const days = page.getByRole('navigation', { name: 'All 25 days' });
	await expect(days.getByRole('button')).toHaveCount(25, start);
	await expect(days.locator('[aria-current=step]')).toHaveAccessibleName('Day 4, Abraham Counts the Stars');
	const painting = (await page.getByRole('button', { name: /see it full screen/ }).boundingBox())!;
	expect((await days.boundingBox())!.y).toBeGreaterThanOrEqual(painting.y + painting.height);
	for (const day of await days.getByRole('button').all()) await expect(day).toBeInViewport({ ratio: 1 });
	await days.getByRole('button', { name: /The Nativity/ }).click();
	await expect(page).toHaveURL(/date=2026-12-04&day=25$/);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('The Nativity');
	await expect(days.locator('[aria-current=step]')).toHaveText('25');
});

test('Calendar stops at the bundled months and keeps the original date when going back', async ({ page }) => {
	await page.goto('/calendar?date=2026-01-01');
	await expect(button(page, 'Previous month')).toBeDisabled(start);
	await page.goto('/calendar?month=2041-02&date=2026-12-04');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('December 2040');
	await expect(button(page, 'Next month')).toBeDisabled();
	await goTo(page, 'Today');
	await expect(page).toHaveURL(/\/\?date=2026-12-04$/);
});

test('the calendar opens at its top, its month and great days first', async ({ page }) => {
	for (const width of [390, 1440]) {
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/calendar?date=2027-12-25');
		await expect(page.getByRole('link', { name: /December 25, 2027/ })).toHaveAttribute('aria-current', 'date', start);
		await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
		expect(await main(page).evaluate(el => el.scrollTop)).toBe(0);
		await button(page, 'Next month').click();
		await expect(page.getByRole('link', { name: /January 1, 2028/ })).toBeAttached();
		expect(await main(page).evaluate(el => el.scrollTop)).toBe(0);
	}
});

test('Jesse Tree falls back outside December and accepts an explicit day', async ({ page }) => {
	await page.goto('/jesse-tree?date=2027-02-01&day=26');
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Creation', start);
	await page.goto('/jesse-tree?date=2027-02-01&day=4');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Abraham Counts the Stars');
});

test('Today opens the calendar and the Jesse Tree on the selected feast', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/?date=2026-12-04');
	await goTo(page, 'Calendar');
	await expect(page).toHaveURL(/\/calendar\?date=2026-12-04$/);
	await page.getByRole('region', { name: 'Great days' }).getByRole('link', { name: /Nativity/ }).first().click();
	await expect(page).toHaveURL(/\/\?date=2026-12-25$/);
	await page.getByRole('link', { name: /Jesse Tree/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('The Nativity');
	await page.getByRole('button', { name: /^Previous: Day 24/ }).click();
	expect(onPhone(page)).toBe(true);
	await (await openMenu(page)).getByRole('link', { name: 'Today', exact: true }).click();
	await expect(page).toHaveURL(/\/\?date=2026-12-25$/);
});
