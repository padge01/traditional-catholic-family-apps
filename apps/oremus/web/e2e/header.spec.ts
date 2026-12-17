import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { titleSize } from '../app/lib/feast-title';
import { plain } from '../app/lib/liturgy';

// Days whose header is hardest to hold steady: the calendar's first day (no day before), its longest names (all six that
// step down in size on a computer, and the longest that does not), and fast days whose rubric runs to three lines on a phone.
const DAYS = ['2026-12-05', '2026-01-01', '2026-07-28', '2026-02-12', '2026-09-25', '2026-07-10', '2027-09-24', '2026-11-18', '2027-11-03', '2029-11-08'];
const SECTIONS = ['/', '/rosary', '/mass', '/office', '/prayers', '/calendar', '/about'];
const WIDTHS = [360, 390, 1024, 1080, 1440];

/**
 * Where the header's parts sit, and whether anything spills: on a computer the feast's name out of its box or the
 * rubric out of the header; on a phone the date into the arrows beside it.
 */
async function header(page: Page) {
	await page.locator('[data-day-nav]').waitFor();
	await page.evaluate(() => document.fonts.ready);
	return page.evaluate(() => {
		const hd = document.querySelector('header')!;
		const nav = hd.querySelector('[data-day-nav]')!;
		const visible = (els: Iterable<Element>) => [...els].filter((el) => el.checkVisibility());
		const [before, after] = nav.querySelectorAll(':scope > [aria-label^="The day"]');
		const middle = nav.querySelector(':scope > div')!;
		const at = (el: Element) => {
			const r = el.getBoundingClientRect();
			return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)].join(',');
		};
		const box = middle.querySelector('[data-title-box]');
		const shown = box?.checkVisibility() ? box : middle.querySelector('button')!;
		const inner = shown.getBoundingClientRect();
		const rubric = hd.querySelector('[data-rubric]');
		const spills = box?.checkVisibility()
			? box.querySelector('h1')!.getBoundingClientRect().height > box.getBoundingClientRect().height + 0.5 ||
				rubric!.getBoundingClientRect().bottom > hd.getBoundingClientRect().bottom + 0.5
			: inner.left < before.getBoundingClientRect().right || inner.right > after.getBoundingClientRect().left;
		return {
			// The header, and its gold line, runs the page's whole width, to the scrollbar or the window's edge.
			full: Math.round(hd.getBoundingClientRect().width) === document.documentElement.clientWidth,
			place: [hd, before, after, ...visible(hd.querySelectorAll('nav a'))].map(at).join(' '),
			spills,
			debug: `${box?.checkVisibility() ? 'name' : 'date'} ${at(shown)} between ${at(before)} and ${at(after)}`
		};
	});
}

/** The Today button beside the date, wherever the screen puts it. */
const todayButton = (page: Page) => page.locator('[data-rubric]:visible').getByRole('link', { name: 'Go to today' });

for (const width of WIDTHS) {
	test(`the header holds still across days and sections at ${width}px`, async ({ page }) => {
		test.slow();
		await page.setViewportSize({ width, height: 800 });
		let first: string | undefined;
		for (const date of DAYS)
			for (const section of SECTIONS) {
				await page.goto(`${section}?date=${date}`);
				const { place, spills, debug, full } = await header(page);
				expect(full, `${section}?date=${date}: the header stops short of the page's edge`).toBe(true);
				expect(spills, `${section}?date=${date} spills out of the day's space: ${debug}`).toBe(false);
				first ??= place;
				expect(place, `${section}?date=${date}`).toBe(first);
			}
	});
}

// The size rule goes by a name's length, which is only a guess at its width: so every name the calendar holds is set in
// the header's one line, at the computer's narrowest and at a usual width, and none may come out taller than the line.
for (const width of [1080, 1440]) {
	test(`every feast's name from 2026 to 2040 fits the header's one line at ${width}px`, async ({ page }) => {
		const dir = join(import.meta.dirname, '../public/content/calendar');
		const names = new Set<string>();
		for (const file of readdirSync(dir))
			for (const day of JSON.parse(readFileSync(join(dir, file), 'utf8')).days as { feast: string }[]) names.add(plain(day.feast));
		expect(names.size).toBeGreaterThan(500);
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/?date=2026-12-05');
		await page.locator('[data-title-box]').waitFor();
		await page.evaluate(() => document.fonts.ready);
		const spilt = await page.evaluate(
			(all) => {
				const box = document.querySelector('[data-title-box]')!;
				const h1 = box.querySelector('h1')!;
				const room = box.getBoundingClientRect().height + 0.5;
				return all.filter(([name, size]) => {
					h1.classList.remove(...[...h1.classList].filter((c) => /^text-\[[\d.]+rem\]$/.test(c)));
					h1.classList.add(size);
					h1.textContent = name;
					return h1.getBoundingClientRect().height > room;
				});
			},
			[...names].map((name) => [name, titleSize(name)] as const)
		);
		expect(spilt.map(([name]) => name)).toEqual([]);
	});
}

test('the daily rubric names the observance without the calendar credit', async ({ page }) => {
	for (const width of [390, 1440]) {
		await page.setViewportSize({ width, height: 844 });
		for (const [date, label] of [['2026-12-16', 'Fast and abstinence'], ['2026-12-04', 'Abstinence']]) {
			await page.goto(`/?date=${date}`);
			await expect(page.locator('[data-rubric]:visible').getByText(label, { exact: true })).toBeVisible();
		}
	}
});

test('every section keeps the day and its ribbon', async ({ page }) => {
	for (const section of SECTIONS) {
		await page.goto(`${section}?date=2026-12-05`);
		await expect(page.locator('header h1')).toHaveText('Saturday after the First Sunday of Advent');
		await expect(page.getByTitle('Violet: the colour of the day')).toBeVisible();
	}
});

test('the Today button goes back to today, and is not there on today', async ({ page }) => {
	await page.goto('/');
	const name = await page.locator('header h1').textContent();
	await expect(todayButton(page)).toHaveCount(0);
	await page.goto('/mass?date=2026-09-25');
	await todayButton(page).click();
	await expect(page).toHaveURL(/\/mass$/);
	await expect(page.locator('header h1')).toHaveText(name!);
});

// The computer's header, from the width where it begins (--breakpoint-wide).
for (const width of [1080, 1440]) {
	test(`the Today button sits beside the date at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/?date=2026-09-25');
		const today = (await todayButton(page).boundingBox())!;
		const date = (await page.getByRole('button', { name: /choose a day/ }).boundingBox())!;
		expect(Math.abs(today.y + today.height / 2 - (date.y + date.height / 2))).toBeLessThan(1);
		expect(today.x).toBeGreaterThan(date.x + date.width);
		expect(today.x - (date.x + date.width)).toBeLessThan(24);
	});
}

for (const width of [360, 390]) {
	test(`on a ${width}px phone the bar holds the date and the feast's name scrolls away`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/?date=2026-07-28');
		const bar = page.locator('header');
		await expect(bar.getByRole('button', { name: /choose a day/ })).toHaveText('Tue, Jul 28, 2026');
		await expect(page.locator('h1:visible')).toHaveText('Sts. Nazarius and Celsus, St. Victor I Pope and Martyr and St. Innocent I Pope and Confessor');
		await expect(page.locator('[data-rubric]:visible')).toContainText('Red · Third class');
		// A slim bar: under four of the site's rems (64px at the browser's own size).
		const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
		expect((await bar.boundingBox())!.height).toBeLessThan(4 * rem);
		await page.mouse.wheel(0, 600);
		await expect(page.locator('h1:visible')).not.toBeInViewport();
		await expect(bar).toBeInViewport();
	});
}

test('in landscape the end of the menu stays reachable and the theme follows a resize', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await page.setViewportSize({ width: 844, height: 390 });
	await page.goto('/?date=2026-12-16');
	await page.getByRole('button', { name: /choose a day/i }).press('Enter');
	await expect(page.getByRole('dialog', { name: 'Choose a day' })).toBeVisible();
	await page.keyboard.press('Escape');
	await page.getByRole('button', { name: 'Menu' }).click();
	const evening = page.getByRole('button', { name: 'Evening pages' });
	await evening.scrollIntoViewIfNeeded();
	await expect(evening).toBeInViewport({ ratio: 0.95 });
	await evening.click();
	await page.keyboard.press('Escape');
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.getByRole('button', { name: 'Day pages' }).click();
	await expect(page.getByRole('button', { name: 'Evening pages' })).toBeVisible();
});
