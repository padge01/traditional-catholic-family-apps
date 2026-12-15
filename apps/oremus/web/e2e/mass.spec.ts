import { expect, test } from '@playwright/test';

// Friday 4 December 2026: St. Peter Chrysologus, one Mass.
const FRIDAY = '/mass?date=2026-12-04';

test('the full Order of Mass keeps the chosen Christmas Mass when changing views', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/mass?date=2026-12-25&mass=1&part=5');
	await page.getByRole('button', { name: 'Full Mass' }).click();
	await expect(page).toHaveURL(/date=2026-12-25&mass=1&view=full$/);
	await expect(page.getByRole('button', { name: 'At Midnight' })).toHaveAttribute('aria-pressed', 'true');
	await page.getByRole('button', { name: 'Canon', exact: true }).click();
	await expect(page.locator('#part-title')).toHaveText('Canon');
	await page.getByRole('button', { name: 'At Dawn' }).click();
	await expect(page.locator('#part-title')).toHaveText('Canon');
	await page.getByRole('button', { name: 'Propers', exact: true }).click();
	await expect(page).toHaveURL(/date=2026-12-25&mass=2$/);
	await expect(page.locator('#part-title')).toHaveText('Introit');
});

test('the Mass opens on its Introit, and steps part by part', async ({ page }) => {
	await page.goto(FRIDAY);
	const main = page.locator('#main');
	await expect(main.getByRole('heading', { level: 2, name: 'St. Peter Chrysologus' })).toBeVisible();
	await expect(main.locator('#part-title')).toHaveText('Introit');
	await expect(main).toContainText('In the midst of the assembly he opened his mouth');

	await page.getByRole('button', { name: /Next: Collect/ }).click();
	await expect(page).toHaveURL(/\/mass\?date=2026-12-04&part=2$/);
	await expect(main.locator('#part-title')).toHaveText('Collect');

	await page.getByRole('navigation', { name: 'Step through the Mass' }).getByRole('button', { name: 'Introit' }).click();
	await expect(page).toHaveURL(/\/mass\?date=2026-12-04$/);
	await expect(main.getByRole('link', { name: 'Back to the day' })).toHaveAttribute('href', '/?date=2026-12-04');
});

test('the order of the Mass sits beside the text on a computer, and in a sheet on a phone', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto(FRIDAY);
	const order = page.getByRole('navigation', { name: 'The order of the Mass' });
	await order.getByRole('button', { name: 'Gospel' }).click();
	await expect(page.locator('#part-title')).toHaveText('Gospel');
	await expect(order.getByRole('button', { name: 'Gospel' })).toHaveAttribute('aria-current', 'step');

	await page.setViewportSize({ width: 390, height: 844 });
	await page.getByRole('button', { name: /5 of 10/ }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Preface' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.locator('#part-title')).toHaveText('Preface');
});

test('the language is chosen, side by side shows both, and the choice is remembered', async ({ page }) => {
	await page.goto(FRIDAY);
	const main = page.locator('#main');
	await page.getByRole('button', { name: 'Latin', exact: true }).click();
	await expect(main).toContainText('In médio Ecclésiæ apéruit os eius');
	await expect(main).not.toContainText('In the midst of the assembly');

	await page.getByRole('button', { name: 'Side by side' }).click();
	await expect(main).toContainText('In médio Ecclésiæ apéruit os eius');
	await expect(main).toContainText('In the midst of the assembly');

	await page.reload();
	await expect(page.getByRole('button', { name: 'Side by side' })).toHaveAttribute('aria-pressed', 'true');
});

test('Christmas has three Masses: the Mass during the Day first, the others a press away at the same part', async ({ page }) => {
	await page.goto('/mass?date=2026-12-25&part=5');
	const main = page.locator('#main');
	const which = page.getByRole('group', { name: 'Which Mass' });
	await expect(which.getByRole('button', { name: 'During the Day' })).toHaveAttribute('aria-pressed', 'true');
	await expect(main.locator('#part-title')).toHaveText('Gospel');
	await expect(main).toContainText('In the beginning was the Word');

	await which.getByRole('button', { name: 'At Midnight' }).click();
	await expect(page).toHaveURL(/\/mass\?date=2026-12-25&part=5&mass=1$/);
	await expect(main.locator('#part-title')).toHaveText('Gospel');
	await expect(main).toContainText('there went forth a decree from Caesar Augustus');
});

test('a day with no Mass in Oremus says so, with the way back to the day', async ({ page }) => {
	// Every day of 2026–2040 links a Mass, so the calendar is served here with one day's link taken out.
	await page.route('**/content/calendar/2026.json', async (route) => {
		const year = await (await route.fetch()).json();
		delete year.days.find((day: { date: string }) => day.date === '2026-02-05').mass;
		await route.fulfill({ json: year });
	});
	await page.goto('/mass?date=2026-02-05');
	await expect(page.getByRole('heading', { name: 'Not in Oremus yet' })).toBeVisible();
	await page.getByRole('main').getByRole('link', { name: 'Back to the day' }).click();
	await expect(page).toHaveURL(/\/\?date=2026-02-05$/);
	// The day page fetches the calendar again; let that request finish unmodified rather than mid-test.
	await page.unrouteAll({ behavior: 'wait' });
});

test("a US feast the missal gives another saint's Mass reads its own, from the Ordo's propers", async ({ page }) => {
	await page.goto('/?date=2026-02-05');
	await page.getByRole('tab', { name: 'Gospel' }).click();
	const gospel = page.getByRole('tabpanel', { name: 'Gospel' });
	await expect(gospel).toContainText('If anyone wishes to come after Me');
	await expect(gospel).toContainText('when the first martyrs of Japan were put to death');
	await page.getByRole('link', { name: 'Read the Mass propers' }).click();
	await expect(page.locator('#part-title')).toHaveText('Introit');
	await expect(page.locator('#main')).toContainText('In the name of Jesus let every knee bow');
	await page.getByRole('button', { name: 'Full Mass' }).click();
	// Both orders list a Collect; wait for the full order before choosing it.
	await expect(page.getByRole('button', { name: 'Canon', exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'Collect', exact: true }).click();
	await expect(page.locator('#part-title')).toHaveText('Collect');
	await expect(page.locator('#main')).toContainText('Commemoration of St. Agatha');
});

test("Today's Gospel leads on to the Mass propers", async ({ page }) => {
	await page.goto('/?date=2026-12-04');
	await page.getByRole('tab', { name: 'Gospel' }).click();
	await page.getByRole('link', { name: 'Read the Mass propers' }).click();
	await expect(page).toHaveURL(/\/mass\?date=2026-12-04$/);
	await expect(page.locator('#part-title')).toHaveText('Introit');
});

for (const width of [390, 1440])
	for (const scheme of ['light', 'dark'] as const)
		test(`the Mass draws without errors or sideways scroll at ${width}px, ${scheme}`, async ({ page }) => {
			const errors: string[] = [];
			page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
			page.on('pageerror', (e) => errors.push(e.message));
			await page.emulateMedia({ colorScheme: scheme });
			await page.setViewportSize({ width, height: 900 });
			for (const url of [FRIDAY, '/mass?date=2026-12-25', '/mass?date=2026-11-02&mass=1']) {
				await page.goto(url);
				await expect(page.locator('#part-title')).toBeVisible();
				await page.getByRole('button', { name: 'Side by side' }).click();
				// The page's own content stays within the screen (the header has its own checks in header.spec.ts).
				const right = await page.locator('#main').evaluate((main) => Math.max(...[main, ...main.querySelectorAll('*')].map((e) => e.getBoundingClientRect().right)));
				expect(right).toBeLessThanOrEqual(width);
			}
			expect(errors).toEqual([]);
		});
