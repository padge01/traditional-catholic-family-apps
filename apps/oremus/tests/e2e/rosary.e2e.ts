import { expect, test, type Page } from '@playwright/test';
import { look, ready } from '@family/tv-kit/testing';

/**
 * The Rosary on the TV in the order of the chapel card: the start, the beads, then the litany of the
 * month and the closing prayers, a page at a time. Used the way the family uses it, with the remote.
 */
const focused = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('[data-tv-key]')?.dataset.tvKey ?? null);

async function press(page: Page, ...keys: string[]) {
	for (const k of keys) {
		await page.keyboard.press(k);
		await page.waitForTimeout(90);
	}
}
const focus = async (page: Page, key: string) => {
	await page.evaluate((k) => window.familyTv!.focus(k), key);
	await page.waitForTimeout(90);
};

/** Opens the Rosary on a day, without a recording (so nothing plays) unless one is asked for. */
async function open(page: Page, date: string, options: { latin?: boolean; voice?: boolean } = {}) {
	await page.addInitScript(
		({ latin, voice }) => {
			if (!voice) localStorage.setItem('oremus:rosary:quiet', '1');
			localStorage.setItem('oremus:latin', latin ? '1' : '0');
		},
		{ latin: Boolean(options.latin), voice: Boolean(options.voice) }
	);
	await page.goto(`/rosary?date=${date}&tv`);
	await ready(page);
}

/** From the start, through the beads by their last chapter, to the list after the Hail Holy Queen. */
async function toAfter(page: Page) {
	await press(page, 'Enter');
	await expect.poll(() => focused(page)).toBe('room/surface');
	await focus(page, 'chapters/c6');
	await press(page, 'Enter');
	await focus(page, 'transport/next');
	await press(page, 'Enter', 'Enter');
	await expect.poll(() => focused(page)).toBe('after/p0');
}

/** What is wrong with the open page of a prayer: words outside the screen, cut off, or shrunk too far. */
function pageFaults(page: Page) {
	return page.evaluate(() => {
		const out: string[] = [];
		const dialog = document.querySelector('dialog[open]');
		if (!dialog) return ['no prayer is open'];
		const sheet = dialog.querySelector('.sheet')!.getBoundingClientRect();
		const body = dialog.querySelector<HTMLElement>('.body');
		if (body) {
			if (body.scrollHeight > body.clientHeight + 1) out.push(`the words are ${body.scrollHeight - body.clientHeight}px too tall`);
			const fit = Number(getComputedStyle(body).getPropertyValue('--fit') || 1);
			if (fit < 0.88) out.push(`the words had to shrink to ${fit}`);
		}
		const header = dialog.querySelector('header')!;
		if (header.scrollWidth > header.clientWidth + 1) out.push('the heading is too wide');
		for (const el of dialog.querySelectorAll<HTMLElement>('.sheet h1, .sheet p, .sheet li, footer button, footer p')) {
			if (el.closest('.flow')) continue;
			const r = el.getBoundingClientRect();
			if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) out.push(`off the screen: ${el.textContent!.trim().slice(0, 30)}`);
			if (parseFloat(getComputedStyle(el).fontSize) < 15) out.push(`small text: ${el.textContent!.trim().slice(0, 30)}`);
		}
		// A litany page: every row is whole on one page or wholly off it.
		const flow = dialog.querySelector<HTMLElement>('.flow');
		if (flow) {
			const box = flow.parentElement!.getBoundingClientRect();
			let whole = 0;
			for (const li of flow.querySelectorAll('li')) {
				const r = li.getBoundingClientRect();
				const inside = r.left >= box.left - 1 && r.right <= box.right + 1 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1;
				const outside = r.right <= box.left + 1 || r.left >= box.right - 1;
				if (inside) whole++;
				else if (!outside) out.push(`a row is cut: ${li.textContent!.trim().slice(0, 30)}`);
			}
			if (!whole) out.push('a litany page with no rows');
			out.push(`rows:${whole}`);
			if (box.top < sheet.top) out.push('the rows start above the page');
		}
		return out;
	});
}

test.beforeEach(async ({ context }) => {
	await context.route('**/*', (route) => (route.request().method() === 'GET' ? route.continue() : route.abort()));
});

test('the start names the whole order for tonight, and the remote starts on Begin', async ({ page }) => {
	await open(page, '2026-10-07', { voice: true });
	expect(await focused(page)).toBe('start/begin');
	await expect(page.locator('main h1')).toHaveText('The Most Holy Rosary of the Blessed Virgin Mary');
	const order = page.locator('main ol > li');
	await expect(order).toHaveCount(11);
	await expect(order.nth(4)).toContainText('Litany of Our Lady');
	await expect(order.nth(4)).toContainText('because it is October');
	await expect(order.nth(10)).toContainText('Sign of the Cross');
	await expect(page.getByText('leads 1 to 4. From 5 on there is no recording')).toBeVisible();
	expect(await look(page)).toEqual([]);

	// The mysteries and the voice are changed with OK, and the screen says so.
	await focus(page, 'start/set');
	const before = await page.locator('main figcaption').innerText();
	await press(page, 'Enter');
	expect(await page.locator('main figcaption').innerText()).not.toBe(before);
	await expect(page.locator('main figcaption')).toContainText('Not today’s mysteries');
	await press(page, 'Enter', 'Enter');
	expect(await page.locator('main figcaption').innerText()).toBe(before);
	await focus(page, 'start/voice');
	await press(page, 'Enter', 'Enter');
	await expect(page.getByText('There is no recording: we read everything aloud together.')).toBeVisible();
	expect(await look(page)).toEqual([]);
});

test('a month without a litany has ten steps; Eastertide has the Regina Caeli', async ({ page }) => {
	await open(page, '2026-12-01');
	await expect(page.locator('main ol > li')).toHaveCount(10);
	await expect(page.locator('main')).not.toContainText('Litany');
	await expect(page.locator('main')).toContainText('The Angelus');
	await page.goto('/rosary?date=2026-05-12&tv');
	await ready(page);
	await expect(page.locator('main ol > li')).toHaveCount(11);
	await expect(page.locator('main')).toContainText('Regina Caeli');
	expect(await look(page)).toEqual([]);
});

test('one decade is chosen from a list, and Back from it returns to the start', async ({ page }) => {
	await open(page, '2026-10-07');
	await focus(page, 'start/decade');
	await press(page, 'Enter');
	await expect.poll(() => focused(page)).toBe('dialog-decade/d1');
	const box = await page.locator('dialog[open]').boundingBox();
	expect(Math.abs(box!.x + box!.width / 2 - 480)).toBeLessThan(3);
	await press(page, 'ArrowDown', 'ArrowDown', 'Enter');
	await expect.poll(() => focused(page)).toBe('room/surface');
	await expect(page.locator('main h2')).toHaveText('The Descent of the Holy Ghost');
	// Back from the decade is back at the start, on the button that led to it.
	await press(page, 'Escape');
	await expect.poll(() => focused(page)).toBe('start/decade');
	await expect(page.locator('main h1')).toHaveText('The Most Holy Rosary of the Blessed Virgin Mary');
});

test('with a place saved in the recording, the start offers to carry on, and its line still fits', async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem('oremus:rosary:angelica:glorious', '754'));
	await page.goto('/rosary?date=2026-10-07&tv');
	await ready(page);
	await expect(page.locator('[data-tv-key="start/begin"]')).toHaveText('Carry on · 12:34');
	expect(await focused(page)).toBe('start/begin');
	for (const key of ['start/begin', 'start/restart', 'start/decade', 'start/voice', 'start/set']) {
		await focus(page, key);
		expect(await focused(page)).toBe(key);
		expect(await page.locator('[data-ui="keys"]').evaluate((el) => el.scrollWidth - el.clientWidth), `the hint beside ${key}`).toBeLessThanOrEqual(0);
		expect(await look(page)).toEqual([]);
	}
});

test('the beads fit the screen, and Back from them returns to Begin', async ({ page }) => {
	await open(page, '2026-10-07');
	await press(page, 'Enter');
	await expect.poll(() => focused(page)).toBe('room/surface');
	// With Voice set to None, the recording scrubber is hidden and no floating hint bar covers the bottom rail.
	await expect(page.locator('[role="slider"]')).toHaveCount(0);
	await expect(page.locator('.tv-keyhint')).toHaveCount(0);
	const expectedSteps = ['Sign of the Cross', 'Apostles’ Creed', 'Our Father'];
	for (let s = 0; s < expectedSteps.length; s++) {
		await expect(page.locator('main h2')).toHaveText(expectedSteps[s]);
		const bar = await page.locator('[data-tv-key="transport/next"]').boundingBox();
		expect(bar!.y + bar!.height).toBeLessThanOrEqual(540);
		expect(await page.evaluate(() => document.querySelector('[data-ui="page"]')!.parentElement!.scrollTop)).toBe(0);
		await expect(page.locator('.tv-keyhint')).toHaveCount(0);
		// Step through every page of a multi-page prayer (the Apostles' Creed) before the next bead.
		for (let tries = 0; tries < 8 && s < expectedSteps.length - 1; tries++) {
			await press(page, 'ArrowRight');
			if ((await page.locator('main h2').innerText()) === expectedSteps[s + 1]) break;
		}
	}
	await press(page, 'Escape');
	await expect.poll(() => focused(page)).toBe('start/begin');
});

test('after the Hail Holy Queen: the list, each prayer a page at a time, and the end', async ({ page }) => {
	await open(page, '2026-10-07');
	await toAfter(page);
	const rows = page.locator('main ul > li');
	await expect(rows).toHaveCount(6);
	await expect(rows.nth(0)).toContainText('Litany of Our Lady');
	await expect(rows.nth(0)).toContainText('OK to open · October · 3 pages');
	await expect(rows.nth(5)).toContainText('then the Sign of the Cross');
	expect(await look(page)).toEqual([]);

	// Up from the first row is the menu; Down stops at the last row.
	await press(page, 'ArrowUp');
	expect(await focused(page)).toBe('topbar/rosary');
	await press(page, 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown');
	expect(await focused(page)).toBe('after/p5');
	await focus(page, 'after/p0');

	// OK opens the litany; the answer is named while invocations are on the page.
	await press(page, 'Enter');
	const dialog = page.locator('dialog[open]');
	await expect(dialog.locator('h1')).toHaveText('Litany of Our Lady');
	await expect(dialog).toContainText('Page 1 of 3');
	await expect(dialog).toContainText('All answer: pray for us.');
	await expect(dialog.locator('footer')).toContainText('Page 2');
	await press(page, 'ArrowUp', 'ArrowDown');
	expect(await focused(page)).toBe('dialog-read/next');
	await press(page, 'ArrowRight');
	await expect(dialog).toContainText('Page 2 of 3');
	await press(page, 'Enter');
	await expect(dialog).toContainText('Page 3 of 3');
	await expect(dialog).not.toContainText('All answer');
	await expect(dialog).toContainText('Lamb of God, who takest away the sins of the world,');
	await expect(dialog).toContainText('Let us pray. Grant, we beseech Thee');
	await expect(dialog.locator('footer')).toContainText('Next: St Michael');

	// On a prayer's last page OK goes straight on; Left comes back to that last page.
	await press(page, 'Enter');
	await expect(dialog.locator('h1')).toHaveText('St Michael the Archangel');
	await expect(dialog).toContainText('All together');
	await press(page, 'ArrowLeft');
	await expect(dialog.locator('h1')).toHaveText('Litany of Our Lady');
	await expect(dialog).toContainText('Page 3 of 3');
	await press(page, 'ArrowRight', 'ArrowRight');
	await expect(dialog.locator('h1')).toHaveText('Prayer to St Joseph');
	await expect(dialog).toContainText('To thee, O blessed Joseph, do we have recourse');

	// Back returns to the list, on the prayer that was open.
	await press(page, 'Escape');
	await expect(page.locator('dialog[open]')).toHaveCount(0);
	await expect.poll(() => focused(page)).toBe('after/p2');

	// Left on a prayer's first page goes to the one before, and from the first prayer to the list.
	await focus(page, 'after/p0');
	await press(page, 'Enter', 'ArrowLeft');
	await expect(page.locator('dialog[open]')).toHaveCount(0);
	await expect.poll(() => focused(page)).toBe('after/p0');

	// The last prayer ends the Rosary: back at the start, on Begin.
	await focus(page, 'after/p5');
	await press(page, 'Enter');
	await expect(dialog.locator('h1')).toHaveText('May the divine assistance');
	await expect(dialog.locator('footer')).toContainText('Finish');
	await press(page, 'Enter');
	await expect.poll(() => focused(page)).toBe('start/begin');
	await expect(page.locator('main h1')).toHaveText('The Most Holy Rosary of the Blessed Virgin Mary');

	// And Back from the list itself goes to the start.
	await toAfter(page);
	await press(page, 'Escape');
	await expect.poll(() => focused(page)).toBe('start/begin');
});

// Every litany and both languages: each page whole on the screen, no row lost between pages.
const MONTHS: [date: string, litany: string, rows: number][] = [
	['2026-03-10', 'Litany of St Joseph', 7 + 26],
	['2026-05-12', 'Litany of Our Lady', 7 + 49],
	['2026-06-16', 'Litany of the Sacred Heart', 7 + 33],
	['2026-07-14', 'Litany of the Most Precious Blood', 7 + 24],
	['2026-10-07', 'Litany of Our Lady', 7 + 49],
	['2026-12-01', '', 0]
];
for (const latin of [false, true]) {
	for (const [date, litany, rows] of MONTHS) {
		test(`${date.slice(0, 7)} in ${latin ? 'Latin' : 'English'}: every page of every prayer fits`, async ({ page }) => {
			await open(page, date, { latin });
			await toAfter(page);
			const titles = await page.locator('main ul > li').evaluateAll((list) => list.map((li) => li.children[0].children[1].textContent));
			expect(titles[0]).toBe(litany || 'St Michael the Archangel');
			expect(titles).toContain(date === '2026-05-12' ? 'Regina Caeli' : 'The Angelus');
			await press(page, 'Enter');
			const dialog = page.locator('dialog[open]');
			const seen: string[] = [];
			let litanyRows = 0;
			let litanyPages = 0;
			for (let i = 0; i < 30 && (await dialog.count()); i++) {
				const title = await dialog.locator('h1').innerText();
				const faults = await pageFaults(page);
				const counted = faults.find((f) => f.startsWith('rows:'));
				if (counted) {
					litanyRows += Number(counted.slice(5));
					litanyPages++;
				}
				expect(faults.filter((f) => !f.startsWith('rows:')), `${title}, page ${seen.filter((t) => t === title).length + 1}`).toEqual([]);
				seen.push(title);
				await press(page, 'ArrowRight');
			}
			expect([...new Set(seen)]).toEqual(titles);
			expect(litanyRows).toBe(rows);
			if (litany) expect(litanyPages, `${litany} pages of invocations`).toBeLessThanOrEqual(3);
			await expect.poll(() => focused(page)).toBe('start/begin');
			console.log(`${date} ${latin ? 'la' : 'en'}: ${[...new Set(seen)].map((t) => `${t} ${seen.filter((s) => s === t).length}`).join(', ')}`);
		});
	}
}

test('on a phone the closing prayers are one page to scroll', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/rosary?date=2026-10-07');
	await page.waitForFunction(() => Boolean(window.familyTv));
	await page.getByRole('button', { name: /Read Quietly/ }).click();
	await page.getByRole('button', { name: 'Closing prayers' }).click();
	await page.getByRole('button', { name: 'Next Bead' }).click();
	await page.getByRole('button', { name: 'After the Rosary' }).click();
	await expect(page.locator('main h1')).toHaveText('After the Rosary');
	await expect(page.locator('main section h2')).toHaveCount(6);
	await expect(page.locator('main')).toContainText('Queen of peace,');
	await expect(page.locator('main')).toContainText('everlasting happiness in heaven. Amen.');
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
	// (The phone's tab bar has its own small labels; the prayers themselves are checked at reading size.)
	expect(await look(page, { minText: 10 })).toEqual([]);
	expect(await page.locator('main .doc .prose, main .doc .lines li, main .doc .flow li').evaluateAll((els) => Math.min(...els.map((el) => parseFloat(getComputedStyle(el).fontSize))))).toBeGreaterThanOrEqual(17);
	await page.getByRole('button', { name: 'Finish' }).click();
	await expect(page.locator('main h1')).toHaveText('The Glorious Mysteries');
});
