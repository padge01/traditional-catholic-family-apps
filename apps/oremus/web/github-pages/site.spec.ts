// The assembled GitHub Pages site (pnpm pages:build), as Pages serves it at traditionathome.com: Oremus in its folder, no
// rewrites, the 404 page for any other address.
import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';

const GREGORIAN_CUES: typeof import('../../content/src/gregorian-rosary.json') = createRequire(import.meta.url)('../../content/src/gregorian-rosary.json');
const OREMUS = '/oremus/';
const SECTIONS = ['', 'rosary', 'mass', 'office', 'prayers', 'calendar', 'jesse-tree', 'about'];
const noon = '2026-12-11T12:00:00-08:00';

/** Errors on the page. A plain-text licence makes the browser ask for the site's /favicon.ico, which it does not have. */
function watchErrors(page: Page) {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	page.on('console', (message) => {
		const { url } = message.location();
		if (message.type() === 'error' && new URL(url || 'http://127.0.0.1:5393/x').pathname !== '/favicon.ico') errors.push(`${message.text()} ${url}`);
	});
	return errors;
}

test('the front page lists Oremus with its install page, Storybook as coming soon, and the privacy page', async ({ page, request }) => {
	const errors = watchErrors(page);
	await page.goto('');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Traditional Catholic Family Apps');
	await expect(page.getByRole('link', { name: 'Open Oremus' })).toHaveAttribute('href', OREMUS);
	await expect(page.locator('section', { has: page.getByRole('heading', { name: 'Storybook' }) })).toContainText('Coming soon');
	await expect(page.getByRole('link', { name: /storybook/i })).toHaveCount(0);
	const support = page.getByRole('contentinfo').getByRole('link', { name: 'Buy me a coffee on Ko-fi' });
	await expect(support).toHaveAttribute('href', 'https://ko-fi.com/padge01');
	await expect(page.getByText('All donations go to my parish church.')).toBeVisible();
	await support.locator('img').evaluate((icon: HTMLImageElement) => icon.decode());
	expect(await page.evaluate(() => performance.getEntriesByType('resource').every(entry => new URL(entry.name).origin === location.origin))).toBe(true);
	for (const old of ['storybook/media/', 'oremus/breviary/', 'oremus/missal/']) expect((await request.get(old)).status(), old).toBe(404);

	await page.getByRole('link', { name: 'Install on a phone or TV' }).click();
	await expect(page).toHaveURL(/\/install\/oremus\/$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Install Oremus');
	await expect(page.getByText('6656097')).toBeVisible();
	await expect(page.getByRole('link', { name: 'oremus.apk' })).toHaveAttribute('href', 'https://github.com/padge01/traditional-catholic-family-apps/releases/latest/download/oremus.apk');
	await expect(page.getByRole('link', { name: 'oremus-roku.zip' })).toHaveAttribute('href', 'https://github.com/padge01/traditional-catholic-family-apps/releases/latest/download/oremus-roku.zip');
	await expect(page.getByRole('link', { name: 'Open Oremus' })).toHaveAttribute('href', OREMUS);
	expect((await request.get('install/oremus')).url()).toMatch(/\/install\/oremus\/$/);
	await page.getByRole('link', { name: 'Traditional Catholic Family Apps' }).click();

	await page.getByRole('link', { name: 'Privacy' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Oremus privacy policy');
	await expect(page.locator('main')).not.toContainText('SSPX');
	await page.goBack();
	await page.getByRole('link', { name: 'Open Oremus' }).click();
	await expect(page).toHaveURL(new RegExp(`${OREMUS}$`));
	await expect(page.locator('header h1')).not.toBeEmpty();
	expect(errors).toEqual([]);
});

test('the demo loads only on request and releases the player on close', async ({ page, request }) => {
	const errors = watchErrors(page);
	const movie = '/assets/oremus-demo.mp4';
	// Simulate a returning phone that still has the unversioned stylesheet cached.
	await page.setViewportSize({ width: 390, height: 844 });
	await page.route('**/site.css', route => route.fulfill({ contentType: 'text/css', body: '' }));
	const requests: string[] = [];
	page.on('request', req => {
		if (new URL(req.url()).pathname === movie) requests.push(req.url());
	});
	await page.goto('');
	await expect(page.locator('link[rel="stylesheet"]')).toHaveAttribute('href', /^\/site\.css\?v=[a-f0-9]+$/);
	const watch = page.getByRole('button', { name: 'Watch demo' });
	await expect(watch).toHaveAttribute('aria-expanded', 'false');
	expect(requests).toHaveLength(0);
	const sample = await request.get(movie, { headers: { Range: 'bytes=0-31' } });
	expect(sample.status()).toBe(206);
	expect(sample.headers()['content-type']).toBe('video/mp4');
	expect((await sample.body()).toString('ascii', 4, 8)).toBe('ftyp');

	// Browser builds without H.264 cannot decode the MP4.
	if (await page.locator('video').evaluate((v: HTMLVideoElement) => v.canPlayType('video/mp4; codecs="avc1.64001f, mp4a.40.2"'))) {
		await watch.click();
		const video = page.getByRole('region', { name: 'Oremus' }).locator('video');
		await expect(video).toBeVisible();
		await expect(page.locator('a[download]')).toHaveCount(0);
		const bounds = (await video.boundingBox())!;
		expect(bounds.x).toBeGreaterThanOrEqual(0);
		expect(bounds.x + bounds.width).toBeLessThanOrEqual(390);
		expect(bounds.width / bounds.height).toBeCloseTo(16 / 9, 1);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
		await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0);
		await video.evaluate((v: HTMLVideoElement) => { v.currentTime = 41; });
		await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(41);
		for (const [width, height] of [[844, 390], [390, 844]]) {
			await page.setViewportSize({ width, height });
			await expect(video).toBeInViewport({ ratio: 0.999 });
			expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(false);
		}
		await page.keyboard.press('Escape');
		await expect(video).toBeHidden();
		await expect(watch).toBeFocused();
		await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused && v.networkState === v.NETWORK_EMPTY)).toBe(true);
		await watch.click();
		await page.getByRole('button', { name: 'Close demo' }).click();
		await expect(video).toBeHidden();
	}
	expect(errors).toEqual([]);
});

test('every section opens at its own address, with or without the final slash, and a deep link opens its day', async ({ page }) => {
	const errors = watchErrors(page);
	await page.clock.setFixedTime('2026-12-10T12:00:00-08:00');
	for (const section of SECTIONS) {
		for (const path of section ? [section, `${section}/`] : ['']) {
			const response = await page.goto(`oremus/${path}?date=2026-12-11`);
			expect(response?.status(), path).toBe(200);
			await expect(page.locator('header h1')).toHaveText('St. Damasus');
			await expect(page.locator('main')).not.toContainText(/Not found|could not be opened/);
		}
	}
	await page.goto('oremus/mass?date=2026-12-25&view=full');
	await expect(page.locator('#part-title')).toBeVisible();
	await page.goto('oremus/office?date=2026-12-24&hour=vespers');
	await expect(page.locator('#part-title')).toBeVisible();
	await page.goto('oremus/calendar?date=2026-12-25');
	await page.getByRole('link', { name: 'About', exact: true }).click();
	await expect(page).toHaveURL(new RegExp(`${OREMUS}about\\?`));
	await page.getByRole('link', { name: 'Oremus licence' }).click();
	await expect(page.locator('body')).toContainText('Permission is hereby granted');
	expect(errors).toEqual([]);
});

test('an unknown address is a real 404 that leads back, and so is a missing file', async ({ page, request }) => {
	for (const path of ['oremus/nowhere', 'nowhere/at/all']) {
		const errors = watchErrors(page);
		const response = await page.goto(path);
		expect(response?.status(), path).toBe(404);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Not found');
		await expect(page.getByRole('link', { name: 'Open Oremus' })).toHaveAttribute('href', OREMUS);
		// The browser reports the page's own 404; nothing else on it may fail.
		expect(errors.filter(error => !error.endsWith(` ${response!.url()}`)), path).toEqual([]);
	}
	await page.getByRole('link', { name: 'Open Oremus' }).click();
	await expect(page.locator('header h1')).not.toBeEmpty();

	for (const path of ['oremus/media/sounds/missing.m4a', 'oremus/assets/missing.js', 'oremus/content/missal/none.json', 'oremus/0000000000000000/manifest.json', 'oremus/breviary/2026/01.json']) {
		const response = await request.get(path);
		expect(response.status(), path).toBe(404);
		expect(await response.text(), path).not.toContain('__reactRouterContext');
	}
	const folder = await request.get('oremus', { maxRedirects: 0 });
	expect(folder.status()).toBe(301);
	expect(folder.headers().location).toBe(OREMUS);
	const section = await request.get('oremus/rosary?date=2026-12-11', { maxRedirects: 0 });
	expect(section.headers().location).toBe(`${OREMUS}rosary/?date=2026-12-11`);
});

test('installed from its folder, Oremus reopens offline with today\'s readings', async ({ page, context }) => {
	await page.clock.setFixedTime(noon);
	await page.goto('oremus/');
	await expect(page.locator('header h1')).toHaveText('St. Damasus');
	await page.getByRole('link', { name: 'About', exact: true }).click();
	await expect(page.locator('[data-offline="ready"]')).toBeAttached({ timeout: 20000 });
	expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.scope)).toBe(`http://127.0.0.1:5393${OREMUS}`);
	const manifest = await (await page.request.get('oremus/manifest.webmanifest')).json();
	expect([manifest.start_url, manifest.scope]).toEqual([OREMUS, OREMUS]);
	await context.setOffline(true);
	for (const path of ['oremus/', 'oremus/mass?date=2026-12-12&view=full', 'oremus/office?date=2026-12-11&hour=compline', 'oremus/rosary?step=mystery-1']) {
		await page.goto(path);
		await expect(page.locator('header h1')).not.toBeEmpty();
	}
	await page.goto('oremus/somewhere-new');
	await expect(page.locator('main')).toContainText('That page or day is not in Oremus');
	await page.goto('oremus/mass?date=2026-12-11');
	await expect(page.locator('#part-title')).toBeVisible();
	await page.goto('oremus/rosary?step=mystery-1');
	await expect(page.locator('#mystery-1')).toContainText('Meditation:');
});

test('the recordings play and seek from the site\'s one copy', async ({ page }) => {
	const errors = watchErrors(page);
	await page.goto('oremus/rosary?date=2026-12-11&set=joyful');
	await page.getByRole('combobox', { name: 'Recording' }).click();
	await page.getByRole('option', { name: /Monastic Choir/ }).click();
	const audio = page.locator('main audio');
	await expect(audio).toHaveAttribute('src', `${OREMUS}media/sounds/rosary-gregorian.m4a`);
	await audio.evaluate((player: HTMLAudioElement) => player.play());
	await expect.poll(() => audio.evaluate((player: HTMLAudioElement) => player.currentTime)).toBeGreaterThan(0.1);
	expect(await audio.evaluate((player: HTMLAudioElement) => player.duration)).toBeCloseTo(GREGORIAN_CUES.joyful.duration, 0);
	await audio.evaluate((player: HTMLAudioElement, time) => { player.currentTime = time; }, GREGORIAN_CUES.joyful.steps['m5:hm10'][0]! + 1);
	await expect(page.locator('#mystery-5')).toBeVisible();
	await expect(page.getByRole('status')).toHaveText('Hail Mary 10 of 10');
	await audio.evaluate((player: HTMLAudioElement) => player.pause());

	await page.getByRole('button', { name: /Sacred chant/ }).click();
	const dialog = page.getByRole('dialog');
	const chant = page.locator('audio[data-chant-player]');
	await dialog.getByRole('button').filter({ hasText: /Salve Regina/ }).first().click();
	await expect.poll(() => chant.evaluate((player: HTMLAudioElement) => !player.paused && player.currentTime > 0.1)).toBe(true);
	expect(await chant.evaluate((player: HTMLAudioElement) => new URL(player.currentSrc).pathname)).toMatch(new RegExp(`^${OREMUS}media/sounds/chant-[\\w-]+\\.m4a$`));
	await dialog.getByRole('button', { name: /Silence/ }).click();
	expect(errors).toEqual([]);
});

for (const width of [390, 1024, 1440]) {
	for (const colorScheme of ['light', 'dark'] as const) {
		test(`the site at ${width}px in ${colorScheme} mode`, async ({ page }, testInfo) => {
			const errors = watchErrors(page);
			await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
			await page.emulateMedia({ colorScheme });
			await page.clock.setFixedTime('2026-12-10T12:00:00-08:00');
			await page.goto('');
			await page.evaluate(() => document.fonts.ready);
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
			await page.screenshot({ path: testInfo.outputPath(`${width}-${colorScheme}-front.png`), fullPage: true });
			await page.goto('install/oremus/');
			await page.evaluate(() => document.fonts.ready);
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
			await page.screenshot({ path: testInfo.outputPath(`${width}-${colorScheme}-install.png`), fullPage: true });
			await page.goto('privacy.html');
			await page.evaluate(() => document.fonts.ready);
			await expect(page.getByRole('link', { name: 'Plausible Community Edition' })).toBeVisible();
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
			await page.screenshot({ path: testInfo.outputPath(`${width}-${colorScheme}-privacy.png`), fullPage: true });
			expect(errors).toEqual([]);
			await page.goto('nowhere');
			await page.screenshot({ path: testInfo.outputPath(`${width}-${colorScheme}-404.png`) });
			errors.length = 0;
			for (const section of SECTIONS) {
				const part = section === 'rosary' ? '&step=mystery-1' : '';
				await page.goto(`oremus/${section}?date=2026-12-11${part}`);
				await expect(page.locator('main')).toContainText(/\w+/);
				await expect(page.locator('main')).not.toContainText(/Not found|could not be opened|Picture unavailable/);
				await page.evaluate(() => document.fonts.ready);
				await page.evaluate(() => Promise.all([...document.images].filter((image) => {
					const bounds = image.getBoundingClientRect();
					return image.loading !== 'lazy' || (bounds.bottom > 0 && bounds.top < innerHeight && bounds.width > 0);
				}).map((image) => image.decode())));
				expect(await page.evaluate(() => document.getElementById('page')!.scrollWidth), section).toBeLessThanOrEqual(width);
				await page.screenshot({ path: testInfo.outputPath(`${width}-${colorScheme}-${section || 'today'}.png`), animations: 'disabled' });
			}
			expect(errors).toEqual([]);
		});
	}
}
