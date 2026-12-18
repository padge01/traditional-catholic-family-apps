import { expect, test } from '@playwright/test';

test.describe('Prayers', () => {
	test('lands on visual picture-card browser, filters categories, opens a prayer, toggles Latin, and shows Regina Caeli in Eastertide', async ({
		page
	}) => {
		const errors: string[] = [];
		page.on('pageerror', (e) => errors.push(String(e)));
		page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto('/prayers?date=2026-12-10');

		// Visual browser with normal header and picture cards
		await expect(page.getByRole('heading', { name: 'Daily Prayers', level: 2 })).toBeVisible();
		await expect(page.getByText('20 prayers')).toBeVisible();
		const cardImages = page.locator('main section img');
		await expect(cardImages).toHaveCount(20);

		// Open Guardian Angel from the picture card
		await page.getByRole('link', { name: /Guardian Angel/ }).click();
		await expect(page.getByRole('heading', { name: 'Guardian Angel', level: 2 })).toBeVisible();
		await expect(page.getByText('Angel of God, my guardian dear')).toBeVisible();

		// Switch to Latin
		await page.getByRole('button', { name: 'Latin' }).click();
		await expect(page.getByText('Ángele Dei, qui custos es mei')).toBeVisible();

		// Return to All Prayers picture grid and filter Marian
		await page.getByRole('link', { name: 'All Prayers' }).click();
		await expect(page.getByRole('heading', { name: 'Daily Prayers', level: 2 })).toBeVisible();
		await page.getByRole('button', { name: 'Marian' }).click();
		await expect(page.getByText('6 prayers')).toBeVisible();
		await page.getByRole('link', { name: /The Angelus/ }).click();
		await expect(page.getByRole('heading', { name: 'The Angelus', level: 2 })).toBeVisible();

		// In Eastertide, Regina Caeli replaces The Angelus
		await page.goto('/prayers?date=2026-04-06&id=angelus');
		await expect(page.getByRole('heading', { name: 'Regina Caeli', level: 2 })).toBeVisible();
		await expect(page.getByText('Queen of heaven, rejoice, alleluia')).toBeVisible();

		expect(errors).toEqual([]);
	});

	test('offers Irish for every prayer, in both seasons, and says where each comes from', async ({ page }) => {
		const errors: string[] = [];
		page.on('pageerror', (error) => errors.push(String(error)));
		page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/prayers?date=2026-12-10');
		const irish = page.getByRole('button', { name: 'Gaeilge' });
		await irish.click();
		await expect(page.locator('main section a', { hasText: 'Gaeilge' })).toHaveCount(20);
		await page.getByRole('link', { name: /Salve Regina.*Gaeilge/ }).click();
		await expect(irish).toHaveAttribute('aria-pressed', 'true');
		await expect(page.locator('main [lang="ga"]')).toContainText('Go mbeannaítear duit, a Bhanríon, a Mháthair na trócaire,');
		await expect(page.getByText(/Irish from|our own translation/)).toHaveCount(0);
		await page.getByRole('link', { name: 'Next: The Memorare' }).click();
		await expect(page.locator('main [lang="ga"]')).toContainText('Cuimhnigh, a Mhaighdean Mhuire róghrámhar,');
		await expect(page.getByText('Irish unavailable. Showing English.')).toHaveCount(0);
		await page.goto('/prayers?date=2026-12-10&id=bedtime');
		await irish.click();
		await expect(page.locator('main [lang="ga"]')).toContainText('A Íosa, a Mhuire, agus a Iósaef, tugaim daoibh mo chroí agus m’anam.');
		await page.goto('/prayers?date=2026-12-10&id=spiritual-communion');
		await irish.click();
		await expect(page.getByText(/Irish from|our own translation/)).toHaveCount(0);
		await page.goto('/prayers?date=2026-04-06&id=angelus');
		await expect(page.getByRole('heading', { name: 'Regina Caeli', level: 2 })).toBeVisible();
		await irish.click();
		await expect(page.locator('main [lang="ga"]')).toContainText('Déan gairdeas, a Bhanríon na bhflaitheas, alleluia.');
		expect(errors).toEqual([]);
	});

	test('fits phone width cleanly without horizontal overflow', async ({ page }) => {
		const errors: string[] = [];
		page.on('pageerror', (e) => errors.push(String(e)));

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/prayers');
		await expect(page.getByRole('heading', { name: 'Daily Prayers', level: 2 })).toBeVisible();
		await expect(page.locator('main section img')).toHaveCount(20);
		const overflow = await page.evaluate(() => document.getElementById('page')!.scrollWidth - document.getElementById('page')!.clientWidth);
		expect(overflow).toBeLessThanOrEqual(1);
		expect(errors).toEqual([]);
	});

	test('the Angelus rings its bells, and the button says when they are ringing', async ({ page }) => {
		const errors: string[] = [];
		page.on('pageerror', (e) => errors.push(String(e)));
		page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

		await page.goto('/prayers?id=angelus&date=2026-12-10');
		await expect(page.getByRole('heading', { name: 'The Angelus', level: 2 })).toBeVisible();
		const ring = page.getByRole('button', { name: 'Ring the bells' });
		await ring.click();
		const stop = page.getByRole('button', { name: 'Stop the bells' });
		await expect(stop).toBeVisible();
		// Turning to Latin keeps them ringing.
		await page.getByRole('button', { name: 'Latin' }).click();
		await expect(page.getByText('Ángelus Dómini nuntiávit Maríæ', { exact: false })).toBeVisible();
		await expect(stop).toBeVisible();
		expect(await page.locator('audio[src$="angelus-bells.m4a"]').evaluate((a: HTMLAudioElement) => a.paused)).toBe(false);
		// Any other sound starting stops them, so the chant and the bells never play together.
		await page.evaluate(() => {
			const other = document.createElement('audio');
			document.body.append(other);
			other.dispatchEvent(new Event('play'));
		});
		await expect(page.getByRole('button', { name: 'Ring the bells' })).toBeVisible();
		await page.getByRole('button', { name: 'English' }).click();
		await page.getByRole('button', { name: 'Ring the bells' }).click();
		await stop.click();
		await expect(page.getByRole('button', { name: 'Ring the bells' })).toBeVisible();
		await expect(page.getByText(/Angelus bells of St\. Mary in Lyskirchen/)).toBeVisible();

		// A prayer without a recording has no such button.
		await page.goto('/prayers?id=guardian-angel&date=2026-12-10');
		await expect(page.getByRole('heading', { name: 'Guardian Angel', level: 2 })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Ring the bells' })).toHaveCount(0);
		expect(errors).toEqual([]);
	});
});

test('Irish initials preserve both the fada and the apostrophe', async ({ page }) => {
	for (const [id, opening, drawing] of [
		['our-father', 'Ár nAthair', 'A-acute'],
		['hail-mary', '’Sé do bheatha', 'S-apostrophe']
	]) {
		await page.goto('/prayers?id=' + id);
		await page.getByRole('button', { name: 'Gaeilge' }).click();
		const prayer = page.locator('main [lang="ga"]');
		await expect(prayer).toContainText(opening);
		const initial = prayer.locator('img');
		await expect(initial).toHaveAttribute('src', '/initials/' + drawing + '.png');
		await expect.poll(() => initial.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(30);
	}
});
