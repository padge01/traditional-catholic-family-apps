import type { Page } from '@playwright/test';
import { button, choose, chooser, expect, fitsAcross, goTo, main, onComputer, onPhone, pagesFor, readIn, start, test } from './controls';

/** The order and, on a phone, the choices: behind one button, except where a computer keeps them in view. */
const options = (page: Page) => page.getByRole('button', { name: onPhone(page) ? 'Options' : 'Order', exact: true });
async function openPart(page: Page, name: string) {
	if (!onComputer(page)) await options(page).click(start);
	await button(page, name).click(start);
	await expect(page.getByRole('dialog')).toHaveCount(0);
}
async function pick(page: Page, label: string, choice: string) {
	if (!onPhone(page)) return choose(page, label, choice);
	await options(page).click(start);
	await page.getByRole('group', { name: label }).getByRole('button', { name: choice, exact: true }).click();
	await button(page, 'Close').click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
}
const bead = (page: Page, name: string) => page.getByText(new RegExp(`(^|· )${name}$`));

for (const width of [390, 820, 1024, 1440]) {
	test(`Today and Rosary keep the date, reading style and each set’s place at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/?date=2026-12-07');
		await button(page, 'Next day').click(start);
		await readIn(page, 'Literata');
		await pagesFor(page, 'Evening');
		const link = page.getByRole('link', { name: onPhone(page) ? 'Rosary' : 'Pray the Sorrowful Mysteries', exact: true });
		await expect(link).toHaveAttribute('href', /rosary\?date=2026-12-08/);
		await link.click();
		await expect(page).toHaveURL(/rosary\?date=2026-12-08$/);
		const heading = page.getByRole('heading', { level: 1 });
		await expect(heading).toHaveText('The opening prayers');
		await expect(heading).toHaveCSS('font-family', /Jacquard/);
		await expect(page.getByText(/I believe in God/)).toHaveCSS('font-family', /Literata/);
		await expect(page.locator('html')).toHaveClass(/dark/);
		await pick(page, 'Prayer language', 'Gaeilge');
		await openPart(page, '1 · The Agony in the Garden');
		await expect(page.locator('img[src$="initials/A-acute.png"]')).toBeVisible();
		await expect(page.locator('body')).toContainText('Ár nAthair atá ar neamh');
		await expect(page.locator('body')).toContainText('My soul is sorrowful even unto death');
		// Next stays under the finger from bead to bead.
		const before = await button(page, 'Next: Hail Mary 1 of 10').boundingBox();
		await button(page, 'Next: Hail Mary 1 of 10').click();
		await expect(page.locator('img[src$="initials/S-apostrophe.png"]')).toBeVisible();
		await expect(page.locator('body')).toContainText('’Sé do bheatha, a Mhuire');
		await expect(bead(page, 'Hail Mary 1 of 10')).toBeVisible();
		expect(await button(page, 'Next: Hail Mary 2 of 10').boundingBox()).toEqual(before);
		await button(page, 'Next: Hail Mary 2 of 10').click();
		await pick(page, 'Mysteries', 'Glorious');
		await expect(heading).toHaveText('The opening prayers');
		await expect(page.getByRole('img', { name: 'The Resurrection' })).toBeVisible();
		await pick(page, 'Mysteries', 'Sorrowful');
		await expect(bead(page, 'Hail Mary 2 of 10')).toBeVisible();
		await page.reload();
		await expect(heading).toHaveAttribute('lang', 'ga');
		await expect(bead(page, 'Hail Mary 2 of 10')).toBeVisible();
		await button(page, 'Previous bead').click();
		await goTo(page, 'Today');
		await expect(page).toHaveURL(/\?date=2026-12-08$/);
		await link.click();
		await expect(bead(page, 'Hail Mary 1 of 10')).toBeVisible();
		await fitsAcross(page);
	});
}

test('a phone on its side shows the whole Hail Mary beside the painting, with Next in reach', async ({ page }) => {
	await page.setViewportSize({ width: 844, height: 390 });
	await page.goto('/rosary?date=2026-12-18&step=mystery-1');
	await button(page, 'Next: Hail Mary 1 of 10').click(start);
	await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
	await expect(main(page).getByText(/hour of our death/)).toBeInViewport({ ratio: 1 });
	await expect(page.getByRole('img', { name: 'The Agony in the Garden' })).toBeInViewport({ ratio: 0.99 });
	await expect(button(page, 'Next: Hail Mary 2 of 10')).toBeInViewport({ ratio: 1 });
	// The date is in the menu here.
	await button(page, 'Menu').click();
	await expect(page.getByRole('button', { name: 'Friday, December 18, 2026: choose a day' })).toBeVisible();
	await fitsAcross(page);
});

test('the month and Eastertide select the prayers after the Rosary, and Finish returns to the pinned day', async ({ page }) => {
	await page.goto('/rosary?date=2026-10-07&step=litany');
	await choose(page, 'Prayer language', 'Gaeilge');
	await choose(page, 'Rosary recording', 'Silent');
	await expect(page.getByText('Liodán na Maighdine Muire')).toBeVisible();
	await expect(page.locator('body')).toContainText('A Naomh-Mháthair Dé,');
	await page.goto('/rosary?date=2026-04-04');
	await expect(button(page, 'Regina Caeli')).toBeVisible();
	await expect(button(page, 'The Angelus')).toHaveCount(0);
	await button(page, 'Regina Caeli').click();
	await expect(page.getByText('in Eastertide, in place of the Angelus')).toBeVisible();
	await button(page, 'Divine assistance').click();
	await expect(page.locator('body')).toContainText('Go bhfana cabhair Dé againn de shíor.');
	await button(page, 'Finish · Back to Today').click();
	await expect(page).toHaveURL(/\?date=2026-04-04$/);
});

type Recorded = Window & { recording?: HTMLMediaElement };
/** Observe the real media element owned by expo-audio, without stubbing playback. */
const keepPlayer = (page: Page) => page.addInitScript(() => {
	const play = HTMLMediaElement.prototype.play;
	HTMLMediaElement.prototype.play = function () {
		Object.assign(window, { recording: this });
		return play.call(this);
	};
});
const position = (page: Page) => page.evaluate(() => (window as Recorded).recording?.currentTime ?? 0);
const seek = (page: Page, to: number) => page.evaluate(time => { (window as Recorded).recording!.currentTime = time; }, to);

test('recordings start only on request, follow the beads and paintings and stop on exit', async ({ page }) => {
	const media: string[] = [];
	page.on('request', r => { if (r.url().includes('.m4a')) media.push(r.url()); });
	await keepPlayer(page);
	await page.goto('/rosary?date=2026-12-08');
	await button(page, 'Skip to First decade').click(start);
	await button(page, 'Next: Hail Mary 1 of 10').click();
	expect(media).toEqual([]);
	await button(page, 'Play Verbum Gloriae').click();
	await expect.poll(() => position(page)).toBeGreaterThan(468);
	expect(await position(page)).toBeLessThan(500);
	await expect.poll(() => page.evaluate(() => navigator.mediaSession.metadata?.artist)).toBe('Verbum Gloriae');
	await expect(page.locator('body')).toContainText('Ave María, grátia plena');
	await button(page, 'Forward 15 seconds').click();
	await expect.poll(() => position(page)).toBeGreaterThan(483);
	await button(page, 'Back 15 seconds').click();
	await expect.poll(() => position(page)).toBeLessThan(480);
	// Seek just before a real transition and let the player cross it.
	await seek(page, 506.8);
	await expect(bead(page, 'Hail Mary 2 of 10')).toBeVisible();
	await seek(page, 924.3);
	await expect(page.getByRole('img', { name: 'The Scourging at the Pillar' })).toBeVisible();
	await button(page, 'Pause Verbum Gloriae').click();
	await choose(page, 'Rosary recording', 'Gregorian Chant');
	await button(page, 'Play Gregorian Chant').click();
	await expect.poll(() => position(page)).toBeGreaterThan(1400);
	await expect(page.getByText(/Secúndum Mystérium/)).toBeVisible();
	await goTo(page, 'Today');
	await expect.poll(() => page.evaluate(() => (window as Recorded).recording?.paused)).toBe(true);
});

for (const width of [390, 1280]) {
	test(`the recording's position can be dragged, and opens the bead it reaches, at ${width}px`, async ({ page }) => {
		await keepPlayer(page);
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/rosary?date=2026-12-08&step=mystery-1');
		await button(page, 'Play Verbum Gloriae').click(start);
		await expect.poll(() => position(page)).toBeGreaterThan(0);
		if (onPhone(page)) await options(page).click();
		const slider = page.getByRole('slider', { name: 'Place in the recording' });
		await expect(slider).toBeEnabled();
		const { x, y, width: across, height } = (await slider.boundingBox())!;
		const max = Number(await slider.getAttribute('max'));
		await page.mouse.move(x + across * (Number(await slider.inputValue()) / max), y + height / 2);
		await page.mouse.down();
		await page.mouse.move(x + across * 0.6, y + height / 2, { steps: 8 });
		await page.mouse.up();
		await expect.poll(() => position(page)).toBeGreaterThan(max * 0.55);
		expect(await position(page)).toBeLessThan(max * 0.65);
		// Single-clicking the bar jumps straight there without needing a drag.
		await page.mouse.click(x + across * 0.25, y + height / 2);
		await expect.poll(() => position(page)).toBeGreaterThan(max * 0.18);
		expect(await position(page)).toBeLessThan(max * 0.35);
		// Dragging and letting go outside the bar still commits the seek.
		await page.mouse.move(x + across * 0.25, y + height / 2);
		await page.mouse.down();
		await page.mouse.move(x + across * 0.72, Math.max(4, y - 40), { steps: 4 });
		await page.mouse.up();
		await expect.poll(() => position(page)).toBeGreaterThan(max * 0.65);
		expect(await position(page)).toBeLessThan(max * 0.8);
		if (onPhone(page)) await button(page, 'Close').click();
		await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('The Agony in the Garden');
		// The keyboard moves it too.
		if (onPhone(page)) return;
		const at = await position(page);
		await slider.press('Home');
		await expect.poll(() => position(page)).toBeLessThan(at / 2);
	});
}

test('turning the day on Rosary keeps keyboard focus on the header arrow', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto('/rosary?date=2026-12-08');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('The opening prayers', start);
	await expect(chooser(page, 'Mysteries', 'Sorrowful')).toBeVisible();
	await button(page, 'Next day').focus();
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/rosary\?date=2026-12-09$/);
	await expect(chooser(page, 'Mysteries', 'Glorious')).toBeVisible();
	await expect(button(page, 'Next day')).toBeFocused();
});
