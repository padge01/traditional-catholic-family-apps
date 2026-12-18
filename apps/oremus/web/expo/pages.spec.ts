import type { Page } from '@playwright/test';
import { button, expect, fitsAcross, main, onComputer, onPhone, openMenu, start, test } from './controls';

const SECTIONS = ['', 'rosary', 'mass', 'office', 'prayers', 'calendar', 'jesse-tree', 'about'];
const top = (page: Page) => main(page).evaluate(el => el.scrollTop);

for (const width of [320, 390, 768, 820, 1024, 1440]) {
	test(`every section names the day, with its colour in words, at ${width}px`, async ({ page }) => {
		test.slow();
		await page.setViewportSize({ width, height: 844 });
		// The longest names, an ordinary weekday, and a short one.
		for (const [date, feast, colour, rank] of [
			['2026-07-28', 'Sts. Nazarius and Celsus', 'Red', 'Third class'], ['2026-12-10', 'Thursday after the Second Sunday of Advent', 'Violet', 'Third class'],
			['2026-12-08', 'Immaculate Conception of the Blessed Virgin Mary', 'White', 'First class'], ['2026-12-11', 'St. Damasus', 'White', 'Third class']
		] as const) {
			for (const section of SECTIONS) {
				await page.goto(`/${section}?date=${date}`);
				await expect(page.getByRole('img', { name: `${colour}: liturgical colour of the day` })).toBeInViewport(start);
				await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
				await expect(page.getByRole('button', { name: /: choose a day$/ })).toBeInViewport({ ratio: 1 });
				if (!onPhone(page)) {
					// The ribbon has its colour's name woven in, and every word of the feast shows beside the date.
					await expect(page.getByRole('img', { name: `${colour}: liturgical colour` })).toHaveText(colour);
					const line = page.getByRole('group', { name: 'The day' });
					await expect(line).toContainText(feast);
					await expect(line).toContainText(rank);
					expect(await line.getByText(feast).first().evaluate(el => el.scrollHeight - el.clientHeight), section).toBeLessThanOrEqual(1);
				}
				await fitsAcross(page, section);
			}
			// A phone's ribbon is too small for the colour's name, so its menu and Today write it.
			if (onPhone(page)) {
				const menu = await openMenu(page);
				await expect(menu).toContainText(feast);
				await expect(menu).toContainText(`${colour} · ${rank}`);
				await fitsAcross(page, 'the menu');
			}
		}
	});
}

test('every section opens from every page, the open one marked, and the name leads to today', async ({ page }) => {
	for (const width of [390, 1024]) {
		await page.setViewportSize({ width, height: 844 });
		for (const section of SECTIONS.filter(path => path !== 'jesse-tree')) {
			await page.goto(`/${section}?date=2026-12-10`);
			if (onPhone(page)) await openMenu(page);
			const links = page.getByRole('navigation', { name: 'Sections' });
			await expect(links.getByRole('link', { name: /^(Today|Rosary|Mass|Office|Prayers|Calendar|About)$/ })).toHaveCount(7, start);
			await expect(links.locator('[aria-current=page]')).toHaveText(new RegExp('^' + (section || 'today'), 'i'));
		}
		await page.getByRole('link', { name: 'Oremus, today' }).click();
		await expect(page).toHaveURL(/:\d+\/$/);
	}
	expect(onComputer(page)).toBe(true);
});

test('the first Tab offers a way past the header, and Page Down scrolls before anything is pressed', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 700 });
	await page.goto('/?date=2026-12-08');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible(start);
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
	await expect(button(page, 'Previous day')).toBeFocused();
	await page.keyboard.press('Shift+Tab');
	await page.keyboard.press('Enter');
	await expect(main(page)).toBeFocused();
});

test('Today and the prayers open where they were left; another day opens at its top', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 700 });
	await page.goto('/?date=2026-07-27');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible(start);
	await page.mouse.move(195, 350);
	await page.mouse.wheel(0, 400);
	await expect.poll(() => top(page)).toBe(400);
	await page.waitForTimeout(200);
	await page.getByRole('link', { name: 'Rosary', exact: true }).click();
	await button(page, 'Today').click();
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
	await prayer.scrollIntoViewIfNeeded(start);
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

test('the keyboard reaches Story and Gospel and says which is open', async ({ page }) => {
	await page.goto('/?date=2026-12-04');
	const choice = (name: string) => page.getByRole('group', { name: 'Reading' }).getByRole('button', { name, exact: true });
	await expect(choice('Story')).toHaveAttribute('aria-pressed', 'true', start);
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
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Not found', start);
	await expect(main(page)).toContainText('2026 to 2040');
	await page.getByRole('link', { name: 'Go to today' }).click();
	await expect(page).toHaveURL(/:\d+\/$/);
	await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Not found');
});

test('nothing moves after a page first appears', async ({ page }) => {
	test.slow();
	// The browser's own record of anything that shifted.
	type Shifted = Window & { shifted?: string[] };
	await page.addInitScript(() => {
		const shifted: string[] = (window as Shifted).shifted = [];
		new PerformanceObserver(list => {
			for (const entry of list.getEntries() as (PerformanceEntry & { sources: { node?: Node }[] })[]) {
				// The development server's own page margin, before the app's styles arrive.
				for (const { node } of entry.sources) if (node && node !== document.body) shifted.push((node.textContent || node.nodeName).slice(0, 60));
			}
		}).observe({ type: 'layout-shift', buffered: true });
	});
	for (const [width, height] of [[390, 844], [820, 1180], [1280, 720], [1440, 900]]) {
		await page.setViewportSize({ width, height });
		for (const section of [...SECTIONS, 'prayers?id=hail-mary']) {
			await page.goto(`/${section}${section.includes('?') ? '&' : '?'}date=2026-12-18`);
			await expect(page.getByRole('heading', { level: 1 })).toBeVisible(start);
			await page.waitForLoadState('networkidle');
			expect(await page.evaluate(() => (window as Shifted).shifted), `${section} at ${width}px`).toEqual([]);
		}
	}
});
