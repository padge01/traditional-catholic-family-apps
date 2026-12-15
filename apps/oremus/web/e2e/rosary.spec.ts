import { expect, test } from '@playwright/test';

// Tuesday 8 December 2026: the Sorrowful Mysteries, in Advent, in a month with no litany.
const TUESDAY = '/rosary?date=2026-12-08';

test('the page opens on the mysteries of the day, and the others are a press away', async ({ page }) => {
	await page.goto(TUESDAY);
	const main = page.locator('#main');
	await expect(main.getByRole('heading', { level: 2, name: 'The Sorrowful Mysteries' })).toBeVisible();
	await expect(main.getByText('The mysteries of the day.')).toBeVisible();

	await page.getByRole('button', { name: /Next: First decade/ }).click();
	await expect(main.locator('#part-title')).toHaveText('The First Sorrowful Mystery: Agony in the Garden');

	await page.getByRole('button', { name: 'Glorious', exact: true }).click();
	await expect(page).toHaveURL(/\/rosary\?date=2026-12-08&step=mystery-1&set=glorious$/);
	await expect(main.getByRole('heading', { level: 2, name: 'The Glorious Mysteries' })).toBeVisible();
	await expect(main.locator('#part-title')).toHaveText('The First Glorious Mystery: Resurrection');

	// Back to the day's own, which drops the choice from the address.
	await main.getByRole('button', { name: 'Sorrowful Mysteries' }).click();
	await expect(page).toHaveURL(/\/rosary\?date=2026-12-08&step=mystery-1$/);
	await expect(main.getByText('The mysteries of the day.')).toBeVisible();
});

test('the Latin prayer language is remembered', async ({ page }) => {
	await page.goto(TUESDAY);
	const creed = page.locator('#creed');
	await expect(creed).toContainText('I believe in God, the Father Almighty');
	await page.getByRole('button', { name: 'Latin', exact: true }).click();
	await expect(creed).toContainText('Credo in Deum Patrem omnipoténtem');
	await page.reload();
	await expect(page.locator('#creed')).toContainText('Credo in Deum Patrem omnipoténtem');
	await expect(page.getByRole('button', { name: 'Latin', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('Irish carries through the decades and every prayer after them, and English returns at a press', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(String(error)));
	page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
	await page.goto(TUESDAY);
	await page.getByRole('button', { name: 'Gaeilge' }).click();
	const main = page.locator('#main');
	await expect(main.getByRole('heading', { level: 2 })).toHaveText('Na Rúndiamhra Dólásacha');
	await expect(page.locator('#creed')).toContainText('Creidim i nDia, an tAthair uilechumhachtach');
	await expect(main).toContainText('our own translation');
	await expect(main).toContainText('Meditations and notes stay in English');
	await page.goto(`${TUESDAY}&step=mystery-1`);
	await expect(main.locator('#part-title')).toHaveText('An Chéad Rúndiamhair Dhólásach: An tAllas Fola sa Ghairdín');
	await expect(main.locator('#part-title')).toHaveAttribute('lang', 'ga');
	await page.getByRole('button', { name: /^Our Father/ }).click();
	await expect(main).toContainText('Ár n-arán laethúil tabhair dúinn inniu');
	await expect(main).toContainText('Ó a Íosa, maith dúinn ár bpeacaí');
	await page.goto(`${TUESDAY}&step=salve`);
	await expect(page.locator('#salve')).toContainText('Ionas go mb’fhiú sinn geallúna Chríost a fháil.');
	await expect(page.locator('#salve')).toContainText('Guímis. A Dhia, ar shaothraigh d’aon Mhac');
	await expect(page.locator('#salve')).not.toContainText('Let us pray');
	for (const [step, words] of [
		['st-michael', 'A Mhíchíl naofa, a Ardaingil'],
		['st-joseph', 'Is chugatsa, a Iósaef Bheannaithe'],
		['priests', 'A Thiarna, tabhair dúinn sagairt naofa.'],
		['angelus', 'Tháinig Aingeal an Tiarna le scéala chun Muire.']
	]) {
		await page.goto(`${TUESDAY}&step=${step}`);
		await expect(page.locator(`#${step}`)).toContainText(words);
	}
	await page.goto(`${TUESDAY}&step=divine-assistance`);
	await expect(page.locator('#divine-assistance')).toContainText('Go bhfana cabhair Dé againn de shíor.');
	await expect(page.locator('#divine-assistance').getByText(/In ainm an Athar/)).toHaveCount(1);
	await page.goto('/rosary?date=2026-10-07&step=litany');
	await expect(main.locator('#part-title')).toHaveText('Liodán na Maighdine Muire');
	await expect(page.locator('#litany')).toContainText('A Naomh-Mháthair Dé,');
	await expect(page.locator('#litany')).toContainText('A Uain Dé, a thógann peacaí an domhain, ná daor sinn, a Thiarna.');
	await page.getByRole('button', { name: 'English', exact: true }).click();
	await expect(page.locator('#litany')).toContainText('Holy Mother of God,');
	expect(errors).toEqual([]);
});

test('the +1 and Undo buttons count the Hail Marys and survive a reload', async ({ page }) => {
	await page.goto(`${TUESDAY}&step=mystery-1`);
	const group = page.getByRole('group', { name: 'The first decade' });
	const plus = group.getByRole('button', { name: /Add one Hail Mary/ });
	const undo = group.getByRole('button', { name: 'Undo last Hail Mary' });

	await expect(undo).toBeDisabled();
	for (let i = 0; i < 4; i++) await plus.click();
	await expect(group).toContainText('4 of 10');
	await expect(undo).toBeEnabled();

	await undo.click();
	await expect(group).toContainText('3 of 10');

	await page.reload();
	await expect(page.getByRole('group', { name: 'The first decade' })).toContainText('3 of 10');
});

test('a mystery opens with one meditation and one children’s line that change by date, not by bead', async ({ page }) => {
	await page.goto(`${TUESDAY}&step=mystery-1`);
	const decade = page.locator('#mystery-1');
	const meditation = decade.locator('p').filter({ hasText: /^Meditation:/ });
	const children = decade.locator('p').filter({ hasText: /^For the children:/ });
	const first = 'Meditation: My soul is sorrowful even unto death: stay you here, and watch with me. (Matthew 26:38)';
	await expect(meditation).toHaveText([first]);
	await expect(children).toContainText('For the children: Jesus is very sad, but He tells His Father, “Not my will, but thine be done.”');
	await decade.getByRole('button', { name: /Add one Hail Mary/ }).click();
	await expect(meditation).toHaveText([first]);

	// The Friday after: the next of the 1870 points, and another line for the children.
	await page.goto('/rosary?date=2026-12-11&step=mystery-1');
	await expect(meditation).toHaveText(['Meditation: Jesus prays, lying prostrate on the ground.']);
	await expect(children).toContainText('For the children: Judas comes with soldiers carrying torches');
});

test('the prayers after follow the month and the season', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto(TUESDAY);
	const list = page.getByRole('navigation', { name: 'The order of the Rosary' });
	await expect(list.getByRole('button', { name: 'Litany' })).toHaveCount(0);
	await expect(list.getByRole('button', { name: 'The Angelus' })).toBeVisible();
	await expect(list.getByRole('button', { name: 'Regina Caeli' })).toHaveCount(0);

	await page.goto('/rosary?date=2026-10-07');
	await list.getByRole('button', { name: 'Litany' }).click();
	await expect(page.locator('#litany')).toContainText('for October');
	await expect(page.locator('#litany')).toContainText('Holy Mary');

	// Eastertide: the Regina Caeli in place of the Angelus.
	await page.goto('/rosary?date=2027-04-10');
	await expect(list.getByRole('button', { name: 'The Angelus' })).toHaveCount(0);
	await list.getByRole('button', { name: 'Regina Caeli' }).click();
	await expect(page.locator('#regina-caeli')).toContainText('Queen of Heaven, rejoice, alleluia.');
});

test('on a computer the painting and list follow each part, with per-set bead progress', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto(TUESDAY);
	const painting = page.locator('#main > div').first().locator('img');
	const list = page.getByRole('navigation', { name: 'The order of the Rosary' });

	await expect(painting).toHaveAttribute('alt', 'The Agony in the Garden');
	await expect(list.locator('[aria-current="step"]')).toHaveText('Opening prayers');

	await list.getByRole('button', { name: 'Second decade' }).click();
	await expect(painting).toHaveAttribute('alt', 'The Scourging at the Pillar');
	await expect(list.locator('[aria-current="step"]')).toHaveText('Second decade');

	const plus = page.getByRole('group', { name: 'The second decade' }).getByRole('button', { name: /Add one Hail Mary/ });
	for (let i = 0; i < 4; i++) await plus.click();
	await expect(list.getByRole('button', { name: /Second decade/ })).toContainText('(4/10)');

	// Another set has its own count; coming back keeps this one's.
	await page.getByRole('button', { name: 'Joyful', exact: true }).click();
	await expect(list.getByRole('button', { name: /Second decade/ })).not.toContainText('(4/10)');
	await page.getByRole('button', { name: 'Sorrowful', exact: true }).click();
	await expect(list.getByRole('button', { name: /Second decade/ })).toContainText('(4/10)');

	await list.getByRole('button', { name: 'Hail Holy Queen' }).click();
	await expect(painting).toHaveAttribute('alt', 'The Crucifixion');
});

for (const width of [320, 390]) {
	test(`at ${width}px nothing runs off the side and the step sheet jumps cleanly`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/rosary?date=2026-10-07');
		await page.getByRole('button', { name: /1 of 13.*Opening prayers/ }).click();
		await page.getByRole('dialog').getByRole('button', { name: 'Litany' }).click();
		await expect(page.locator('#litany')).toBeVisible();
		expect(await page.evaluate(() => document.getElementById('page')!.scrollWidth <= document.getElementById('page')!.clientWidth)).toBe(true);
	});
}

test("a decade's prayers open to their whole words, and fold away again", async ({ page }) => {
	await page.goto(`${TUESDAY}&step=mystery-2`);
	const decade = page.locator('#mystery-2');
	const ourFather = decade.getByRole('button', { name: /^Our Father/ });
	await expect(ourFather).toHaveAttribute('aria-expanded', 'false');
	await expect(decade).not.toContainText('daily bread');
	// Pressing the first words opens the prayer, as pressing its name does.
	await decade.getByText('Our Father, who art in heaven, hallowed be Thy name…').click();
	await expect(decade).toContainText('Give us this day our daily bread');
	await expect(ourFather).toHaveAttribute('aria-expanded', 'true');
	await ourFather.click();
	await expect(decade).not.toContainText('daily bread');
	await expect(decade.getByText('Our Father, who art in heaven, hallowed be Thy name…')).toBeVisible();
	// From the keyboard too.
	const gloryBe = decade.getByRole('button', { name: /^Glory Be/ });
	await gloryBe.focus();
	await page.keyboard.press('Enter');
	await expect(decade).toContainText('As it was in the beginning');
});

test('the Rosary ends with the Sign of the Cross once, inside the last prayer', async ({ page }) => {
	await page.goto(`${TUESDAY}&step=divine-assistance`);
	await expect(page.getByRole('heading', { name: 'May the divine assistance' })).toBeVisible();
	await expect(page.locator('#divine-assistance').getByText(/In the name of the Father/)).toHaveCount(1);
});
