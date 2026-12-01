import { expect, test } from '@playwright/test';
import { isBuilt } from '../app/lib/sections';

for (const width of [390, 1440]) {
	test(`the header stays at the top, the rail at the foot, and neither hides the page at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/?date=2026-07-27');
		const rail = page.getByRole('navigation', { name: /tomorrow/i });
		await expect(rail.getByRole('link', { name: /Tomorrow.*Sts\. Nazarius/ })).toBeVisible();
		await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
		const box = (await rail.boundingBox())!;
		expect(Math.round(box.y + box.height)).toBe(800);
		const end = await page.evaluate(() => [...document.querySelectorAll('main > div > *')].at(-1)!.getBoundingClientRect().bottom);
		expect(end).toBeLessThanOrEqual(box.y);
		expect((await page.locator('header').boundingBox())!.y).toBe(0);
		// A page scrolled to its top starts below the header, not under it.
		await page.evaluate(() => scrollTo(0, 0));
		const header = (await page.locator('header').boundingBox())!;
		expect((await page.locator('main').boundingBox())!.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
	});
}

test("the rail's links go to tomorrow, and to the day's Rosary once there is a Rosary page", async ({ page }) => {
	await page.goto('/?date=2026-12-05');
	const rail = page.getByRole('navigation', { name: /tomorrow/i });
	const rosary = rail.getByRole('link', { name: /Rosary|Mysteries/ });
	if (isBuilt('rosary')) {
		await rosary.click();
		await expect(page).toHaveURL(/\/rosary\?set=glorious&date=2026-12-05$/);
		await page.goto('/?date=2026-12-05');
	} else await expect(rosary).toHaveCount(0);
	await rail.getByRole('link', { name: /Tomorrow/ }).click();
	await expect(page).toHaveURL(/\/\?date=2026-12-06$/);
	await expect(page.locator('header h1')).toHaveText('Second Sunday of Advent');
});

test('the frame fits the picture, tall or wide, and its caption keeps to the frame', async ({ page }) => {
	for (const date of ['2026-12-08', '2026-11-30'])
		for (const width of [390, 800, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			await page.goto(`/?date=${date}`);
			const frame = page.getByRole('button', { name: /see it full screen/ });
			const img = frame.locator('img');
			await expect(img).toHaveJSProperty('complete', true);
			const [f, i, c] = await Promise.all([frame.boundingBox(), img.boundingBox(), page.locator('figcaption').boundingBox()]);
			// The mount's padding and the double rule are all that lie between the picture and the frame's edge.
			expect(f!.width - i!.width, `${date} at ${width}px`).toBeLessThan(24);
			expect(Math.abs(c!.width - f!.width), `${date} at ${width}px`).toBeLessThan(1);
		}
});

test('a tablet gets one centred column', async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 900 });
	await page.goto('/?date=2026-12-08');
	const main = (await page.locator('main').boundingBox())!;
	expect(Math.abs(main.x + main.width / 2 - 400)).toBeLessThan(1);
	expect(main.width).toBeLessThanOrEqual(640);
});

test('a page still being made has one way on: the same day\'s Gospel', async ({ page }) => {
	await page.goto('/mass?date=2026-12-08');
	await page.getByRole('main').getByRole('link').click();
	await expect(page).toHaveURL(/\/\?date=2026-12-08$/);
});

test('the first Tab offers a way past the header', async ({ page }) => {
	await page.goto('/?date=2026-12-08');
	await page.locator('[data-day-nav]').waitFor();
	await page.evaluate(() => document.fonts.ready);
	await page.keyboard.press('Tab');
	const skip = page.getByRole('link', { name: 'Skip to the page' });
	await expect(skip).toBeFocused();
	await expect(skip).toBeInViewport();
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/#main$/);
});
