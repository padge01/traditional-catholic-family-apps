// What the former website's checks covered and no other Expo check does: particular days, wording and sounds.
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const main = (page: Page) => page.locator('#main');
const start = { timeout: 25000 };
const errors = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page }) => {
	const found: string[] = [];
	errors.set(page, found);
	page.on('pageerror', error => found.push(error.message));
	page.on('console', msg => { if (msg.type() === 'error') found.push(msg.text()); });
});
test.afterEach(async ({ page }) => {
	expect(errors.get(page)).toEqual([]);
});

test('the day names its fast, abstinence and holy day in words', async ({ page }) => {
	for (const [date, words] of [
		['2026-12-16', 'Second class · Fast · Abstinence'], ['2026-12-04', 'Third class · Abstinence'], ['2026-12-08', 'First class · US Holy Day of Obligation']
	]) {
		await page.goto(`/?date=${date}`);
		await expect(page.getByText(words, { exact: true })).toBeVisible(start);
	}
});

test("a weekday of Advent tells its own part of its Sunday's Mass, in any year, not the Sunday's story again", async ({ page }) => {
	await page.goto('/?date=2034-12-03');
	await expect(main(page)).toContainText('He will come again on the clouds', start);
	await page.goto('/?date=2034-12-05');
	await expect(main(page)).toContainText('The night is far advanced');
});

test("a US feast the missal gives another saint's Mass reads its own, from the Ordo's propers", async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/?date=2026-02-05');
	await button(page, 'Gospel').click(start);
	await expect(main(page)).toContainText('If anyone wishes to come after Me');
	await expect(main(page)).toContainText('when the first martyrs of Japan were put to death');
	await page.getByRole('link', { name: 'Read the Mass propers' }).click();
	await expect(page.getByRole('heading', { level: 2 })).toHaveText('Introit');
	await expect(main(page)).toContainText('In the name of Jesus let every knee bow');
	await button(page, 'Full Mass').click();
	await expect(button(page, 'Canon')).toBeAttached();
	await button(page, 'Collect').click();
	await expect(main(page)).toContainText('Commemoration of St. Agatha');
});

test('All Souls gives its Masses in black, by name', async ({ page }) => {
	await page.goto('/mass?date=2026-11-02');
	await expect(page.getByRole('img', { name: 'Black: liturgical colour of the day' })).toBeVisible(start);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Souls');
	await expect(page.getByRole('heading', { level: 2 })).toHaveText('Introit');
});

test('the Office keeps Latin beside the English after a reload, and leads back to the same day', async ({ page }) => {
	await page.goto('/?date=2026-12-24');
	await page.getByRole('button', { name: 'More sections' }).or(page.getByRole('link', { name: 'Divine Office' })).first().click(start);
	const office = page.getByRole('link', { name: 'Divine Office' });
	if (await office.isVisible()) await office.click();
	await expect(main(page)).toContainText('In Vigilia Nativitatis Domini');
	await button(page, 'Both').click();
	await expect(main(page)).toContainText('Deus ✠ in adiutórium meum');
	await expect(main(page)).toContainText('come to my assistance');
	await page.goto('/office?date=2026-12-24');
	await expect(button(page, 'Both')).toHaveAttribute('aria-pressed', 'true');
	await expect(main(page)).toContainText('Deus ✠ in adiutórium meum');
	await page.getByRole('button', { name: 'Back to Today' }).click();
	await expect(page).toHaveURL(/\/\?date=2026-12-24$/);
});

test('every prayer has its Irish, in both seasons, with its own initial', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/prayers?date=2026-12-10');
	await button(page, 'Gaeilge').click(start);
	await expect(main(page).getByRole('link')).toHaveCount(20);
	await page.getByRole('link', { name: 'Salve Regina', exact: true }).click();
	await expect(button(page, 'Gaeilge')).toHaveAttribute('aria-pressed', 'true');
	// The initial is a picture, so its letter is not in the text.
	const irish = main(page).locator('[lang=ga]');
	await expect(irish).toContainText('mbeannaítear duit, a Bhanríon, a Mháthair na trócaire,');
	await button(page, 'Next: The Memorare').click();
	await expect(irish).toContainText('a Mhaighdean Mhuire róghrámhar,');
	await expect(page.getByText(/Irish unavailable/)).toHaveCount(0);
	for (const [id, text, drawing] of [['our-father', 'nAthair', 'A-acute'], ['hail-mary', 'do bheatha', 'S-apostrophe']]) {
		await page.goto(`/prayers?date=2026-12-10&id=${id}`);
		await button(page, 'Gaeilge').click();
		await expect(irish).toContainText(text);
		const initial = irish.locator(`img[src$="initials/${drawing}.png"]`);
		await expect.poll(() => initial.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(30);
	}
	await page.goto('/prayers?date=2026-04-06&id=angelus');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Regina Caeli');
	await button(page, 'Gaeilge').click();
	await expect(irish).toContainText('a Bhanríon na bhflaitheas, alleluia.');
});

test('the Angelus bells ring on through a change of language, with their credit', async ({ page }) => {
	await page.goto('/prayers?id=angelus&date=2026-12-10');
	await button(page, 'Ring the bells').click(start);
	await expect(button(page, 'Stop the bells')).toBeVisible();
	await button(page, 'Latin').click();
	await expect(main(page)).toContainText('nuntiávit Maríæ');
	await expect(button(page, 'Stop the bells')).toBeVisible();
	await expect(page.getByText(/Angelus bells of St\. Mary in Lyskirchen/)).toBeVisible();
	await button(page, 'Stop the bells').click();
	await expect(button(page, 'Ring the bells')).toBeVisible();
	await page.goto('/prayers?id=guardian-angel&date=2026-12-10');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Guardian Angel');
	await expect(button(page, 'Ring the bells')).toHaveCount(0);
});

test('a mystery has one meditation and one line for the children, changing by day and not by bead', async ({ page }) => {
	await page.goto('/rosary?date=2026-12-08&step=mystery-1');
	await expect(main(page)).toContainText('Meditation: My soul is sorrowful even unto death: stay you here, and watch with me. (Matthew 26:38)', start);
	// Beside the Hail Marys.
	await button(page, 'Next: Hail Mary 1 of 10').click();
	await expect(main(page)).toContainText('For the children: Jesus is very sad, but He tells His Father');
	await page.goto('/rosary?date=2026-12-11&step=mystery-1');
	await expect(main(page)).toContainText('Meditation: Jesus prays, lying prostrate on the ground.');
	await button(page, 'Next: Hail Mary 1 of 10').click();
	await expect(main(page)).toContainText('For the children: Judas comes with soldiers carrying torches');
});

test('the prayers after the Rosary follow the month and the season, ending with one Sign of the Cross', async ({ page }) => {
	await page.goto('/rosary?date=2026-10-07&step=litany');
	await expect(main(page)).toContainText('Holy Mary', start);
	await expect(main(page)).toContainText('October');
	await page.goto('/rosary?date=2027-04-10&step=regina-caeli');
	await expect(main(page)).toContainText('of Heaven, rejoice, alleluia.');
	await page.goto('/rosary?date=2026-12-08&step=divine-assistance');
	await expect(page.getByText(/In the name of the Father|name of the Father, and of the Son/)).toHaveCount(1);
});

test('a Latin recording turns the prayers to Latin, and stepping by hand moves the recording with the bead', async ({ page }) => {
	await page.addInitScript(() => {
		const play = HTMLMediaElement.prototype.play;
		HTMLMediaElement.prototype.play = function () {
			Object.assign(window, { recording: this });
			return play.call(this);
		};
	});
	const position = () => page.evaluate(() => (window as Window & { recording?: HTMLMediaElement }).recording?.currentTime ?? 0);
	await page.goto('/rosary?date=2026-12-08&step=mystery-1');
	await button(page, 'Play Verbum Gloriae').click(start);
	await expect(main(page).locator('[lang=la]').first()).toContainText(/ater noster/);
	const first = await position();
	await button(page, 'Order and options').click();
	await button(page, '2. The Scourging at the Pillar').click();
	await expect.poll(position).toBeGreaterThan(first + 300);
	await expect(page.getByRole('img', { name: 'The Scourging at the Pillar' })).toBeVisible();
	await button(page, 'Pause Verbum Gloriae').click();
});

test('the pictures keep clear of the header and the foot of the page at every computer size', async ({ page }) => {
	for (const [width, height] of [[1024, 768], [1280, 720], [1440, 814], [1920, 1080]]) {
		await page.setViewportSize({ width, height });
		for (const date of ['2026-12-04', '2026-07-25']) {
			await page.goto(`/?date=${date}`);
			const painting = page.getByRole('button', { name: 'View painting' });
			await expect(painting.getByRole('img').first()).toBeVisible(start);
			const frame = (await painting.boundingBox())!;
			const foot = (await page.getByRole('link', { name: 'Rosary', exact: true }).boundingBox())!;
			const head = (await button(page, 'Go to today').boundingBox())!;
			expect(frame.y).toBeGreaterThanOrEqual(head.y + head.height);
			expect(frame.y + frame.height).toBeLessThanOrEqual(foot.y);
		}
	}
});

test('a tablet gets one centred column', async ({ page }) => {
	await page.setViewportSize({ width: 820, height: 1180 });
	await page.goto('/?date=2026-12-08');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible(start);
	const box = (await main(page).boundingBox())!;
	expect(box.width).toBeLessThanOrEqual(680);
	expect(Math.abs(box.x + box.width / 2 - 410)).toBeLessThanOrEqual(1);
});
