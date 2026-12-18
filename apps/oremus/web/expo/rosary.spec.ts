import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const order = (page: Page) => button(page, 'Order and options').click();
const errors = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page }) => {
	const found: string[] = [];
	errors.set(page, found);
	page.on('pageerror', error => found.push(error.message));
	page.on('console', msg => { if (msg.type() === 'error') found.push(msg.text()); });
});
test.afterEach(async ({ page }) => {
	expect(errors.get(page)).toEqual([]);
});

for (const width of [390, 1024, 1440]) {
	test(`Today and Rosary keep the date, reading style and each set’s place at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/?date=2026-12-07');
		await button(page, 'Next day').click({ timeout: 25000 });
		await button(page, 'Literata reading font').click();
		await button(page, 'Evening').click();
		const link = page.getByRole('link', { name: 'Rosary' });
		await expect(link).toHaveAttribute('href', /rosary\?date=2026-12-08/);
		if (width >= 540) await expect(link).toContainText('Sorrowful Mysteries');
		await link.click();
		await expect(page).toHaveURL(/rosary\?date=2026-12-08$/);
		await expect(page.getByText(/I believe in God/)).toHaveCSS('font-family', /Literata/);
		await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-family', /Jacquard/);
		await expect(button(page, 'Day')).toBeVisible();
		await order(page);
		await button(page, 'Gaeilge').click();
		await button(page, '1. The Agony in the Garden').click();
		await expect(page.locator('img[src$="initials/A-acute.png"]')).toBeVisible();
		await expect(page.locator('body')).toContainText('Ár nAthair atá ar neamh');
		await expect(page.locator('body')).toContainText('My soul is sorrowful even unto death');
		const before = await button(page, 'Next: Hail Mary 1 of 10').boundingBox();
		await button(page, 'Next: Hail Mary 1 of 10').click();
		await expect(page.locator('img[src$="initials/S-apostrophe.png"]')).toBeVisible();
		await expect(page.locator('body')).toContainText('’Sé do bheatha, a Mhuire');
		await expect(page.getByText('Hail Mary 1 of 10', { exact: true })).toBeVisible();
		expect(await button(page, 'Next: Hail Mary 2 of 10').boundingBox()).toEqual(before);
		await button(page, 'Next: Hail Mary 2 of 10').click();
		await order(page);
		await button(page, 'Glorious').click();
		await button(page, 'Close').click();
		await expect(page.getByText('The opening prayers')).toBeVisible();
		await expect(page.getByRole('img', { name: 'The Resurrection' })).toBeVisible();
		await order(page);
		await button(page, 'Sorrowful').click();
		await page.keyboard.press('Escape');
		await expect(page.getByText('Hail Mary 2 of 10', { exact: true })).toBeVisible();
		await page.reload();
		await expect(page.getByRole('heading')).toHaveText('Na Rúndiamhra Dólásacha');
		await expect(page.getByText('Hail Mary 2 of 10', { exact: true })).toBeVisible();
		await button(page, 'Previous bead').click();
		await button(page, 'Back to Today').click();
		await expect(page).toHaveURL(/\?date=2026-12-08$/);
		await link.click();
		await expect(page.getByText('Hail Mary 1 of 10', { exact: true })).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
	});
}

test('the month and Eastertide select the prayers after the Rosary, and Finish returns to the pinned day', async ({ page }) => {
	await page.goto('/rosary?date=2026-10-07&step=litany');
	await order(page);
	await button(page, 'Gaeilge').click();
	await button(page, 'Silent').click();
	await button(page, 'Close').click();
	await expect(page.getByText('Liodán na Maighdine Muire')).toBeVisible();
	await expect(page.locator('body')).toContainText('A Naomh-Mháthair Dé,');
	await page.goto('/rosary?date=2026-04-04');
	await order(page);
	await expect(button(page, 'The Angelus')).toHaveCount(0);
	await button(page, 'Regina Caeli').click();
	await expect(page.getByText('in Eastertide, in place of the Angelus')).toBeVisible();
	await order(page);
	await button(page, 'Divine assistance').click();
	await expect(page.locator('body')).toContainText('Go bhfana cabhair Dé againn de shíor.');
	await button(page, 'Finish · Back to Today').click();
	await expect(page).toHaveURL(/\?date=2026-04-04$/);
});

test('recordings start only on request, follow the beads and paintings and stop on exit', async ({ page }) => {
	const media: string[] = [];
	page.on('request', r => { if (r.url().includes('.m4a')) media.push(r.url()); });
	// Observe the real media element owned by expo-audio, without stubbing playback.
	await page.addInitScript(() => {
		const play = HTMLMediaElement.prototype.play;
		HTMLMediaElement.prototype.play = function () {
			Object.assign(window, { recording: this });
			return play.call(this);
		};
	});
	const position = () => page.evaluate(() => (window as Window & { recording?: HTMLMediaElement }).recording?.currentTime ?? 0);
	await page.goto('/rosary?date=2026-12-08');
	await button(page, 'Skip to First decade').click();
	await button(page, 'Next: Hail Mary 1 of 10').click();
	expect(media).toEqual([]);
	await button(page, 'Play Verbum Gloriae').click();
	await expect.poll(position).toBeGreaterThan(468);
	expect(await position()).toBeLessThan(500);
	await expect.poll(() => page.evaluate(() => navigator.mediaSession.metadata?.artist)).toBe('Verbum Gloriae');
	await expect(page.locator('body')).toContainText('Ave María, grátia plena');
	await button(page, 'Forward 15 seconds').click();
	await expect.poll(position).toBeGreaterThan(483);
	await button(page, 'Rewind 15 seconds').click();
	await expect.poll(position).toBeLessThan(480);
	// Seek just before a real transition and let the player cross it.
	await page.evaluate(() => { (window as Window & { recording?: HTMLMediaElement }).recording!.currentTime = 506.8; });
	await expect(page.getByText('Hail Mary 2 of 10', { exact: true })).toBeVisible();
	await page.evaluate(() => { (window as Window & { recording?: HTMLMediaElement }).recording!.currentTime = 924.3; });
	await expect(page.getByRole('img', { name: 'The Scourging at the Pillar' })).toBeVisible();
	await button(page, 'Pause Verbum Gloriae').click();
	await button(page, 'Change Rosary recording').click();
	await button(page, 'Gregorian Chant').click();
	await button(page, 'Close').click();
	await button(page, 'Play Gregorian Chant').click();
	await expect.poll(position).toBeGreaterThan(1400);
	await expect(page.getByText(/Secúndum Mystérium/)).toBeVisible();
	await button(page, 'Back to Today').click();
	await expect.poll(() => page.evaluate(() => (window as Window & { recording?: HTMLMediaElement }).recording?.paused)).toBe(true);
});
