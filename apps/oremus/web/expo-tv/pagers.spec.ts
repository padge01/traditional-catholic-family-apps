import { expect, test, type Page } from '@playwright/test';

// The remote only: each check presses OK and looks at what happened, so it knows which button really had the focus.
async function press(page: Page, ...keys: string[]) {
	for (const key of keys) await page.keyboard.press(key, { delay: 40 });
}
const pageLine = (page: Page, text: string) => expect(page.getByText(text, { exact: true })).toBeVisible();

async function openGospel(page: Page, date: string) {
	await page.goto(`/?date=${date}`);
	await expect(page.getByRole('button', { name: /^Pray / })).toBeVisible({ timeout: 25000 });
	await press(page, 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowRight', 'Enter');
}

test('the Gospel turns to its last page and back without leaving the page buttons', async ({ page }) => {
	await openGospel(page, '2026-12-18');
	await pageLine(page, 'Page 1 of 2');
	await press(page, 'ArrowDown', 'Enter');
	await pageLine(page, 'Page 2 of 2');
	// OK again on the last page does nothing; it must not reach the button that changes the day.
	await press(page, 'Enter');
	await pageLine(page, 'Page 2 of 2');
	await expect(page.getByText(/^Friday, December 18, 2026/)).toBeVisible();
	await press(page, 'ArrowLeft', 'Enter');
	await pageLine(page, 'Page 1 of 2');
	await press(page, 'ArrowRight', 'Enter');
	await pageLine(page, 'Page 2 of 2');
});

test('Previous stays left of Next in the middle of a long Gospel', async ({ page }) => {
	await openGospel(page, '2026-03-29');
	await press(page, 'ArrowDown', 'Enter', 'Enter');
	await pageLine(page, 'Page 3 of 28');
	await press(page, 'ArrowLeft', 'Enter');
	await pageLine(page, 'Page 2 of 28');
	await press(page, 'ArrowRight', 'Enter');
	await pageLine(page, 'Page 3 of 28');
});

test('Back from the Gospel page buttons returns to the Story and Gospel buttons', async ({ page }) => {
	await openGospel(page, '2026-12-18');
	await press(page, 'ArrowDown', 'Enter');
	await pageLine(page, 'Page 2 of 2');
	await press(page, 'Escape');
	await expect(page.getByText('Page 2 of 2', { exact: true })).toHaveCount(0);
	await press(page, 'Enter');
	await pageLine(page, 'Page 1 of 2');
});

test('Pause sits between Next and Close once a chant is chosen', async ({ page }) => {
	await page.goto('/?date=2026-12-18');
	await expect(page.getByRole('button', { name: 'Sacred chant and polyphony' })).toBeVisible({ timeout: 25000 });
	await press(page, 'ArrowUp', 'ArrowUp', ...Array<string>(6).fill('ArrowRight'), 'Enter');
	await expect(page.getByText('Page 1 of 3', { exact: true })).toBeVisible();
	await press(page, 'ArrowDown', 'Enter');
	const action = page.getByRole('button', { name: /^(Pause|Resume|Retry) / });
	await expect(action).toBeVisible();
	await press(page, 'ArrowUp', 'ArrowUp', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'Enter');
	await expect(action).toHaveCount(0);
	await expect(page.getByText('Page 1 of 3', { exact: true })).toHaveCount(0);
});

test('the Mass choices are walked in order when a day brings a new one', async ({ page }) => {
	await page.goto('/mass?date=2026-12-24');
	await expect(page.getByRole('button', { name: 'Next day' })).toBeVisible({ timeout: 25000 });
	await expect(page.getByRole('button', { name: 'Next page' })).toBeVisible();
	await press(page, 'ArrowRight', 'Enter');
	await expect(page.getByRole('button', { name: /^Choose Mass: / })).toBeVisible();
	await press(page, 'ArrowUp', 'ArrowRight', 'ArrowRight', 'Enter');
	await expect(page.getByText('Choose a Mass', { exact: true })).toBeVisible();
});
