import { expect, test, type Page } from '@playwright/test';

const SECTIONS = ['rosary', 'mass', 'office', 'prayers', 'calendar', 'jesse-tree', 'about'];
const main = (page: Page) => page.locator('#main');
const top = (page: Page) => main(page).evaluate(el => el.scrollTop);

function watchErrors(page: Page) {
	const errors: string[] = [];
	page.on('pageerror', error => errors.push(error.message));
	page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
	return errors;
}

for (const width of [320, 390, 1024, 1440]) {
	test(`every section names the day, with its colour in words, at ${width}px`, async ({ page }) => {
		test.slow();
		const errors = watchErrors(page);
		await page.setViewportSize({ width, height: 844 });
		// The longest name, an ordinary weekday, and a short one.
		for (const [date, feast, colour, season] of [
			['2026-07-28', 'Sts. Nazarius and Celsus', 'Red', 'Third class · '], ['2026-12-10', 'Thursday after the Second Sunday of Advent', 'Violet', 'Third class · Advent'],
			['2026-12-11', 'St. Damasus', 'White', 'Third class · Friday after the Second Sunday of Advent']
		] as const) {
			for (const section of SECTIONS) {
				await page.goto(`/${section}?date=${date}`);
				const line = page.getByRole('group', { name: 'The day' });
				await expect(page.getByRole('img', { name: `${colour}: liturgical colour of the day` })).toBeInViewport({ timeout: 25000 });
				// A phone's ribbon is too small for the colour's name, so the line writes it; a computer's has it woven in.
				if (width < 950) await expect(line).toContainText(`${colour} · `);
				else await expect(page.getByRole('img', { name: `${colour}: liturgical colour` })).toHaveText(colour);
				await expect(line).toContainText(section === 'mass' ? season : feast);
				await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
				expect((await line.boundingBox())!.height).toBe(width < 950 ? 44 : 36);
				// Every word of an ordinary day's name shows.
				if (date === '2026-12-10') expect(await line.locator('[dir=auto]').last().evaluate(el => el.scrollHeight - el.clientHeight), section).toBeLessThanOrEqual(1);
				// Nothing runs past the page's side.
				expect(await page.evaluate(() => Math.max(...[...document.querySelectorAll('#main, #main *')].filter(el => el.checkVisibility()).map(el => el.getBoundingClientRect().right)) - innerWidth), section).toBeLessThanOrEqual(1);
			}
		}
		expect(errors).toEqual([]);
	});
}

test('the first Tab offers a way past the header, and Page Down scrolls before anything is pressed', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 700 });
	await page.goto('/?date=2026-12-08');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 25000 });
	await page.keyboard.press('PageDown');
	await expect.poll(() => top(page)).toBeGreaterThan(200);
	await page.reload();
	const skip = page.getByRole('link', { name: 'Skip to the page' });
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	await skip.focus();
	await expect(skip).toBeInViewport();
	expect((await skip.boundingBox())!.height).toBeGreaterThan(20);
	// It comes before everything else on the page.
	await page.keyboard.press('Tab');
	await expect(page.getByRole('button', { name: 'Sacred chant and polyphony' })).toBeFocused();
	await page.keyboard.press('Shift+Tab');
	await page.keyboard.press('Enter');
	await expect(main(page)).toBeFocused();
});

test('Today and the prayers open where they were left; another day opens at its top', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 700 });
	await page.goto('/?date=2026-07-27');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 25000 });
	await page.mouse.move(195, 350);
	await page.mouse.wheel(0, 400);
	await expect.poll(() => top(page)).toBe(400);
	await page.waitForTimeout(200);
	await page.getByRole('link', { name: 'Rosary', exact: true }).click();
	await page.getByRole('button', { name: 'Back to Today' }).click();
	await expect.poll(() => top(page)).toBe(400);
	await page.getByRole('button', { name: 'Next day' }).click();
	await expect(page).toHaveURL(/2026-07-28/);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Nazarius');
	expect(await top(page)).toBe(0);
	await page.getByRole('button', { name: 'Previous day' }).click();
	await expect(page.getByRole('heading', { level: 1 })).not.toContainText('Nazarius');
	expect(await top(page)).toBe(0);

	await page.goto('/prayers?date=2026-07-27');
	const prayer = page.getByRole('link', { name: 'The Memorare' });
	await prayer.scrollIntoViewIfNeeded({ timeout: 25000 });
	await page.waitForTimeout(200);
	const left = await top(page);
	expect(left).toBeGreaterThan(100);
	await prayer.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('The Memorare');
	expect(await top(page)).toBe(0);
	await page.goBack();
	await expect(prayer).toBeInViewport();
	expect(await top(page)).toBe(left);
});

test('on a phone the calendar opens with its chosen day in view', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/calendar?date=2027-12-25');
	const day = page.getByRole('link', { name: /December 25, 2027/ });
	await expect(day).toHaveAttribute('aria-current', 'date', { timeout: 25000 });
	await expect(day).toBeInViewport({ ratio: 1 });
	await page.getByRole('button', { name: 'Next month' }).click();
	await expect(page.getByRole('link', { name: /January 1, 2028/ })).toBeInViewport();
	expect(await top(page)).toBe(0);
});

test('on a computer the 25 days of the Jesse Tree sit under the painting, the open day marked', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/jesse-tree?date=2026-12-04');
	const days = page.getByRole('navigation', { name: 'All 25 days' });
	await expect(days.getByRole('button')).toHaveCount(25, { timeout: 25000 });
	await expect(days.locator('[aria-current=step]')).toHaveText(/Abraham Counts the Stars/);
	const painting = (await page.getByRole('button', { name: /see it full screen/ }).boundingBox())!;
	expect((await days.boundingBox())!.y).toBeGreaterThanOrEqual(painting.y + painting.height);
	await days.getByRole('button', { name: /The Nativity/ }).click();
	await expect(page).toHaveURL(/date=2026-12-04&day=25$/);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('The Nativity');
	await expect(days.locator('[aria-current=step]')).toBeInViewport({ ratio: 0.99 });
});

test('the keyboard reaches Story and Gospel and says which is open', async ({ page }) => {
	await page.goto('/?date=2026-12-04');
	const choice = (name: string) => page.getByRole('group', { name: 'Reading' }).getByRole('button', { name, exact: true });
	await expect(choice('Story')).toHaveAttribute('aria-pressed', 'true', { timeout: 25000 });
	await choice('Story').focus();
	await page.keyboard.press('Tab');
	await expect(choice('Gospel')).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.getByText('The Collect of the day')).toBeVisible();
	await expect(choice('Gospel')).toHaveAttribute('aria-pressed', 'true');
	await page.keyboard.press('Shift+Tab');
	await page.keyboard.press('Enter');
	await expect(page.getByText(/St. Peter Chrysologus was the bishop/)).toBeVisible();
});

test('a page Oremus does not have says so and leads to today', async ({ page }) => {
	await page.goto('/nowhere');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Not found', { timeout: 25000 });
	await expect(main(page)).toContainText('2026 to 2040');
	await page.getByRole('link', { name: 'Go to today' }).click();
	await expect(page).toHaveURL(/:\d+\/$/);
	await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Not found');
});
