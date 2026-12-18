import { expect, test, type Page } from '@playwright/test';

const site = 'https://traditionathome.com';
const endpoint = new URL(process.env.PLAUSIBLE_EVENT_URL || 'https://analytics.invalid/event').href;
test.use({ serviceWorkers: 'block' });
// A picture may still be on its way when a test is over.
test.afterEach(({ page }) => page.unrouteAll({ behavior: 'ignoreErrors' }));

// Serve the release under its real origin without contacting the live site, GitHub or Plausible.
async function capture(page: Page) {
	const events: { n: string; d: string; u: string; r?: string | null }[] = [];
	const errors: string[] = [];
	page.on('pageerror', error => errors.push(error.message));
	await page.addInitScript(() => {
		// Plausible's documented test override for automated browsers.
		Object.assign(window, { __plausible: true });
	});
	await page.route('**/*', async route => {
		const req = route.request();
		const url = new URL(req.url());
		if (url.origin === site) {
			const response = await page.request.get(url.pathname + url.search);
			return route.fulfill({ response });
		}
		if (req.url() === endpoint) {
			events.push(JSON.parse(req.postData()!));
			if (req.headers().referer !== site + '/') errors.push('Unexpected Referer ' + req.headers().referer);
			return route.fulfill({ status: 202, headers: { 'Access-Control-Allow-Origin': '*' } });
		}
		errors.push(req.url());
		return route.abort();
	});
	return { events, errors };
}

test('counts visits and demo playback, stripping referral paths and query strings', async ({ page }) => {
	const { events, errors } = await capture(page);
	await page.goto(site + '/?example=private#private', { referer: 'https://t.co/private?x=private' });
	await expect.poll(() => events.length).toBe(1);
	for (const event of ['playing', 'pause', 'playing', 'ended', 'playing', 'emptied', 'playing']) {
		await page.locator('#demo').dispatchEvent(event);
	}
	await expect.poll(() => events.map(e => e.n)).toEqual(['pageview', 'Demo started', 'Demo finished', 'Demo started', 'Demo started']);
	for (const event of events) expect(event).toEqual({
		n: event.n, v: expect.any(Number), u: site + '/', d: 'traditionathome.com', r: 'https://t.co'
	});
	expect(errors).toEqual([]);
});

test('counts the two TV links as clicks, with no destination or install claim', async ({ page }) => {
	const { events, errors } = await capture(page);
	await page.goto(site + '/install/oremus/');
	await page.evaluate(() => document.addEventListener('click', e => e.preventDefault()));
	await page.getByRole('link', { name: 'oremus.apk' }).click();
	await page.getByRole('link', { name: 'oremus-roku.zip' }).click();
	await expect.poll(() => events.map(e => e.n)).toEqual(['pageview', 'Android TV download click', 'Roku download click']);
	expect(events.every(e => e.u === site + '/install/oremus/')).toBe(true);
	expect(JSON.stringify(events)).not.toContain('github');
	expect(errors).toEqual([]);
});

test('one visit per Oremus load, even with deep links, prayer navigation and install notifications', async ({ page }) => {
	const { events, errors } = await capture(page);
	await page.goto(site + '/oremus/?date=2026-12-05');
	await expect.poll(() => events.length).toBe(1);
	await page.getByRole('link', { name: 'Rosary', exact: true }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('The opening prayers');
	await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
	await expect.poll(() => events.map(e => e.n)).toEqual(['pageview', 'Oremus web install']);
	await page.goto(site + '/oremus/office/?date=2026-12-10&hour=compline#private', { referer: site + '/oremus/rosary/' });
	await expect.poll(() => events.filter(e => e.n !== 'engagement').length).toBe(3);
	expect(events.every(e => e.u === site + '/oremus/' && !e.r)).toBe(true);
	expect(JSON.stringify(events)).not.toMatch(/2026|rosary|office|compline|private/);
	expect(errors).toEqual([]);
});

test('no analytics on other hosts, on the privacy page or with an opt-out signal', async ({ page, baseURL }) => {
	const { events, errors } = await capture(page);
	await page.route(baseURL + '**', route => route.continue());
	await page.goto(baseURL!);
	await page.goto(site + '/privacy.html');
	await page.addInitScript(() => Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }));
	await page.goto(site + '/');
	await page.locator('#demo').dispatchEvent('playing');
	expect(events).toEqual([]);
	expect(errors).toEqual([]);
});
