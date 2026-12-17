import { expect, test } from '@playwright/test';

type ChantManifest = { tracks: { id: string; label: string }[] };

let manifest: ChantManifest = { tracks: [] };

test.beforeAll(async ({ request }) => {
	const res = await request.get('/chant.json');
	expect(res.status()).toBe(200);
	manifest = (await res.json()) as ChantManifest;
});

test('Sacred Chant & Polyphony opens from the header, plays across routes, and stops on Silence', async ({ page }) => {
	const track = manifest.tracks[0];
	expect(track).toBeDefined();
	const playing = page.getByRole('button', { name: `Sacred chant playing: ${track.label}. Open chant player` });
	const errors: string[] = [];
	page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
	page.on('pageerror', (e) => errors.push(String(e)));

	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/?date=2026-12-06');

	await page.getByRole('button', { name: 'Sacred chant and polyphony' }).click();
	const dialog = page.getByRole('dialog');
	await expect(dialog).toBeVisible();
	await expect(dialog.getByText('Sacred Chant & Polyphony')).toBeVisible();
	// December 6 is in Advent, so Victoria's Alma Redemptoris carries the "In season" badge.
	if (manifest.tracks.some((item) => item.id === 'victoria-alma')) await expect(dialog.getByText('In season').first()).toBeVisible();

	await dialog.getByText(track.label, { exact: true }).click();
	const audio = page.locator('audio[data-chant-player]');
	await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => !a.paused && a.currentTime > 0.1), { timeout: 15_000 }).toBe(true);
	await expect(dialog.getByText('Playing', { exact: true })).toBeVisible();

	const volume = dialog.getByRole('slider', { name: 'Chant volume' });
	await volume.press('ArrowRight');
	await expect(audio).toHaveJSProperty('volume', 0.46);
	await expect(dialog.getByText('46%')).toBeVisible();
	await dialog.getByRole('button', { name: 'Close' }).click();
	await expect(dialog).toHaveCount(0);
	await expect(playing).toBeVisible();

	// Chant keeps playing continuously across route navigation.
	await page.getByRole('link', { name: 'Prayers', exact: true }).click();
	await expect(page).toHaveURL(/\/prayers/);
	await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => !a.paused)).toBe(true);

	await playing.click();
	await page.getByRole('dialog').getByRole('button', { name: /Silence/ }).click();
	await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.paused)).toBe(true);

	expect(errors).toEqual([]);
});
