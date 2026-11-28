import { expect, test, type Page } from '@playwright/test';
import { ready, rings } from '@family/tv-kit/testing';

/**
 * The ring around whatever the remote is on, on the screens the walk does not open itself (drawers,
 * dialogs, the beads, an open prayer): it is never cut off by a list's edge, and never lies over the
 * thing beside it.
 */
const focused = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('[data-tv-key]')?.dataset.tvKey ?? null);
const focus = async (page: Page, key: string) => {
	await page.evaluate((k) => window.familyTv!.focus(k), key);
	await page.waitForTimeout(90);
};
const ok = async (page: Page) => {
	await page.keyboard.press('Enter');
	await page.waitForTimeout(350);
};

test.beforeEach(async ({ context }) => {
	await context.route('**/*', (route) => (route.request().method() === 'GET' ? route.continue() : route.abort()));
	await context.addInitScript(() => localStorage.setItem('oremus:rosary:quiet', '1'));
});

test('the chant drawer, with something playing', async ({ page }) => {
	await page.goto('/prayers?tv');
	await ready(page);
	await focus(page, 'topbar/music');
	await ok(page);
	await focus(page, 'dialog-music/palestrina-salve');
	await ok(page);
	expect(await rings(page)).toEqual([]);
});

test('an open prayer', async ({ page }) => {
	await page.goto('/prayers?tv');
	await ready(page);
	await focus(page, 'grid/st-michael');
	await ok(page);
	expect(await rings(page)).toEqual([]);
});

test('Today, and its picture opened', async ({ page }) => {
	await page.goto('/?date=2026-11-27&tv');
	await ready(page);
	expect.soft(await rings(page), 'Today').toEqual([]);
	await focus(page, 'today/picture');
	await ok(page);
	expect.soft(await rings(page), 'the open picture').toEqual([]);
});

test('the Rosary: the start, one decade, the beads, the list after, and a litany page', async ({ page }) => {
	await page.goto('/rosary?date=2026-10-07&tv');
	await ready(page);
	expect.soft(await rings(page), 'the start').toEqual([]);

	await focus(page, 'start/decade');
	await ok(page);
	expect.soft(await rings(page), 'one decade').toEqual([]);
	await page.keyboard.press('Escape');
	await expect.poll(() => focused(page)).toBe('start/decade');
	await page.waitForTimeout(400); // the dialog has gone, and the start takes the remote again

	await focus(page, 'start/begin');
	await ok(page);
	await expect.poll(() => focused(page)).toBe('room/surface');
	expect.soft(await rings(page), 'the beads').toEqual([]);

	await focus(page, 'chapters/c6');
	await ok(page);
	await focus(page, 'transport/next');
	await ok(page);
	await ok(page);
	await expect.poll(() => focused(page)).toBe('after/p0');
	expect.soft(await rings(page), 'the list after the Rosary').toEqual([]);

	await focus(page, 'after/p0');
	await ok(page);
	expect.soft(await rings(page), 'a litany page').toEqual([]);
});
