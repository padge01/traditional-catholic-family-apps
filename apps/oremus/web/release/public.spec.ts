import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';
import { PUBLIC_CHANT } from '../../content/src/chant';

const SUNG_CUES: typeof import('../../content/src/sung-rosary.json') = createRequire(import.meta.url)('../../content/src/sung-rosary.json');
const GREGORIAN_CUES: typeof import('../../content/src/gregorian-rosary.json') = createRequire(import.meta.url)('../../content/src/gregorian-rosary.json');
const noon = '2026-12-11T12:00:00-08:00';

async function gospel(page: Page) {
	await page.getByRole('tab', { name: 'Gospel' }).click();
	await expect(page.getByRole('region', { name: "The Gospel of the day's Mass" })).toBeVisible();
}

test('a first visit saves both days and the prayer book without a reload', async ({ page, context }) => {
	await page.clock.setFixedTime(noon);
	await page.goto('/');
	await expect(page.locator('header h1')).toHaveText('St. Damasus');
	await page.getByRole('link', { name: 'About', exact: true }).click();
	await expect(page.getByText('Ready for offline prayer')).toBeVisible({ timeout: 20000 });
	await context.setOffline(true);
	await page.goto('/');
	await gospel(page);
	await page.goto('/?date=2026-12-12');
	await expect(page.locator('header h1')).toContainText('Saturday');
	await gospel(page);
	await page.getByRole('link', { name: 'Read the Mass propers' }).click();
	await expect(page.locator('#part-title')).toBeVisible();
	for (const date of ['2026-12-11', '2026-12-12']) {
		await page.goto(`/mass?date=${date}&view=full`);
		await expect(page.locator('#part-title')).toBeVisible();
		await page.goto(`/office?date=${date}&hour=matins`);
		await expect(page.locator('#part-title')).toBeVisible();
		await page.getByRole('button', { name: 'Compline', exact: true }).click();
		await expect(page.getByRole('heading', { name: 'Compline · Before bed' })).toBeVisible();
	}
	await page.goto('/rosary?step=mystery-1');
	await expect(page.locator('#mystery-1')).toContainText('Meditation:');
	await page.goto('/prayers');
	await expect(page.getByText('Picture unavailable').first()).toBeVisible();
	await page.getByRole('link', { name: /Guardian Angel/ }).click();
	await expect(page.getByText('Angel of God, my guardian dear')).toBeVisible();
	await page.goto('/mass?date=2033-12-25');
	await expect(page.locator('main')).toContainText('Please reconnect');
	await page.goto('/about');
	await expect(page.getByText('Ready for offline prayer')).toBeVisible();
	await page.getByRole('link', { name: 'Oremus licence' }).click();
	await expect(page.locator('body')).toContainText('Permission is hereby granted');
});

test('the new year arrives on resume without moving a chosen day', async ({ page }) => {
	await page.clock.setFixedTime('2026-12-31T23:59:00-08:00');
	await page.goto('/');
	await expect(page.locator('header h1')).toContainText('Seventh day');
	await page.clock.setFixedTime('2027-01-01T00:01:00-08:00');
	await page.evaluate(() => window.dispatchEvent(new Event('focus')));
	await expect(page.locator('header h1')).toContainText('Circumcision');
	await page.goto('/?date=2026-12-11');
	await expect(page.locator('header h1')).toHaveText('St. Damasus');
	await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
	await expect(page.locator('header h1')).toHaveText('St. Damasus');
});

test('a Rosary in progress keeps its date and count past midnight', async ({ page }) => {
	await page.clock.setFixedTime(noon);
	await page.goto('/rosary?step=mystery-1');
	const first = page.getByRole('group', { name: 'The first decade' });
	await first.getByRole('button', { name: /Add one Hail Mary/ }).click();
	await page.clock.setFixedTime('2026-12-12T00:01:00-08:00');
	await page.evaluate(() => window.dispatchEvent(new Event('focus')));
	const order = page.getByRole('navigation', { name: 'The order of the Rosary' });
	await order.getByRole('button', { name: 'Second decade' }).click();
	await expect(page).toHaveURL(/date=2026-12-11/);
	await order.getByRole('button', { name: /First decade/ }).click();
	await expect(first).toContainText('1 of 10');
});

test('the final day never requests an unbuilt year', async ({ page }) => {
	const years: string[] = [];
	page.on('request', (request) => { if (request.url().includes('/calendar/2041')) years.push(request.url()); });
	await page.clock.setFixedTime('2040-12-31T12:00:00-08:00');
	await page.goto('/');
	await gospel(page);
	await page.getByRole('link', { name: 'About', exact: true }).click();
	await expect(page.getByText('Ready for offline prayer')).toBeVisible({ timeout: 20000 });
	expect(years).toEqual([]);
});

test('public navigation and correction details do not expose the host or private media', async ({ page, request, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	expect(await (await request.get('/chant.json')).json()).toEqual(PUBLIC_CHANT);
	expect((await request.get('/audio/audit-marker.mp3')).status()).toBe(404);
	await page.goto('/mass?date=2026-12-08&part=2');
	await expect(page.locator('#part-title')).toBeVisible();
	await expect(page.getByRole('link', { name: 'Office' })).toBeVisible();
	await expect(page.getByRole('button', { name: /Sacred chant/ })).toBeVisible();
	await page.getByRole('link', { name: 'About', exact: true }).click();
	await page.getByRole('button', { name: 'Copy details' }).click();
	await expect(page.getByText('Details copied.')).toBeVisible();
	expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^Oremus · Mass · Tuesday, December 8, 2026 · Build \d+$/);
});

test('every public chant plays and stops', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: /Sacred chant/ }).click();
	const dialog = page.getByRole('dialog');
	const audio = page.locator('audio[data-chant-player]');
	expect(PUBLIC_CHANT.tracks).toHaveLength(17);
	for (const track of PUBLIC_CHANT.tracks) {
		await dialog.getByText(track.label, { exact: true }).click();
		await expect.poll(() => audio.evaluate((player: HTMLAudioElement, file) =>
			player.currentSrc.endsWith(file) && !player.paused && player.currentTime > 0.1, track.file)).toBe(true);
	}
	await dialog.getByRole('button', { name: /Silence/ }).click();
	await expect(audio).toHaveJSProperty('paused', true);
});

test('the sung Latin Rosaries seek to the last decade and closing prayers', async ({ page }) => {
	const rosaries = [
		...Object.entries(SUNG_CUES).map(([set, cues]) => ({ set, cues, voice: 'verbum-gloriae', file: `rosary-${set}` })),
		{ set: 'joyful', cues: GREGORIAN_CUES.joyful, voice: 'gregorian', file: 'rosary-gregorian' }
	];
	for (const { set, cues, voice, file } of rosaries) {
		await page.goto(`/rosary?date=2026-12-11&set=${set}`);
		await page.getByRole('combobox', { name: 'Recording' }).selectOption(voice);
		const audio = page.locator('main audio');
		await expect(audio).toHaveAttribute('src', `/media/sounds/${file}.m4a`);
		await audio.evaluate((player: HTMLAudioElement) => player.play());
		await expect.poll(() => audio.evaluate((player: HTMLAudioElement) => player.currentTime)).toBeGreaterThan(0.1);
		expect(await audio.evaluate((player: HTMLAudioElement) => player.duration)).toBeCloseTo(cues.duration, 0);
		await audio.evaluate((player: HTMLAudioElement, time) => { player.currentTime = time; }, cues.steps['m5:hm10'][0]! + 1);
		await expect(page.locator('#mystery-5')).toBeVisible();
		await expect(page.getByRole('status')).toHaveText('Hail Mary 10 of 10');
		await audio.evaluate((player: HTMLAudioElement, time) => { player.currentTime = time; }, cues.steps['c:prayer'][0]! + 1);
		await expect(page.locator('#salve')).toBeVisible();
		await expect(page.getByRole('status')).toHaveText('Closing Prayer');
	}
});

test('a failed optional reading leaves the story and navigation usable', async ({ page }) => {
	await page.route('**/content/missal/*.json', (route) => route.fulfill({ json: {} }));
	await page.goto('/?date=2026-12-04');
	await expect(page.getByRole('tabpanel', { name: 'Story' })).toContainText('St. Peter Chrysologus');
	await page.getByRole('tab', { name: 'Gospel' }).click();
	await expect(page.getByRole('tabpanel', { name: 'Gospel' })).toContainText('reconnect');
});
