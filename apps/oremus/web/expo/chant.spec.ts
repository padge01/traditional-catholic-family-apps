import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const open = (page: Page) => page.getByRole('button', { name: /^Sacred chant/i }).click({ timeout: 25000 });
const title = (page: Page) => page.evaluate(() => navigator.mediaSession.metadata?.title ?? null);

for (const width of [390, 1024, 1440]) {
	test(`Chant at ${width}px follows the selected date and remembers volume without autoplay`, async ({ page }) => {
		const errors: string[] = [];
		const media: string[] = [];
		page.on('pageerror', error => errors.push(error.message));
		page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
		page.on('request', r => { if (r.url().includes('.m4a')) media.push(r.url()); });
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/?date=2026-12-17');
		await open(page);
		const dialog = page.getByRole('dialog');
		await expect(dialog).not.toContainText(/creativecommons|copyleft|Wikimedia Commons/);
		const first = dialog.getByRole('group', { name: 'Recordings' }).getByRole('button').first();
		await expect(first).toHaveAccessibleName('Advent');
		await expect(first).toContainText('In season');
		expect(media).toEqual([]);
		const volume = page.getByRole('slider', { name: 'Chant volume' });
		await volume.press('ArrowRight');
		await expect(volume).toHaveValue('46');
		await button(page, 'Advent').click();
		await expect(button(page, 'Pause')).toBeEnabled();
		await expect.poll(() => title(page)).toBe('Advent');
		await button(page, 'Pause').click();
		await button(page, 'Resume').click();
		await button(page, 'The O Antiphons').click();
		await expect.poll(() => title(page)).toBe('The O Antiphons');
		await page.keyboard.press('Escape');
		await expect(page.getByRole('button', { name: /Sacred chant playing: The O Antiphons/ })).toBeInViewport();
		await open(page);
		await button(page, 'Silence').click();
		await expect.poll(() => title(page)).toBeNull();
		await button(page, 'Close').click();
		await page.goto('/?date=2026-03-01');
		await open(page);
		await expect(first).toHaveAccessibleName('Lent and Passiontide');
		await expect(volume).toHaveValue('46');
		await expect(dialog).toContainText('No music playing');
		expect(errors).toEqual([]);
	});
}

test('Chant continues through navigation and takes turns with guided prayer and bells', async ({ page }) => {
	await page.addInitScript(() => {
		const players = new Set<HTMLMediaElement>();
		const play = HTMLMediaElement.prototype.play;
		HTMLMediaElement.prototype.play = function () {
			players.add(this);
			return play.call(this);
		};
		Object.assign(window, { audible: () => [...players].filter(p => !p.paused).map(p => [p.src, p.volume, p.loop]) });
	});
	const audible = () => page.evaluate(() => (window as Window & { audible?: () => [string, number, boolean][] }).audible?.());
	await page.goto('/?date=2026-12-17');
	await open(page);
	await button(page, 'Advent').click();
	await button(page, 'Close').click();
	await page.getByRole('link', { name: 'Rosary', exact: true }).click();
	await expect(button(page, 'Play Verbum Gloriae')).toBeVisible();
	const chant = [[expect.stringContaining('chant-set-advent'), 0.45, true]];
	await expect.poll(audible).toEqual(chant);
	await button(page, 'Play Verbum Gloriae').click();
	await expect(button(page, 'Pause Verbum Gloriae')).toBeVisible();
	await expect.poll(audible).toHaveLength(1);
	await open(page);
	await button(page, 'Resume').click();
	await button(page, 'Close').click();
	await expect.poll(audible).toEqual(chant);
	await expect(button(page, 'Play Verbum Gloriae')).toBeVisible();
	await button(page, 'Back to Today').click();
	await page.getByRole('link', { name: 'Daily Prayers' }).click();
	await page.getByRole('link', { name: 'The Angelus' }).click();
	await button(page, 'Ring the bells').click();
	await expect(button(page, 'Stop the bells')).toBeVisible();
	await expect.poll(audible).toHaveLength(1);
	await expect.poll(() => title(page)).toBeNull();
	await open(page);
	await button(page, 'Resume').click();
	await button(page, 'Close').click();
	await expect.poll(audible).toEqual(chant);
	await expect(button(page, 'Ring the bells')).toBeVisible();
});

test('a failed recording can be retried without reloading the page', async ({ page }) => {
	await page.route('**/chant-set-advent.m4a', route => route.fulfill({ contentType: 'audio/mp4', body: 'invalid' }), { times: 1 });
	await page.goto('/?date=2026-12-17');
	await open(page);
	await button(page, 'Advent').click();
	await expect(page.getByText('Audio unavailable')).toBeVisible();
	await button(page, 'Retry').click();
	await expect(button(page, 'Pause')).toBeEnabled();
	await expect.poll(() => title(page)).toBe('Advent');
});
