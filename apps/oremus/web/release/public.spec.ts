import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';
import { PUBLIC_CHANT } from '../../content/src/chant';

const SUNG_CUES: typeof import('../../content/src/sung-rosary.json') = createRequire(import.meta.url)('../../content/src/sung-rosary.json');
const GREGORIAN_CUES: typeof import('../../content/src/gregorian-rosary.json') = createRequire(import.meta.url)('../../content/src/gregorian-rosary.json');
const noon = '2026-12-11T12:00:00-08:00';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const feast = (page: Page) => page.getByRole('heading', { level: 1 });

type Recorded = Window & { recording?: HTMLMediaElement };
/** The audio package's players are not in the page, so the last one to play is kept for the checks. */
const keepPlayer = (page: Page) => page.addInitScript(() => {
	const play = HTMLMediaElement.prototype.play;
	HTMLMediaElement.prototype.play = function () {
		(window as Recorded).recording = this;
		return play.call(this);
	};
});
const player = (page: Page) => page.evaluate(() => {
	const { recording } = window as Recorded;
	return recording && { src: new URL(recording.currentSrc || recording.src).pathname, time: recording.currentTime, duration: recording.duration, paused: recording.paused };
});
const seek = (page: Page, time: number) => page.evaluate(to => { (window as Recorded).recording!.currentTime = to; }, time);
/** Coming back to the app, as a phone does when it is picked up again. */
const resume = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

test('the new year arrives on resume without moving a chosen day', async ({ page }) => {
	await page.clock.setFixedTime('2026-12-31T23:59:00-08:00');
	await page.goto('/');
	await expect(feast(page)).toContainText('Seventh day');
	await page.clock.setFixedTime('2027-01-01T00:01:00-08:00');
	await resume(page);
	await expect(feast(page)).toContainText('Circumcision');
	await page.goto('/?date=2026-12-11');
	await expect(feast(page)).toHaveText('St. Damasus');
	await resume(page);
	await expect(feast(page)).toHaveText('St. Damasus');
});

test('a Rosary in progress keeps its day and its bead past midnight', async ({ page }) => {
	await page.clock.setFixedTime(noon);
	await page.goto('/rosary?step=mystery-1');
	await button(page, 'Next: Hail Mary 1 of 10').click();
	await page.clock.setFixedTime('2026-12-12T00:01:00-08:00');
	await resume(page);
	await button(page, 'Next: Hail Mary 2 of 10').click();
	await expect(page.getByText('Hail Mary 2 of 10', { exact: true })).toBeVisible();
	await expect(page.getByRole('group', { name: 'The day' })).toContainText('St. Damasus');
	await expect(feast(page)).toHaveText('The Sorrowful Mysteries');
});

test('the final day never requests an unbuilt year', async ({ page }) => {
	const years: string[] = [];
	page.on('request', (request) => { if (request.url().includes('/calendar/2041')) years.push(request.url()); });
	await page.clock.setFixedTime('2040-12-31T12:00:00-08:00');
	await page.goto('/');
	await expect(button(page, 'Next day')).toBeDisabled();
	await button(page, 'Gospel').click();
	await expect(page.getByText('The Collect of the day')).toBeVisible();
	await expect(page.locator('html[data-offline]:not([data-offline=preparing])')).toBeAttached({ timeout: 35000 });
	expect(years).toEqual([]);
});

test('only the public recordings are offered, and none from a home folder', async ({ page, request }) => {
	const home: string[] = [];
	page.on('request', r => { if (new URL(r.url()).pathname.startsWith('/audio/')) home.push(r.url()); });
	expect(await (await request.get('/chant.json')).json()).toEqual(PUBLIC_CHANT);
	expect(await (await request.get('/rosary-audio.json')).json()).toBeNull();
	expect((await request.get('/audio/audit-marker.mp3')).status()).toBe(404);
	await page.goto('/rosary?date=2026-12-08');
	await button(page, 'Order and options').click();
	await expect(page.getByRole('group', { name: 'Rosary recording' }).getByRole('button')).toHaveText([/Silent/, /Verbum Gloriae|Gregorian Chant/, /Verbum Gloriae|Gregorian Chant/]);
	expect(home).toEqual([]);
});

test('every public chant plays and stops', async ({ page }) => {
	await keepPlayer(page);
	await page.goto('/');
	await page.getByRole('button', { name: /^Sacred chant/ }).click();
	const recordings = page.getByRole('group', { name: 'Recordings' });
	expect(PUBLIC_CHANT.tracks).toHaveLength(17);
	for (const track of PUBLIC_CHANT.tracks) {
		await recordings.getByRole('button', { name: track.label, exact: true }).click();
		await expect.poll(async () => {
			const now = await player(page);
			return !!now && now.src.endsWith(track.file) && !now.paused && now.time > 0.1;
		}, track.file).toBe(true);
	}
	await button(page, 'Silence').click();
	await expect.poll(async () => (await player(page))!.paused).toBe(true);
});

test('the sung Latin Rosaries seek to the last decade and closing prayers', async ({ page }) => {
	test.slow();
	await keepPlayer(page);
	const rosaries = [
		...Object.entries(SUNG_CUES).map(([set, cues]) => ({ set, cues, voice: 'Verbum Gloriae', file: `rosary-${set}` })),
		{ set: 'joyful', cues: GREGORIAN_CUES.joyful, voice: 'Gregorian Chant', file: 'rosary-gregorian' }
	];
	for (const { set, cues, voice, file } of rosaries) {
		await page.goto(`/rosary?date=2026-12-11&set=${set}`);
		await button(page, 'Order and options').click();
		await button(page, voice).click();
		await button(page, 'Close').click();
		await button(page, `Play ${voice}`).click();
		await expect.poll(async () => {
			const now = await player(page);
			return !!now && now.time > 0.1 && now.duration > 0;
		}).toBe(true);
		const now = (await player(page))!;
		expect(now.src).toBe(`/media/sounds/${file}.m4a`);
		expect(now.duration).toBeCloseTo(cues.duration, 0);
		await seek(page, cues.steps['m5:hm10'][0]! + 1);
		await expect(page.getByText('Hail Mary 10 of 10', { exact: true })).toBeVisible();
		await seek(page, cues.steps['c:prayer'][0]! + 1);
		await expect(page.getByText('Hail Holy Queen', { exact: true })).toBeVisible();
		await button(page, `Pause ${voice}`).click();
	}
});

test('a failed optional reading leaves the story and navigation usable', async ({ page }) => {
	await page.route('**/content/missal/*.json', (route) => route.fulfill({ json: {} }));
	await page.goto('/?date=2026-12-04');
	await expect(page.locator('#main')).toContainText('St. Peter Chrysologus was the bishop');
	await button(page, 'Gospel').click();
	await expect(page.locator('#main')).toContainText('No Gospel is available');
	await page.getByRole('link', { name: 'Rosary', exact: true }).click();
	await expect(feast(page)).toHaveText('The Sorrowful Mysteries');
});
