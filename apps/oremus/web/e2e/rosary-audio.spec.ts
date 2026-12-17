import { expect, test, type Page } from '@playwright/test';

const rosary = '/rosary?date=2026-12-08';
const bells = '/media/sounds/angelus-bells.m4a';

async function installRecordings(page: Page) {
	const tracks = [{ id: 'test', label: 'Test chant', subtitle: 'Bells', file: bells }];
	const voices = [
		{ id: 'second', label: 'Second reader', lang: 'la', files: { sorrowful: 'audio/second.mp3' } },
		{ id: 'first', label: 'First reader', lang: 'en', files: { sorrowful: 'audio/first.mp3' } }
	];
	const steps = { 'o:sign': [1], 'o:hm1': [4], 'm1:of': [12], 'm1:hm4': [25, null], 'm1:gb': [35], 'm2:of': [44], 'c:salve': [63] };
	await page.route('**/chant.json', (route) => route.fulfill({ json: { tracks, rosary: { first: ['sorrowful'], second: ['sorrowful'] } } }));
	await page.route('**/audio/rosary.json', (route) => route.fulfill({ json: { default: 'first', voices } }));
	await page.route('**/audio/cues/*.json', (route) => route.fulfill({ json: { sorrowful: { duration: 80, steps } } }));
	await page.route('**/audio/*.mp3', (route) => route.continue({ url: new URL(bells, route.request().url()).href }));
}

test('a public installation offers only the bundled Rosary without local audio requests', async ({ page }) => {
	const audioRequests: string[] = [];
	page.on('request', (request) => {
		if (new URL(request.url()).pathname.startsWith('/audio/')) audioRequests.push(request.url());
	});
	await page.route('**/chant.json', (route) => route.fulfill({ json: { tracks: [] } }));
	await page.goto(rosary);
	await expect(page.locator('#opening')).toBeVisible();
	const recording = page.getByRole('combobox', { name: 'Recording' });
	await expect(recording).toHaveText('Verbum Gloriae · Gregorian · Latin');
	await recording.press('Enter');
	await expect(page.getByRole('option')).toHaveText(['Verbum Gloriae · Gregorian · Latin', 'Gregorian Chant · Monastic Choir · Latin']);
	await expect(page.locator('main audio')).toHaveAttribute('src', '/media/sounds/rosary-sorrowful.m4a');
	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('Enter');
	await expect(recording).toBeFocused();
	await expect(page).toHaveURL(rosary);
	const audio = page.locator('main audio');
	await expect(audio).toHaveAttribute('src', '/media/sounds/rosary-gregorian.m4a');
	await page.getByRole('button', { name: 'play', exact: true }).click();
	await expect.poll(() => audio.evaluate((player: HTMLAudioElement) => player.currentTime)).toBeGreaterThan(0);
	await page.getByRole('button', { name: 'pause', exact: true }).press('Space');
	await expect(audio).toHaveJSProperty('paused', true);
	expect(audioRequests).toEqual([]);
});

test('on a phone the next spoken prayer clears the player after the preceding prayer folds', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await installRecordings(page);
	await page.goto(`${rosary}&step=mystery-1`);
	const audio = page.locator('main audio');
	await audio.evaluate((player: HTMLAudioElement) => player.play());
	await expect(page.getByRole('status')).toHaveText('Our Father');
	await audio.evaluate((player: HTMLAudioElement) => { player.currentTime = 26; });
	await expect(page.getByRole('status')).toHaveText('Hail Mary 4 of 10');
	await expect(page.getByText('Give us this day', { exact: false })).toHaveCount(0);
	await expect.poll(() => page.evaluate(() => {
		const player = document.querySelector('[aria-label="Recorded Rosary"]')!.getBoundingClientRect();
		const prayer = document.querySelector('section [aria-current="step"]')!.getBoundingClientRect();
		return window.scrollY === 0 && prayer.top >= player.bottom && prayer.bottom <= window.innerHeight;
	})).toBe(true);
});

test('the recording follows prayer and bead jumps, yielding to manual counting and chant', async ({ page }) => {
	const errors: string[] = [];
	page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
	page.on('pageerror', (error) => errors.push(error.message));
	await page.setViewportSize({ width: 1440, height: 900 });
	await installRecordings(page);
	await page.goto(`${rosary}&step=mystery-1`);
	const audio = page.locator('main audio');
	const chant = page.locator('audio[data-chant-player]');
	const recording = page.getByRole('combobox', { name: 'Recording' });
	const order = page.getByRole('navigation', { name: 'The order of the Rosary' });
	const play = () => audio.evaluate((player: HTMLAudioElement) => player.play());
	await expect(recording).toHaveText('First reader · English');
	await play();
	await expect(page.getByRole('status')).toHaveText('Our Father');
	await audio.evaluate((player: HTMLAudioElement) => { player.currentTime = 26; });
	await expect(page.getByRole('status')).toHaveText('Hail Mary 4 of 10');
	await expect(page.locator('#mystery-1 [aria-current="step"]')).toContainText('Ten Hail Marys');
	await expect(page.getByRole('button', { name: /Ten Hail Marys/ })).toHaveAttribute('aria-expanded', 'true');
	await page.getByRole('button', { name: 'Undo last Hail Mary' }).click();
	await expect(audio).toHaveJSProperty('paused', true);
	await expect(order.getByRole('button', { name: /First decade/ })).toContainText('(3/10)');
	await play();
	await order.getByRole('button', { name: /Second decade/ }).click();
	await expect.poll(() => audio.evaluate((player: HTMLAudioElement) => player.currentTime)).toBeGreaterThanOrEqual(44);
	await expect(page.locator('#mystery-2')).toBeVisible();
	await audio.evaluate((player: HTMLAudioElement) => { player.currentTime = 64; });
	await expect(page.locator('#salve')).toBeVisible();
	await expect(page).toHaveURL(/step=salve/);
	await recording.click();
	await page.getByRole('option', { name: 'Second reader · Latin' }).click();
	await expect(page.getByRole('button', { name: 'Latin', exact: true })).toHaveAttribute('aria-pressed', 'true');
	await expect(audio).toHaveJSProperty('paused', true);
	await play();
	await page.getByRole('button', { name: 'Sacred chant and polyphony' }).click();
	await page.getByRole('button', { name: /Test chant/ }).click();
	await expect(chant).toHaveJSProperty('paused', false);
	await expect(audio).toHaveJSProperty('paused', true);
	await page.getByRole('button', { name: 'Close' }).click();
	await play();
	await expect(chant).toHaveJSProperty('paused', true);
	await order.getByRole('button', { name: 'The Angelus' }).click();
	await expect(audio).toHaveCount(0);
	expect(errors).toEqual([]);
});
