import { button, expect, fitsAcross, onComputer, onPhone, pagesFor, readIn, start, test } from './controls';

for (const width of [390, 820, 1024, 1440]) {
	test(`Today at ${width}px keeps the reading font and evening pages`, async ({ page }) => {
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/?date=2026-12-17');
		const story = page.getByText(/t\. Paul says/).first();
		const heading = page.getByRole('heading', { level: 1 });
		await expect(story).toHaveCSS('font-family', /Alagard/, start);
		await expect(story).toContainText('St. Paul says');
		const art = page.getByRole('img', { name: 'The Spirit of God Moving upon the Waters' });
		await expect(art).toBeVisible();
		if (onPhone(page)) await expect(page.getByRole('group', { name: 'Reading' })).toBeInViewport({ ratio: 1 });
		const before = await art.boundingBox();
		await readIn(page, 'Literata');
		await expect(story).toHaveCSS('font-family', /Literata/);
		await expect(heading).toHaveCSS('font-family', /Jacquard/);
		expect(await art.boundingBox()).toEqual(before);
		await pagesFor(page, 'Evening');
		await page.reload();
		await expect(page.locator('html')).toHaveClass(/dark/);
		await expect(story).toHaveCSS('font-family', /Literata/);
		await button(page, 'Next day').click();
		await expect(heading).toHaveText('Ember Friday of Advent');
		await button(page, 'Gospel').click();
		await expect(page.getByText('The Collect of the day')).toBeVisible();
		await expect(page.getByText(/Mary arose and went/).first()).toHaveCSS('font-family', /Literata/);
		await readIn(page, 'Original');
		await expect(page.getByText(/Mary arose and went/).first()).toHaveCSS('font-family', /Alagard/);
		await fitsAcross(page);
	});
}

for (const width of [320, 390, 820, 1024, 1440]) {
	test(`the arrows hold still and the date opens a month to choose from at ${width}px`, async ({ page }) => {
		await page.clock.setFixedTime(new Date(2026, 8, 30, 12));
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/');
		const day = (name: string) => page.getByRole('button', { name: name + ': choose a day' });
		// The longest date of the year: a Wednesday in September.
		await expect(day('Wednesday, September 30, 2026')).toBeVisible(start);
		const arrows = () => Promise.all(['Previous day', 'Next day'].map(name => button(page, name).boundingBox()));
		const before = await arrows();
		await button(page, 'Previous day').click();
		await expect(day('Tuesday, September 29, 2026')).toBeVisible();
		// The keyboard stays on the arrow while the day changes.
		await expect(button(page, 'Previous day')).toBeFocused();
		expect(await arrows()).toEqual(before);

		const picker = page.getByRole('group', { name: 'Choose a day' });
		await day('Tuesday, September 29, 2026').click();
		await expect(button(page, 'Tuesday, September 29, 2026, open now')).toHaveAttribute('aria-current', 'date');
		await expect(picker.getByRole('button', { name: 'Today, Wednesday, September 30, 2026' })).toBeVisible();
		await fitsAcross(page, 'with the month open');
		await picker.getByRole('button', { name: 'Next month' }).click();
		await picker.getByRole('button', { name: 'Next year' }).click();
		await picker.getByRole('button', { name: 'Friday, October 1, 2027' }).click();
		await expect(picker).toHaveCount(0);
		await expect(page).toHaveURL(/\?date=2027-10-01$/);
		await expect(day('Friday, October 1, 2027')).toBeVisible();
		expect(await arrows()).toEqual(before);

		await day('Friday, October 1, 2027').click();
		await picker.getByRole('button', { name: 'Go to today' }).click();
		await expect(day('Wednesday, September 30, 2026')).toBeVisible();
		await expect(page).not.toHaveURL(/date=/);
	});
}

test('Tomorrow names the next feast with its colour and class, and opens it', async ({ page }) => {
	for (const [width, height] of [[390, 844], [820, 1180], [1280, 720]]) {
		await page.setViewportSize({ width, height });
		await page.goto('/?date=2026-12-07');
		const tomorrow = page.getByRole('link', { name: /^Tomorrow/ });
		await expect(tomorrow).toContainText('White · First class', start);
		await expect(tomorrow).toContainText('Immaculate Conception');
		// A computer keeps it at the foot, always in view.
		if (onComputer(page)) await expect(tomorrow).toBeInViewport({ ratio: 1 });
		await tomorrow.click();
		await expect(page).toHaveURL(/\?date=2026-12-08$/);
		await expect(page.getByRole('heading', { level: 1 })).toContainText('Immaculate Conception');
	}
});

test('the ← and → keys turn the day on a computer, and leave sliders and choices alone', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/?date=2026-12-08');
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Immaculate Conception', start);
	await page.keyboard.press('ArrowRight');
	await expect(page).toHaveURL(/date=2026-12-09$/);
	await page.keyboard.press('ArrowLeft');
	await expect(page).toHaveURL(/date=2026-12-08$/);
	await button(page, 'Story').focus();
	await page.keyboard.press('ArrowRight');
	await button(page, 'Sacred chant and polyphony').click();
	await page.getByRole('slider', { name: 'Chant volume' }).press('ArrowRight');
	await expect(page).toHaveURL(/date=2026-12-08$/);
	expect(onPhone(page)).toBe(false);
});
