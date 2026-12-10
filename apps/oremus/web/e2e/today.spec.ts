import { expect, test } from '@playwright/test';
import { isBuilt } from '../app/lib/sections';

for (const width of [390, 1440]) {
	test(`the header stays at the top, the rail at the foot, and neither hides the page at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/?date=2026-07-27');
		const rail = page.getByRole('navigation', { name: /tomorrow/i });
		await expect(rail.getByRole('link', { name: /Tomorrow.*Sts\. Nazarius/ })).toBeVisible();
		await page.evaluate(() => document.getElementById('page')!.scrollTo(0, document.getElementById('page')!.scrollHeight));
		const box = (await rail.boundingBox())!;
		expect(Math.round(box.y + box.height)).toBe(800);
		const end = await page.evaluate(() => [...document.querySelectorAll('main > div > *')].at(-1)!.getBoundingClientRect().bottom);
		expect(end).toBeLessThanOrEqual(box.y);
		expect((await page.locator('header').boundingBox())!.y).toBe(0);
		// A page scrolled to its top starts below the header, not under it.
		await page.evaluate(() => document.getElementById('page')!.scrollTo(0, 0));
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

test('the frame fits the picture, tall or wide; its caption keeps to the frame, or on a computer to at least its own least width', async ({ page }) => {
	for (const date of ['2026-12-08', '2026-11-30'])
		for (const width of [390, 800, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			await page.goto(`/?date=${date}`);
			const frame = page.getByRole('button', { name: /see it full screen/ });
			const img = frame.locator('img');
			await expect(img).toHaveJSProperty('complete', true);
			const [f, i, c] = await Promise.all([frame.boundingBox(), img.boundingBox(), page.locator('figcaption').boundingBox()]);
			const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
			// The mount's padding (1rem) and the double rule (6px) are all that lie between the picture and the frame's edge.
			expect(f!.width - i!.width, `${date} at ${width}px`).toBeLessThan(rem + 7);
			// The caption is centred on the frame: as wide as it, or as wide as a narrow frame's caption needs (22rem).
			expect(Math.abs(c!.x + c!.width / 2 - (f!.x + f!.width / 2)), `${date} at ${width}px`).toBeLessThan(1);
			if (width < 1080 || f!.width >= 22 * rem) expect(Math.abs(c!.width - f!.width), `${date} at ${width}px`).toBeLessThan(1);
			else expect(Math.abs(c!.width - 22 * rem), `${date} at ${width}px`).toBeLessThan(1);
		}
});

for (const [width, height] of [
	[1080, 620],
	[1280, 720],
	[1440, 814],
	[1920, 1080]
])
	test(`on a computer the picture and its caption stay clear of the header and the rail at ${width}x${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		// A tall picture with a long name, a wide one, and one whose maker runs to two lines.
		for (const date of ['2026-12-04', '2026-12-08', '2026-11-30']) {
			await page.goto(`/?date=${date}`);
			await expect(page.getByRole('button', { name: /see it full screen/ }).locator('img')).toHaveJSProperty('complete', true);
			const [fig, header, rail] = await Promise.all([page.locator('main figure').boundingBox(), page.locator('header').boundingBox(), page.getByRole('navigation', { name: /tomorrow/i }).boundingBox()]);
			expect(fig!.y, `${date}: under the header`).toBeGreaterThan(header!.y + header!.height + 4);
			expect(fig!.y + fig!.height, `${date}: above the rail`).toBeLessThan(rail!.y - 4);
		}
	});

test('a tablet gets one centred column', async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 900 });
	await page.goto('/?date=2026-12-08');
	const main = (await page.locator('main').boundingBox())!;
	expect(Math.abs(main.x + main.width / 2 - 400)).toBeLessThan(1);
	// No wider than a column of reading: 40 of the site's rems.
	const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
	expect(main.width).toBeLessThanOrEqual(40 * rem);
});

test('a page still being made has one way on: back to the same day', async ({ page }) => {
	await page.goto('/office?date=2026-12-08');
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

test("the day opens on the children's story and what to look for; the Gospel and Collect are one press away", async ({ page }) => {
	await page.goto('/?date=2026-12-04');
	const story = page.getByRole('tabpanel', { name: 'Story' });
	const gospel = page.getByRole('tabpanel', { name: 'Gospel' });
	await expect(page.getByRole('tab', { name: 'Story' })).toHaveAttribute('aria-selected', 'true');
	await expect(story).toContainText('St. Peter Chrysologus was the bishop of Ravenna');
	await expect(story).toContainText('Look closely:');
	await expect(gospel).toHaveCount(0);
	await page.getByRole('tab', { name: 'Gospel' }).click();
	await expect(gospel).toContainText('Holy Gospel according to Matthew');
	await expect(gospel).toContainText('The Collect of the day');
	await expect(story).toHaveCount(0);
	// The arrow keys move between the two, as in any set of tabs.
	await page.keyboard.press('ArrowLeft');
	await expect(page.getByRole('tab', { name: 'Story' })).toBeFocused();
});

test("a weekday of Advent tells its Sunday's Gospel story, in any year, and a new week a new one", async ({ page }) => {
	await page.goto('/?date=2034-12-05');
	await expect(page.getByRole('tabpanel')).toContainText('He will come again on the clouds');
	await page.goto('/?date=2034-12-12');
	await expect(page.getByRole('tabpanel')).toContainText('St. John the Baptist sent friends to ask Jesus');
});

// The longest stories run to five lines, so the day's details below them may need a scroll; the story, what to look
// for in the picture, and the picture itself never do.
test('on a computer the story, what to look for and the picture fit above the rail without scrolling', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 814 });
	for (const date of ['2026-12-04', '2026-07-25']) {
		await page.goto(`/?date=${date}`);
		const story = page.getByRole('tabpanel', { name: 'Story' });
		await expect(story).toContainText('Look closely:');
		const rail = (await page.getByRole('navigation', { name: /tomorrow/i }).boundingBox())!.y;
		const look = (await story.getByText('Look closely:').locator('..').boundingBox())!;
		const picture = (await page.locator('figure img').boundingBox())!;
		expect(look.y + look.height).toBeLessThanOrEqual(rail);
		expect(picture.y + picture.height).toBeLessThanOrEqual(rail);
	}
});

// The window never scrolls (on an iPhone a scrolling window blurs the page under the status bar): the page scrolls in
// its own frame, a new page opens at its top, and Back returns to where the page was left.
test('the page scrolls in its frame, not the window, and Back returns to where it was', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 800 });
	await page.goto('/?date=2026-07-27');
	await expect(page.getByRole('tabpanel', { name: 'Story' })).toBeVisible();
	await page.mouse.move(195, 400);
	await page.mouse.wheel(0, 500);
	const frame = page.locator('#page');
	await expect.poll(() => frame.evaluate((f) => f.scrollTop)).toBeGreaterThan(300);
	expect(await page.evaluate(() => scrollY)).toBe(0);
	// The keys that scroll a page still scroll it, before anything has been pressed or clicked.
	await page.goto('/?date=2026-07-27');
	await expect(page.getByRole('tabpanel', { name: 'Story' })).toBeVisible();
	await page.keyboard.press('PageDown');
	await expect.poll(() => frame.evaluate((f) => f.scrollTop)).toBeGreaterThan(300);
	await page.mouse.wheel(0, 500);
	// Where the wheel came to rest.
	let left = -1;
	for (let now = await frame.evaluate((f) => f.scrollTop); now !== left; now = await frame.evaluate((f) => f.scrollTop)) {
		left = now;
		await page.waitForTimeout(200);
	}
	expect(left).toBeGreaterThan(300);
	await page.getByRole('link', { name: /Tomorrow/ }).click();
	await expect(page).toHaveURL(/2026-07-28/);
	await expect.poll(() => frame.evaluate((f) => f.scrollTop)).toBe(0);
	await page.goBack();
	await expect(page).toHaveURL(/2026-07-27/);
	await expect.poll(() => frame.evaluate((f) => f.scrollTop)).toBe(left);
});
