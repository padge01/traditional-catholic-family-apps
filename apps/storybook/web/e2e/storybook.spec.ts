// The app as a family uses it, on a phone and a computer, by day and by evening. Every book is found from the library
// the dev server serves, never named here. With no library built (a fresh checkout), these are skipped.
import { expect, test, type Page } from '@playwright/test';

type Catalog = {
	shelves: { id: string; books: string[]; audiobooks?: string[] }[];
	books: { slug: string; film: boolean; music: boolean; readers: number }[];
	listen: { audiobooks: { id: string; bookSlug?: string; chapters: unknown[] }[]; music: { id: string }[] };
};

let catalog: Catalog | null = null;

test.beforeAll(async ({ request }) => {
	const res = await request.get('/content/catalog.json');
	catalog = res.ok() ? await res.json() : null;
});

test.beforeEach(() => test.skip(!catalog, 'no library built'));

/** Fails the test on any console error or uncaught error on the page. */
function watchErrors(page: Page) {
	const errors: string[] = [];
	page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
	page.on('pageerror', (e) => errors.push(String(e)));
	return errors;
}

async function noSidewaysScroll(page: Page) {
	expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
}

const SIZES = [
	{ name: 'phone', width: 390, height: 844 },
	{ name: 'computer', width: 1440, height: 900 },
	{ name: 'small computer', width: 1080, height: 800 }
];

for (const size of SIZES) {
	for (const scheme of ['light', 'dark'] as const) {
		test(`every page fits, ${size.name}, ${scheme}`, async ({ page }) => {
			await page.setViewportSize(size);
			await page.emulateMedia({ colorScheme: scheme });
			const errors = watchErrors(page);
			const c = catalog!;
			const paths = ['/', `/?shelf=${c.shelves[0].id}`, `/book/${c.shelves[0].books[0]}`, '/music'];
			if (c.listen.audiobooks[0]) paths.push(`/listen/${c.listen.audiobooks[0].id}`);
			for (const path of paths) {
				await page.goto(path);
				await expect(page.locator('main#main')).toBeVisible();
				await expect(page.locator('header')).toHaveCount(1);
				await noSidewaysScroll(page);
			}
			expect(errors).toEqual([]);
		});
	}
}

test('the header stays the same height on every page', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	const heights = new Set<number>();
	for (const path of ['/', '/music', `/book/${catalog!.shelves[0].books[0]}`]) {
		await page.goto(path);
		await expect(page.locator('main#main')).toBeVisible();
		heights.add(Math.round((await page.locator('header').boundingBox())!.height));
	}
	expect(heights.size).toBe(1);
});

test('it can be added to the home screen', async ({ page, request }) => {
	const res = await request.get('/manifest.webmanifest');
	expect(res.status()).toBe(200);
	const manifest = await res.json();
	expect(manifest).toMatchObject({ name: 'Storybook', short_name: 'Storybook', display: 'standalone', start_url: '/' });
	const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes);
	expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
	for (const icon of [...manifest.icons.map((i: { src: string }) => `/${i.src}`), '/apple-touch-icon.png']) {
		const r = await request.get(icon);
		expect(r.status(), icon).toBe(200);
		expect(r.headers()['content-type']).toBe('image/png');
	}
	await page.goto('/');
	await expect(page.locator('link[rel=manifest]')).toHaveAttribute('href', '/manifest.webmanifest');
	await expect(page.locator('meta[name=apple-mobile-web-app-capable]')).toHaveAttribute('content', 'yes');
	await expect(page.locator('meta[name=apple-mobile-web-app-status-bar-style]')).toHaveAttribute('content', 'default');
	await expect(page.locator('meta[name=viewport]')).not.toHaveAttribute('content', /viewport-fit=cover/);
});

test('the front page shows each shelf as a folder, and Music opens from the header', async ({ page }) => {
	await page.goto('/');
	const folders = page.getByRole('list', { name: 'Shelves' }).getByRole('listitem');
	await expect(folders).toHaveCount(catalog!.shelves.length);
	await page.getByRole('link', { name: 'Music', exact: true }).click();
	await expect(page).toHaveURL(/\/music$/);
});

test('a shelf pops open in a Drawer, and a picture book reads aloud with the words lit', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	const errors = watchErrors(page);
	await page.goto('/');
	await page.getByRole('list', { name: 'Shelves' }).getByRole('listitem').first().getByRole('button').click();
	const drawer = page.getByTestId('shelf-drawer');
	await expect(drawer).toBeVisible();
	await drawer.locator('a[href^="/book/"]').first().click();
	await expect(page).toHaveURL(/\/book\//);
	await expect(page.getByTestId('page-number')).toHaveText('Title page');

	await page.getByRole('button', { name: 'Page after' }).click();
	await expect(page.getByTestId('page-number')).toHaveText(/^Page 1 of \d+$/);

	await page.getByRole('button', { name: 'Read to me' }).click();
	await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
	await expect(page.locator('[data-said]')).toHaveCount(1, { timeout: 10_000 });

	// +15s / -15s skip within the recording, and tapping a word jumps straight to it.
	const audio = page.locator('audio[data-player]');
	const beforeSkip = await audio.evaluate((a: HTMLAudioElement) => a.currentTime);
	await page.getByRole('button', { name: 'On 15 seconds' }).click();
	await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime), { timeout: 5_000 }).toBeGreaterThan(beforeSkip + 10);
	await page.getByRole('button', { name: 'Back 15 seconds' }).click();
	await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime), { timeout: 5_000 }).toBeLessThan(beforeSkip + 5);

	await page.getByRole('button', { name: 'Pause' }).click();
	const targetWord = page.locator('[data-w]').nth(3);
	if (await targetWord.count()) {
		await targetWord.click();
		await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
		await page.getByRole('button', { name: 'Pause' }).click();
	}

	// The place is kept, and the front page offers to carry on.
	await page.getByRole('link', { name: 'Storybook, the bookshelf' }).click();
	await expect(page.getByTestId('carry-on')).toContainText(/Page \d+ of \d+/);
	expect(errors).toEqual([]);
});

test('on desktop, a shelf opens as a full page under the header without a bottom drawer', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	const errors = watchErrors(page);
	await page.goto('/');
	await page.getByRole('list', { name: 'Shelves' }).getByRole('listitem').first().getByRole('button').click();
	const shelfPage = page.getByTestId('shelf-page');
	await expect(shelfPage).toBeVisible();
	await expect(page.getByTestId('shelf-drawer')).toHaveCount(0);
	await expect(page.locator('header')).toBeVisible();
	await shelfPage.getByRole('link', { name: 'All shelves' }).click();
	await expect(page.getByRole('list', { name: 'Shelves' })).toBeVisible();
	expect(errors).toEqual([]);
});

test('an audiobook plays from its shelf, changes chapter, and sleeps', async ({ page }) => {
	const shelfWithAudio = catalog!.shelves.find((s) => (s.audiobooks?.length ?? 0) > 0);
	test.skip(!shelfWithAudio, 'no standalone audiobooks on shelves');
	const errors = watchErrors(page);
	await page.goto(`/?shelf=${shelfWithAudio!.id}`);
	const shelf = page.getByTestId('shelf-page');
	await expect(shelf).toBeVisible();
	await shelf.locator('a[href^="/listen/"]').first().click();
	await expect(page).toHaveURL(/\/listen\/[a-z0-9-]+$/);

	// Opening it readies the recording.
	const audio = page.locator('audio[data-player]');
	await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.duration), { timeout: 15_000 }).toBeGreaterThan(0);

	await page.getByTestId('play-pause').click();
	await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => !a.paused && a.currentTime > 0.2), { timeout: 15_000 }).toBe(true);
	await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();

	if (catalog!.listen.audiobooks[0].chapters.length > 1) {
		const second = page.getByTestId('chapter-list').getByRole('button').nth(1);
		await second.click();
		await expect(second).toHaveAttribute('aria-current', 'true');
		await expect(page.getByTestId('chapter-heading')).toContainText(/^Chapter 2 of/);
		await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => !a.paused && a.duration > 0), { timeout: 15_000 }).toBe(true);
	}

	const sleep = page.getByRole('group', { name: 'Sleep timer' });
	await sleep.getByRole('button', { name: '15 min' }).click();
	await expect(sleep.getByRole('button', { name: '15 min' })).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByTestId('sleep-status')).toHaveText(/^Stops in 1[45]:\d\d$/);
	await sleep.getByRole('button', { name: 'End of chapter' }).click();
	await expect(page.getByTestId('sleep-status')).toHaveText('Stops at the end of this chapter');
	await sleep.getByRole('button', { name: 'Off' }).click();
	await expect(page.getByTestId('sleep-status')).toHaveText('Plays on until you stop it');

	// It plays on elsewhere, in the mini-player, which leads back.
	await page.getByRole('link', { name: 'Books', exact: true }).click();
	const mini = page.getByTestId('mini-player');
	await expect(mini).toBeVisible();
	await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => !a.paused)).toBe(true);
	await mini.getByRole('button', { name: 'Pause' }).click();
	await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.paused)).toBe(true);
	await mini.getByRole('link').click();
	await expect(page).toHaveURL(/\/listen\/[a-z0-9-]+$/);
	await expect(mini).toHaveCount(0);

	// Speed is remembered, progress survives a full reload, and Mark finished / Start over work.
	const speed = page.getByRole('group', { name: 'Playback speed' });
	await speed.getByRole('button', { name: '1.25×' }).click();
	await expect(speed.getByRole('button', { name: '1.25×' })).toHaveAttribute('aria-pressed', 'true');
	await page.reload();
	await expect(page.getByRole('group', { name: 'Playback speed' }).getByRole('button', { name: '1.25×' })).toHaveAttribute('aria-pressed', 'true');
	if (catalog!.listen.audiobooks[0].chapters.length > 1) {
		await expect(page.getByTestId('chapter-heading')).toContainText(/^Chapter 2 of/);
	}
	await page.getByRole('button', { name: 'Mark finished' }).click();
	await expect(page.getByRole('button', { name: 'Start over' })).toBeVisible();
	await page.reload();
	await page.getByRole('button', { name: 'Start over' }).click();
	await expect(page.getByRole('button', { name: 'Mark finished' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Start over' })).toHaveCount(0);
	expect(errors).toEqual([]);
});

test('music plays at a press, with repeat and the sleep timer', async ({ page }) => {
	test.skip(!catalog!.listen.music.length, 'no music');
	const errors = watchErrors(page);
	await page.goto('/music');
	await page.getByTestId('music-track').first().click();
	const audio = page.locator('audio[data-player]');
	await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => !a.paused && a.currentTime > 0.2), { timeout: 15_000 }).toBe(true);
	await expect(page.getByTestId('music-track').first()).toContainText('Playing');
	await expect(page.getByRole('group', { name: 'Repeat' }).getByRole('button', { name: 'Repeat all' })).toHaveAttribute('aria-pressed', 'true');

	// From any page, the mini-player opens the music's full controls.
	await page.getByRole('link', { name: 'Books', exact: true }).click();
	await page.getByTestId('mini-player').getByRole('button', { name: /open the player/ }).click();
	const sheet = page.getByRole('dialog');
	await expect(sheet.getByRole('slider', { name: 'Position' })).toBeVisible();
	await sheet.getByRole('group', { name: 'Sleep timer' }).getByRole('button', { name: '30 min' }).click();
	await expect(sheet.getByTestId('sleep-status')).toHaveText(/^Stops in (30:00|29:\d\d)$/);
	expect(errors).toEqual([]);
});

test('a title with both editions switches cleanly between Picture Book and Audiobook', async ({ page }) => {
	const paired = catalog!.listen.audiobooks.find((a) => a.bookSlug);
	test.skip(!paired, 'no paired title');
	const errors = watchErrors(page);
	await page.goto(`/book/${paired!.bookSlug}`);
	const tabs = page.getByRole('tablist', { name: 'Edition' });
	await expect(tabs).toBeVisible();
	await tabs.getByRole('tab', { name: /Audiobook|Listen/ }).click();
	await expect(page).toHaveURL(new RegExp(`/listen/${paired!.id}$`));
	await page.getByRole('tablist', { name: 'Edition' }).getByRole('tab', { name: /Picture Book/ }).click();
	await expect(page).toHaveURL(new RegExp(`/book/${paired!.bookSlug}$`));
	expect(errors).toEqual([]);
});

test('a book with film and music offers readings, I’ll read music, and Watch film in one opener', async ({ page }) => {
	const withFilm = catalog!.books.find((b) => b.film);
	test.skip(!withFilm, 'no book with film in library');
	const errors = watchErrors(page);
	await page.goto(`/book/${withFilm!.slug}`);
	const tabs = page.getByRole('tablist', { name: 'Edition' });
	await expect(tabs).toBeVisible();

	if (withFilm!.music) {
		const voices = page.getByRole('group', { name: 'Who reads it' });
		await voices.getByRole('button', { name: /I’ll read/ }).click();
		await page.getByRole('button', { name: 'Play music' }).click();
		const audio = page.locator('audio[data-player]');
		await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => !a.paused && a.currentTime > 0.1), { timeout: 15_000 }).toBe(true);
	}

	await tabs.getByRole('tab', { name: /Film|film/ }).click();
	const filmSection = page.getByTestId('book-film');
	await expect(filmSection).toBeVisible();
	const video = filmSection.locator('video');
	await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState >= 1 && v.duration > 0), { timeout: 15_000 }).toBe(true);
	// Switching to film paused any background audio player.
	await expect.poll(() => page.locator('audio[data-player]').evaluate((a: HTMLAudioElement) => a.paused)).toBe(true);

	await tabs.getByRole('tab', { name: /Picture Book|Read/ }).click();
	await expect(page.getByTestId('story-words')).toBeVisible();
	expect(errors).toEqual([]);
});
