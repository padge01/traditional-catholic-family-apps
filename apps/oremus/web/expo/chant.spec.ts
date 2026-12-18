import type { Page } from '@playwright/test';
import { button, expect, goTo, onPhone, openChant, test } from './controls';

const title = (page: Page) => page.evaluate(() => navigator.mediaSession.metadata?.title ?? null);

for (const width of [390, 1024, 1440]) {
	test(`Chant at ${width}px follows the selected date and remembers volume without autoplay`, async ({ page }) => {
		const media: string[] = [];
		page.on('request', r => { if (r.url().includes('.m4a')) media.push(r.url()); });
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/?date=2026-12-17');
		await openChant(page);
		const dialog = page.getByRole('dialog', { name: /Sacred Chant/ });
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
		await openChant(page);
		await button(page, 'Silence').click();
		await expect.poll(() => title(page)).toBeNull();
		await page.goto('/?date=2026-03-01');
		await openChant(page);
		await expect(first).toHaveAccessibleName('Lent and Passiontide');
		await expect(volume).toHaveValue('46');
		await expect(dialog).toContainText('No music playing');
		// Closing it leaves a phone's menu open beneath, where it was opened.
		await dialog.getByRole('button', { name: 'Close' }).click();
		await expect(page.getByRole('dialog')).toHaveCount(onPhone(page) ? 1 : 0);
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
	await openChant(page);
	await button(page, 'Advent').click();
	await button(page, 'Close').click();
	await goTo(page, 'Rosary');
	await expect(button(page, 'Play Verbum Gloriae')).toBeVisible();
	const chant = [[expect.stringContaining('chant-set-advent'), 0.45, true]];
	await expect.poll(audible).toEqual(chant);
	await button(page, 'Play Verbum Gloriae').click();
	await expect(button(page, 'Pause Verbum Gloriae')).toBeVisible();
	await expect.poll(audible).toHaveLength(1);
	await openChant(page);
	await button(page, 'Resume').click();
	await button(page, 'Close').click();
	await expect.poll(audible).toEqual(chant);
	await expect(button(page, 'Play Verbum Gloriae')).toBeVisible();
	await goTo(page, 'Prayers');
	await page.getByRole('link', { name: 'The Angelus' }).click();
	await button(page, 'Ring the bells').click();
	await expect(button(page, 'Stop the bells')).toBeVisible();
	await expect.poll(audible).toHaveLength(1);
	await expect.poll(() => title(page)).toBeNull();
	await openChant(page);
	await button(page, 'Resume').click();
	await button(page, 'Close').click();
	await expect.poll(audible).toEqual(chant);
	await expect(button(page, 'Ring the bells')).toBeVisible();
});

test('a failed recording can be retried without reloading the page', async ({ page }) => {
	await page.route('**/chant-set-advent.m4a', route => route.fulfill({ contentType: 'audio/mp4', body: 'invalid' }), { times: 1 });
	await page.goto('/?date=2026-12-17');
	await openChant(page);
	await button(page, 'Advent').click();
	await expect(page.getByText('Audio unavailable')).toBeVisible();
	await button(page, 'Retry').click();
	await expect(button(page, 'Pause')).toBeEnabled();
	await expect.poll(() => title(page)).toBe('Advent');
});
