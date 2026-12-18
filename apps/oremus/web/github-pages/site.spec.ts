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
	await expect(page.getByRole('heading', { level: 1 })).not.toBeEmpty();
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

const feast = (page: Page) => page.getByRole('heading', { level: 1 });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('every section opens at its own address, with or without the final slash, and a deep link opens its day', async ({ page }) => {
	test.slow();
	const errors = watchErrors(page);
	page.on('response', response => {
		if (response.status() >= 400 || !new URL(response.url()).pathname.startsWith(OREMUS)) errors.push(response.url());
	});
	await page.clock.setFixedTime('2026-12-10T12:00:00-08:00');
	for (const section of SECTIONS) {
		for (const path of section ? [section, `${section}/`] : ['']) {
			const response = await page.goto(`oremus/${path}?date=2026-12-11`);
			expect(response?.status(), path).toBe(200);
			await expect(page).toHaveTitle('Oremus');
			await expect(feast(page)).not.toHaveText('Not found');
			// Every section shows the day asked for; the Mass names it in its heading.
			if (!section || section === 'mass') await expect(feast(page)).toHaveText('St. Damasus');
			else await expect(page.getByRole('group', { name: 'The day' })).toContainText('St. Damasus');
		}
	}
	await page.goto('oremus/mass?date=2026-12-25&view=full');
	await expect(page.getByRole('heading', { level: 2 })).toBeVisible();
	await page.goto('oremus/office?date=2026-12-24&hour=vespers');
	await expect(feast(page)).toContainText('Vespers');
	await expect(page.getByRole('heading', { level: 2 })).toBeVisible();
	expect(errors).toEqual([]);
	await page.goto('oremus/about');
	await expect(page.getByRole('link', { name: 'Oremus licence' })).toHaveAttribute('href', 'https://traditionathome.com/oremus/licenses/Oremus.txt');
	await page.goto('oremus/licenses/Oremus.txt');
	await expect(page.locator('body')).toContainText('Permission is hereby granted');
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
	await expect(page.getByRole('link', { name: 'Rosary', exact: true })).toBeVisible();

	for (const path of ['oremus/media/sounds/missing.m4a', 'oremus/assets/missing.js', 'oremus/content/missal/none.json', 'oremus/0000000000000000/manifest.json', 'oremus/breviary/2026/01.json']) {
		const response = await request.get(path);
		expect(response.status(), path).toBe(404);
		expect(await response.text(), path).not.toContain('__EXPO_ROUTER_HYDRATE__');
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
	await expect(feast(page)).toHaveText('St. Damasus');
	await expect(page.locator('html[data-offline="ready"]')).toBeAttached({ timeout: 30000 });
	expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.scope)).toBe(`http://127.0.0.1:5393${OREMUS}`);
	const manifest = await (await page.request.get('oremus/manifest.webmanifest')).json();
	expect([manifest.start_url, manifest.scope]).toEqual([OREMUS, OREMUS]);
	for (const icon of manifest.icons) expect((await page.request.get(`oremus/${icon.src}`)).status()).toBe(200);
	await context.setOffline(true);
	await page.goto('oremus/');
	await expect(feast(page)).toHaveText('St. Damasus');
	for (const path of ['mass?date=2026-12-12&view=full', 'mass/?date=2026-12-11', 'office?date=2026-12-11&hour=compline']) {
		await page.goto(`oremus/${path}`);
		await expect(page.getByRole('heading', { level: 2 })).toBeVisible();
	}
	await page.goto('oremus/somewhere-new');
	await expect(feast(page)).toHaveText('Not found');
	await page.goto('oremus/rosary?step=mystery-1');
	await expect(page.locator('#main')).toContainText('Meditation:');
});

test('the recordings play and seek from the site\'s one copy', async ({ page }) => {
	const errors = watchErrors(page);
	// The audio package's players are not in the page, so the last one to play is kept here.
	type Recorded = Window & { recording?: HTMLMediaElement };
	await page.addInitScript(() => {
		const play = HTMLMediaElement.prototype.play;
		HTMLMediaElement.prototype.play = function () {
			(window as Recorded).recording = this;
			return play.call(this);
		};
	});
	const playing = () => page.evaluate(() => {
		const { recording } = window as Recorded;
		return recording && recording.duration > 0 && !recording.paused && recording.currentTime > 0.1 ? new URL(recording.currentSrc).pathname : '';
	});
	await page.goto('oremus/rosary?date=2026-12-11&set=joyful');
	await button(page, 'Order and options').click();
	await button(page, 'Gregorian Chant').click();
	await button(page, 'Close').click();
	await button(page, 'Play Gregorian Chant').click();
	await expect.poll(playing).toBe(`${OREMUS}media/sounds/rosary-gregorian.m4a`);
	await page.evaluate(time => { (window as Recorded).recording!.currentTime = time; }, GREGORIAN_CUES.joyful.steps['m5:hm10'][0]! + 1);
	await expect(page.getByText('Hail Mary 10 of 10', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: /^Sacred chant/ }).click();
	await page.getByRole('group', { name: 'Recordings' }).getByRole('button', { name: /Salve Regina/ }).first().click();
	await expect.poll(playing).toMatch(new RegExp(`^${OREMUS}media/sounds/chant-[\\w-]+\\.m4a$`));
	await button(page, 'Silence').click();
	expect(errors).toEqual([]);
});
