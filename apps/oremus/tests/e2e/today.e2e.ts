import { expect, test, type Page } from '@playwright/test';
import { look, ready } from '@family/tv-kit/testing';

/** Today on the TV, used the way the family uses it, and then every day of three years looked at. */
const focused = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('[data-tv-key]')?.dataset.tvKey ?? null);
const heading = (page: Page) => page.locator('main h1').innerText();
const date = (page: Page) => page.locator('main p b').first().innerText();

async function press(page: Page, ...keys: string[]) {
	for (const k of keys) {
		await page.keyboard.press(k);
		await page.waitForTimeout(70);
	}
}

test.beforeEach(async ({ context }) => {
	await context.route('**/*', (route) => (route.request().method() === 'GET' ? route.continue() : route.abort()));
});

test('the remote starts on the picture; Left and Right turn the day; Back returns', async ({ page }) => {
	await page.goto('/?date=2026-11-27&tv');
	await ready(page);
	expect(await focused(page)).toBe('today/picture');
	expect(await date(page)).toBe('Friday, November 27, 2026');
	await expect(page.getByText('Abstinence', { exact: true })).toBeVisible();

	await press(page, 'ArrowRight');
	expect(await date(page)).toBe('Saturday, November 28, 2026');
	expect(await focused(page)).toBe('today/picture');
	await press(page, 'ArrowRight');
	expect(await heading(page)).toBe('1st Sunday of Advent');
	await press(page, 'ArrowLeft', 'ArrowLeft', 'ArrowLeft');
	expect(await date(page)).toBe('Thursday, November 26, 2026');
});

test('OK opens the picture with what it shows and where it is kept; Back closes it', async ({ page }) => {
	await page.goto('/?date=2026-11-27&tv');
	await ready(page);
	await press(page, 'Enter');
	const dialog = page.locator('dialog[open]');
	await expect(dialog).toBeVisible();
	await expect(dialog.locator('h1')).toHaveText('Christ before Pilate');
	await expect(dialog).toContainText('Simon Bening, about 1525-1530');
	await expect(dialog).toContainText('Prayer Book of Cardinal Albrecht of Brandenburg. Los Angeles, J. Paul Getty Museum');
	await expect(dialog).toContainText('Look closely:');
	// The arrows do nothing behind the open picture.
	await press(page, 'ArrowRight', 'ArrowDown');
	await expect(dialog).toBeVisible();
	await press(page, 'Escape');
	await expect(dialog).toBeHidden();
	await expect.poll(() => focused(page)).toBe('today/picture');
	expect(await date(page)).toBe('Friday, November 27, 2026');
});

test('Down reaches the line at the foot; OK there goes to that day; Up returns to the picture and the menu', async ({ page }) => {
	await page.goto('/?date=2026-11-27&tv');
	await ready(page);
	await press(page, 'ArrowDown');
	expect(await focused(page)).toBe('days/next');
	await press(page, 'Enter');
	expect(await date(page)).toBe('Saturday, November 28, 2026');
	expect(await focused(page)).toBe('days/next');
	await press(page, 'ArrowLeft', 'Enter');
	expect(await focused(page)).toBe('days/prev');
	expect(await date(page)).toBe('Friday, November 27, 2026');
	await press(page, 'ArrowLeft', 'ArrowDown');
	expect(await focused(page)).toBe('days/prev'); // the line stops at its ends
	await press(page, 'ArrowUp');
	expect(await focused(page)).toBe('today/picture');
	await press(page, 'ArrowUp');
	expect(await focused(page)).toBe('topbar/today');
	await press(page, 'ArrowDown');
	expect(await focused(page)).toBe('today/picture');
});

test('Christmas Eve is a day of fast and abstinence; a Holy Day says so', async ({ page }) => {
	await page.goto('/?date=2026-12-24&tv');
	await ready(page);
	await expect(page.getByText('Fast and abstinence', { exact: true })).toBeVisible();
	await page.goto('/?date=2026-12-08&tv');
	await ready(page);
	await expect(page.getByText('Holy Day of Obligation', { exact: true })).toBeVisible();
});

test('every day of 2026 to 2028 fits the screen, with its picture, and every picture opens', async ({ page }) => {
	test.setTimeout(900_000);
	await page.goto('/?date=2026-01-01&tv');
	await ready(page);
	const problems: string[] = [];
	const shrunk: Record<string, number> = {};
	const opened = new Set<string>();
	for (let i = 0; i < 1096; i++) {
		const day = await page.evaluate(async () => {
			const out: string[] = [];
			const main = document.querySelector('main')!;
			const img = main.querySelector('img')!;
			if (!img.complete) await new Promise((r) => (img.onload = img.onerror = r));
			if (!img.naturalWidth) out.push(`picture did not load: ${img.getAttribute('src')}`);
			const fits: string[] = [];
			for (const box of main.querySelectorAll<HTMLElement>('[style*="--fit"]')) {
				if (box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1) out.push(`does not fit: "${box.innerText.slice(0, 50).replace(/\s+/g, ' ')}"`);
				fits.push(box.style.getPropertyValue('--fit'));
			}
			const screen = main.getBoundingClientRect();
			for (const el of main.querySelectorAll('h1, p, figcaption, button, img')) {
				const r = el.getBoundingClientRect();
				if (r.bottom > screen.bottom + 0.5 || r.right > screen.right + 0.5 || r.top < screen.top - 0.5) out.push(`${el.localName} is outside the screen`);
			}
			const rows = main.querySelector('h1')!.getClientRects().length;
			return { out, fits, src: img.getAttribute('src')!, when: main.querySelector('p b')!.textContent!, rows };
		});
		const expected = new Date(Date.UTC(2026, 0, 1 + i)).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
		expect(day.when).toBe(expected);
		for (const p of [...day.out, ...(await look(page))]) problems.push(`${day.when}: ${p}`);
		shrunk[day.fits.join(' ')] = (shrunk[day.fits.join(' ')] ?? 0) + 1;
		if (!opened.has(day.src)) {
			opened.add(day.src);
			await page.keyboard.press('Enter');
			await page.locator('dialog[open] img').waitFor();
			const wrong = await page.evaluate(async () => {
				const d = document.querySelector('dialog[open]')!;
				const out: string[] = [];
				const img = d.querySelector('img')!;
				if (!img.complete) await new Promise((r) => (img.onload = img.onerror = r));
				if (!img.naturalWidth) out.push('opened picture did not load');
				const side = d.querySelector<HTMLElement>('[style*="--fit"]')!;
				if (side.scrollHeight > side.clientHeight + 1) out.push(`opened picture's words do not fit (${side.style.getPropertyValue('--fit')})`);
				for (const el of d.querySelectorAll('h1, p, button')) {
					const r = el.getBoundingClientRect();
					if (r.bottom > innerHeight + 0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.left < -0.5) out.push(`opened picture: ${el.localName} is outside the screen`);
				}
				if (/[àâçéèêîôû]|\b(vers|Maître|Heures|Livre|siècle)\b/.test((side.querySelector('p')?.textContent ?? '').replace(/Très Riches Heures|Étienne|Angoulême|Bibliothèque|Musée Condé|Besançon|Échevinage|Neufchâtel|Bartolomé|Lübeck/g, ''))) out.push(`French left in: ${side.querySelector('p')!.textContent}`);
				return out;
			});
			for (const p of wrong) problems.push(`${day.when}: ${p}`);
			await page.keyboard.press('Escape');
			await page.locator('dialog[open]').waitFor({ state: 'hidden' });
			await expect.poll(() => focused(page)).toBe('today/picture');
		}
		await page.keyboard.press('ArrowRight');
		await page.waitForFunction((was) => document.querySelector('main p b')?.textContent !== was, day.when);
	}
	console.log(`pictures opened: ${opened.size}; text sizes used (main, yesterday, tomorrow): ${JSON.stringify(shrunk)}`);
	expect(problems).toEqual([]);
	expect(opened.size).toBe(217);
});

test('opened on another day (from the Calendar), stepping onto today shows today', async ({ page }) => {
	const iso = (offset: number) => {
		const d = new Date();
		d.setDate(d.getDate() + offset);
		return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	};
	const long = (offset: number) => {
		const d = new Date();
		d.setDate(d.getDate() + offset);
		return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
	};
	await page.goto(`/?date=${iso(-2)}&tv`);
	await ready(page);
	expect(await date(page)).toBe(long(-2));
	await press(page, 'ArrowRight', 'ArrowRight');
	expect(await date(page)).toBe(long(0));
	await press(page, 'ArrowRight');
	expect(await date(page)).toBe(long(1));
	await press(page, 'Escape'); // Back returns to today
	expect(await date(page)).toBe(long(0));
	expect(await focused(page)).toBe('today/picture');
});

// A laptop window or a bigger TV: the same screen, scaled to fill, and the remote still works.
for (const [width, height] of [[2000, 1150], [1280, 720], [1440, 900]] as const) {
	test(`in a ${width} by ${height} window the TV screen fills it`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await page.goto("/?date=2026-11-27&tv");
		const frame = page.frameLocator('iframe[title="The TV screen"]');
		await expect(frame.locator('h1')).toBeVisible();
		const box = (await page.locator('iframe').boundingBox())!;
		const fit = Math.min(width / 960, height / 540);
		expect(Math.abs(box.width - 960 * fit)).toBeLessThan(1);
		expect(Math.abs(box.height - 540 * fit)).toBeLessThan(1);
		expect(box.x).toBeGreaterThanOrEqual(-0.5);
		expect(box.y).toBeGreaterThanOrEqual(-0.5);
		// Inside, the screen is the stick's own size, and the keys reach it.
		const inner = page.frames()[1];
		await inner.waitForFunction(() => window.innerWidth === 960 && window.innerHeight === 540 && Boolean(window.familyTv));
		const title = await frame.locator('h1').innerText();
		await page.keyboard.press('ArrowRight');
		await expect(frame.locator('h1')).not.toHaveText(title);
	});
}
