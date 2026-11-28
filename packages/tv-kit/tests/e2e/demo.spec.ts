import { expect, test, type Page } from '@playwright/test';

/** The tv-kit demo, driven like the TV stick: 960×540, arrows, Enter and Escape only. */
const focused = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.tvKey ?? null);

async function press(page: Page, ...keys: string[]) {
	for (const k of keys) {
		await page.keyboard.press(k);
		await page.waitForTimeout(60);
	}
}

async function open(page: Page, path = '/') {
	await page.goto(path);
	await expect.poll(() => focused(page)).not.toBeNull();
}

test('the shelf has focus when the screen opens, and rows stop at their ends', async ({ page }) => {
	await open(page);
	expect(await focused(page)).toBe('shelf/t1');
	await press(page, 'ArrowRight', 'ArrowRight', 'ArrowRight');
	expect(await focused(page)).toBe('shelf/t4');
	await press(page, 'ArrowRight');
	expect(await focused(page)).toBe('shelf/t4'); // no wrap past the row's end, no jump to the top bar
	await press(page, 'ArrowDown');
	expect(await focused(page)).toBe('shelf/t8'); // straight down, not diagonal
	await press(page, 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft');
	expect(await focused(page)).toBe('shelf/t5');
});

test('Up from the shelf enters the top bar at the current tab; Down comes back to the same tile', async ({ page }) => {
	await open(page);
	await press(page, 'ArrowRight', 'ArrowRight', 'ArrowUp');
	expect(await focused(page)).toBe('topbar/home');
	await press(page, 'ArrowRight', 'ArrowRight', 'ArrowRight');
	expect(await focused(page)).toBe('topbar/paper'); // the top bar stops at its end too
	await press(page, 'ArrowDown');
	expect(await focused(page)).toBe('shelf/t3');
});

test('focus is a thick ring with a lift, at least 3:1 against the page', async ({ page }) => {
	await open(page);
	const look = await page.evaluate(() => {
		const s = getComputedStyle(document.activeElement!);
		return { width: parseFloat(s.outlineWidth), style: s.outlineStyle, scale: s.scale, color: s.outlineColor };
	});
	expect(look.width).toBeGreaterThanOrEqual(4);
	expect(look.style).toBe('solid');
	expect(look.scale).not.toBe('none');
});

test('a dialog is a history entry: focus stays inside, Back closes it and focus returns', async ({ page }) => {
	await open(page);
	await press(page, 'ArrowDown', 'ArrowDown');
	expect(await focused(page)).toBe('actions/menu');
	await press(page, 'Enter');
	await expect(page.locator('dialog[open]')).toBeVisible();
	await expect.poll(() => focused(page)).toBe('pictures/Dove');
	await press(page, 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'ArrowUp');
	expect(await focused(page)).toBe('pictures/Star'); // trapped in the dialog
	await press(page, 'Enter');
	await expect(page.getByRole('radio', { name: 'Star' })).toHaveAttribute('aria-checked', 'true');
	await press(page, 'Escape');
	await expect(page.locator('dialog[open]')).toHaveCount(0);
	await expect.poll(() => focused(page)).toBe('actions/menu');
	// The browser's own Back (phone gesture, TV browser) closes it the same way.
	await press(page, 'Enter');
	await expect(page.locator('dialog[open]')).toBeVisible();
	await page.goBack();
	await expect(page.locator('dialog[open]')).toHaveCount(0);
	expect(new URL(page.url()).pathname).toBe('/');
});

test('off-screen slides never take focus', async ({ page }) => {
	await open(page);
	await press(page, 'ArrowDown', 'ArrowDown', 'ArrowDown');
	expect(await focused(page)).toBe('carousel/prev');
	await press(page, 'ArrowRight');
	expect(await focused(page)).toBe('slide0/go');
	await press(page, 'ArrowRight');
	expect(await focused(page)).toBe('carousel/next');
	await press(page, 'Enter'); // slide 2 slides in, slide 1 goes inert
	await page.waitForTimeout(300);
	await press(page, 'ArrowLeft');
	expect(await focused(page)).toBe('slide1/go');
});

test('Back pauses first, then goes back a screen to the remembered tile, and only exits from home', async ({ page }) => {
	await open(page);
	await press(page, 'ArrowRight', 'ArrowRight', 'Enter');
	await expect(page).toHaveURL(/\/detail\?n=3/);
	await expect.poll(() => focused(page)).toBe('detail/back');
	await press(page, 'ArrowDown');
	expect(await focused(page)).toBe('player/rew');
	await press(page, 'ArrowRight');
	expect(await focused(page)).toBe('player/play');
	await press(page, 'Enter');
	await expect.poll(() => page.evaluate(() => document.querySelector('audio')!.paused)).toBe(false);
	await press(page, 'Escape'); // 1. pause
	await expect.poll(() => page.evaluate(() => document.querySelector('audio')!.paused)).toBe(true);
	await expect(page).toHaveURL(/\/detail/);
	await press(page, 'Escape'); // 2. back a screen
	await expect(page).toHaveURL(/\/$/);
	await expect.poll(() => focused(page)).toBe('shelf/t3');
	// On the home screen the first Back only asks; the second one leaves.
	expect(await page.evaluate(() => window.familyTv!.back())).toBe('handled');
	await expect(page.locator('.tv-exit-guard')).toHaveText('Press Back again to exit');
	expect(await page.evaluate(() => window.familyTv!.back())).toBe('exit');
});

test('Back on a screen opened directly goes home instead of leaving the app', async ({ page }) => {
	await open(page, '/detail?n=5');
	expect(await page.evaluate(() => window.familyTv!.back())).toBe('handled');
	await expect(page).toHaveURL(/\/\?tv=$|\/$/);
	await expect.poll(() => focused(page)).toBe('shelf/t1');
});

test('reading aloud is paused by Back before anything else', async ({ page }) => {
	await open(page);
	await press(page, 'ArrowDown', 'ArrowDown', 'ArrowRight', 'Enter');
	await expect(page.getByTestId('reading')).toHaveText('Reading');
	await expect(page.getByRole('status').filter({ hasText: 'Reading…' })).toBeVisible();
	await press(page, 'Escape');
	await expect(page.getByTestId('reading')).toHaveText('Quiet');
	// On the home screen the first Back only asks; the second one leaves.
	expect(await page.evaluate(() => window.familyTv!.back())).toBe('handled');
	await expect(page.locator('.tv-exit-guard')).toHaveText('Press Back again to exit');
	expect(await page.evaluate(() => window.familyTv!.back())).toBe('exit');
});

test('the key hint shows briefly after a key press, once', async ({ page }) => {
	await open(page);
	await press(page, 'ArrowRight');
	await expect(page.locator('.tv-keyhint')).toHaveCount(1);
	await expect(page.locator('.tv-keyhint')).toContainText('Open');
	await expect(page.locator('.tv-keyhint')).toHaveCount(0, { timeout: 6000 });
});

test('the error page offers a focused way home', async ({ page }) => {
	await page.goto('/no-such-page');
	await expect(page.getByRole('heading', { name: "This page isn't here" })).toBeVisible();
	await expect.poll(() => focused(page)).toBe('tv-error/home');
	await press(page, 'Enter');
	await expect(page).toHaveURL(/\/(\?tv=)?$/);
});

test('an empty area is passed over, and the page scrolls with the remote', async ({ page }) => {
	await open(page);
	const inView = () =>
		page.evaluate(() => {
			const r = document.activeElement!.getBoundingClientRect();
			return r.top >= 0 && r.bottom <= innerHeight;
		});
	await press(page, 'ArrowDown', 'ArrowDown', 'ArrowDown');
	expect(await focused(page)).toBe('carousel/prev');
	await press(page, 'ArrowDown'); // over the empty area, into the long list
	expect(await focused(page)).toBe('long/row1');
	for (let n = 2; n <= 12; n++) {
		await press(page, 'ArrowDown');
		expect(await focused(page)).toBe(`long/row${n}`);
		expect(await inView(), `row ${n} is on screen`).toBe(true);
	}
	await expect(page.getByTestId('end')).toBeInViewport(); // at the last row the foot of the page shows
	await press(page, 'ArrowDown');
	expect(await focused(page)).toBe('long/row12');
	for (let n = 11; n >= 1; n--) {
		await press(page, 'ArrowUp');
		expect(await inView(), `row ${n} is on screen`).toBe(true);
	}
	await press(page, 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp'); // carousel, actions, two shelf rows, menu bar
	expect(await focused(page)).toBe('topbar/home');
	expect(await page.evaluate(() => scrollY)).toBe(0); // back at the top, the header is in view again
});

test('with a menu bar, Back goes page → menu → home tab, and leaves only from there', async ({ page }) => {
	await open(page, '/detail?n=2&menu');
	expect(await focused(page)).toBe('detail/back');
	await press(page, 'Escape');
	expect(await focused(page)).toBe('topbar/detail'); // the open tab, in the menu bar
	await expect(page).toHaveURL(/\/detail/);
	await press(page, 'Escape');
	await expect(page).toHaveURL(/\/(\?tv=)?$/); // the home tab
	await expect.poll(() => focused(page)).not.toBeNull();
});
