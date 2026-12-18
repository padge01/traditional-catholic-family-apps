// What the former website's checks covered and no other Expo check does: particular days, wording and sounds.
import { button, choose, chooser, expect, goTo, main, start, test } from './controls';

test('the day names its fast, abstinence and holy day in words', async ({ page }) => {
	for (const width of [390, 1280]) {
		await page.setViewportSize({ width, height: 800 });
		for (const [date, ...words] of [
			['2026-12-16', 'Second class', 'Fast and abstinence'], ['2026-12-04', 'Third class', 'Abstinence'], ['2026-12-08', 'First class', '✠ US holy day of obligation']
		]) {
			await page.goto(`/?date=${date}`);
			for (const word of words) await expect(page.getByText(word === words[0] ? new RegExp(`^(\\w+ · )?${word}$`) : word, { exact: true }).first()).toBeInViewport(start);
		}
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
	await choose(page, 'Mass text', 'Full Mass');
	await expect(button(page, 'Canon')).toBeVisible();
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
	await goTo(page, 'Office');
	await expect(main(page)).toContainText('In Vigilia Nativitatis Domini');
	await choose(page, 'Language', 'Both');
	await expect(main(page)).toContainText('Deus ✠ in adiutórium meum');
	await expect(main(page)).toContainText('come to my assistance');
	await page.goto('/office?date=2026-12-24');
	await expect(chooser(page, 'Language', 'Both')).toBeVisible();
	await expect(main(page)).toContainText('Deus ✠ in adiutórium meum');
	await goTo(page, 'Today');
	await expect(page).toHaveURL(/\/\?date=2026-12-24$/);
});

test('every prayer has its Irish, in both seasons, with its own initial', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/prayers?date=2026-12-10');
	await button(page, 'Gaeilge').click(start);
	await expect(main(page).getByRole('link')).toHaveCount(20);
	await page.getByRole('link', { name: 'Salve Regina', exact: true }).click();
	await expect(chooser(page, 'Prayer language', 'Gaeilge')).toBeVisible();
	// The initial is a picture, so its letter is not in the text.
	const irish = main(page).locator('[lang=ga]');
	await expect(irish).toContainText('mbeannaítear duit, a Bhanríon, a Mháthair na trócaire,');
	await button(page, 'Next: The Memorare').click();
	await expect(irish).toContainText('a Mhaighdean Mhuire róghrámhar,');
	await expect(page.getByText(/Irish unavailable/)).toHaveCount(0);
	for (const [id, text, drawing] of [['our-father', 'nAthair', 'A-acute'], ['hail-mary', 'do bheatha', 'S-apostrophe']]) {
		await page.goto(`/prayers?date=2026-12-10&id=${id}`);
		await choose(page, 'Prayer language', 'Gaeilge');
		await expect(irish).toContainText(text);
		const initial = irish.locator(`img[src$="initials/${drawing}.png"]`);
		await expect.poll(() => initial.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(30);
	}
	await page.goto('/prayers?date=2026-04-06&id=angelus');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Regina Caeli');
	await choose(page, 'Prayer language', 'Gaeilge');
	await expect(irish).toContainText('a Bhanríon na bhflaitheas, alleluia.');
});

test('the Angelus bells ring on through a change of language, with their credit', async ({ page }) => {
	await page.goto('/prayers?id=angelus&date=2026-12-10');
	await button(page, 'Ring the bells').click(start);
	await expect(button(page, 'Stop the bells')).toBeVisible();
	await choose(page, 'Prayer language', 'Latin');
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
	await expect(main(page).locator('[lang=la]').filter({ hasText: /ater noster/ })).toBeVisible();
	const first = await position();
	await button(page, '2 · The Scourging at the Pillar').click();
	await expect.poll(position).toBeGreaterThan(first + 300);
	await expect(page.getByRole('img', { name: 'The Scourging at the Pillar' })).toBeVisible();
	await button(page, 'Pause Verbum Gloriae').click();
});

test('the painting keeps clear of the header and the foot, its name just beneath it, at every computer size', async ({ page }) => {
	for (const [width, height] of [[1024, 768], [1280, 720], [1440, 814], [1920, 1080]]) {
		await page.setViewportSize({ width, height });
		for (const date of ['2026-12-04', '2026-07-25']) {
			await page.goto(`/?date=${date}`);
			const painting = page.getByRole('button', { name: 'View painting' });
			const picture = painting.getByRole('img').first();
			await expect(picture).toBeVisible(start);
			const frame = (await painting.boundingBox())!;
			const foot = (await page.getByRole('link', { name: /^Pray the/ }).boundingBox())!;
			const head = (await page.getByRole('group', { name: 'The day' }).boundingBox())!;
			expect(frame.y).toBeGreaterThanOrEqual(head.y + head.height);
			const caption = (await page.getByText((await painting.locator('[aria-label]').first().getAttribute('aria-label'))!, { exact: true }).first().boundingBox())!;
			expect(caption.y - (frame.y + frame.height)).toBeGreaterThanOrEqual(0);
			expect(caption.y - (frame.y + frame.height)).toBeLessThanOrEqual(16);
			expect(caption.y + caption.height).toBeLessThanOrEqual(foot.y);
			// As much of the height between them as a painting can have.
			expect(frame.height).toBeGreaterThan(height * 0.3);
		}
	}
});

test('a tablet gets one centred column', async ({ page }) => {
	await page.setViewportSize({ width: 820, height: 1180 });
	await page.goto('/?date=2026-12-08');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible(start);
	const painting = (await page.getByRole('button', { name: 'View painting' }).boundingBox())!;
	expect(painting.width).toBeLessThanOrEqual(680);
	expect(Math.abs(painting.x + painting.width / 2 - 410)).toBeLessThanOrEqual(1);
	const choice = (await page.getByRole('group', { name: 'Reading' }).boundingBox())!;
	expect(choice.x).toBeGreaterThanOrEqual(70);
	expect(choice.y).toBeGreaterThan(painting.y + painting.height);
});
