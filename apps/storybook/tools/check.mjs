// Checks the sample in the installed Chrome: turning by keys, taps and swipes; the TV remote on the shelf;
// and that "Read to me" turns each page when the recording reaches it.   node tools/check.mjs [base url]
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:5310';
const browser = await puppeteer.launch({
	executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
	headless: true,
	args: ['--autoplay-policy=no-user-gesture-required']
});
let failed = 0;
const ok = (cond, msg) => (console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`), cond || failed++);
const at = (page) => page.$eval('main', (m) => Number(m.dataset.at));
const settle = (ms = 700) => new Promise((r) => setTimeout(r, ms));

async function open(viewport, path) {
	const page = await browser.newPage();
	await page.setViewport(viewport);
	await page.goto(`${base}/`, { waitUntil: 'networkidle0' });
	await page.evaluate(() => localStorage.clear());
	await page.goto(`${base}${path}`, { waitUntil: 'networkidle0' });
	await settle();
	return page;
}

// Phone: taps and swipes.
{
	const page = await open({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, '/book/peter-rabbit');
	ok((await at(page)) === 0, 'phone: opens on the title page');
	await page.touchscreen.tap(320, 600);
	await settle();
	ok((await at(page)) === 1, 'phone: a tap on the right turns on');
	await page.touchscreen.tap(60, 600);
	await settle();
	ok((await at(page)) === 0, 'phone: a tap on the left turns back');
	const swipe = async (x0, x1) => {
		await page.touchscreen.touchStart(x0, 500);
		for (let k = 1; k <= 8; k++) await page.touchscreen.touchMove(x0 + ((x1 - x0) * k) / 8, 500);
		await page.touchscreen.touchEnd();
		await settle(900);
	};
	await swipe(340, 60);
	ok((await at(page)) === 1, 'phone: a swipe left turns on');
	await swipe(340, 60);
	await swipe(60, 340);
	ok((await at(page)) === 1, 'phone: a swipe right turns back');
	await page.close();
	const again = await browser.newPage();
	await again.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
	await again.goto(`${base}/book/peter-rabbit`, { waitUntil: 'networkidle0' });
	await settle();
	ok((await at(again)) === 1, 'phone: the book reopens at the page the reader reached');
	await again.close();
}

// Laptop: keys and the arrow buttons.
{
	const page = await open({ width: 1440, height: 900 }, '/book/aesop');
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowRight');
	await settle();
	ok((await at(page)) === 2, 'laptop: → → turns two pages');
	await page.keyboard.press('ArrowLeft');
	await settle();
	ok((await at(page)) === 1, 'laptop: ← turns back');
	await page.click('button[aria-label="Next page"]');
	await settle();
	ok((await at(page)) === 2, 'laptop: the › button turns on');
	await page.keyboard.press('Escape');
	await page.waitForSelector('.tiles');
	ok(new URL(page.url()).pathname === '/', 'laptop: Escape goes back to the shelf');
	await page.close();
}

// TV: the remote on the shelf, then Enter to play and pause.
{
	const page = await open({ width: 960, height: 540, deviceScaleFactor: 2 }, '/?tv');
	const focused = () => page.evaluate(() => document.activeElement?.getAttribute('data-slug') ?? document.activeElement?.textContent?.trim());
	ok((await focused()) === 'peter-rabbit', 'tv: the shelf starts on the first book');
	await page.keyboard.press('ArrowRight');
	ok((await focused()) === 'aesop', 'tv: → moves to the next cover');
	await page.keyboard.press('ArrowUp');
	ok(!!(await focused()), `tv: ↑ reaches the header (${await focused()})`);
	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowRight');
	ok((await focused()) === 'mother-goose', 'tv: ↓ then → → reaches the fourth cover');
	await page.keyboard.press('Enter');
	await page.waitForSelector('main.reader');
	await settle();
	ok(page.url().endsWith('/book/mother-goose?tv'), 'tv: OK opens the book, still in TV mode');
	ok((await page.$('header.bar')) === null, 'tv: no small controls in the reader');
	await page.keyboard.press('Enter');
	await settle(1500);
	ok(await page.$eval('audio', (a) => !a.paused && a.currentTime > 0.3), 'tv: OK starts reading aloud');
	await page.keyboard.press('Enter');
	await settle(300);
	ok(await page.$eval('audio', (a) => a.paused), 'tv: OK again pauses');
	await page.keyboard.press('ArrowRight');
	await settle();
	ok((await at(page)) === 1, 'tv: → turns the page');
	await page.keyboard.press('Escape');
	await page.waitForSelector('.tiles');
	ok(page.url().endsWith('/?tv'), 'tv: Back returns to the shelf in TV mode');
	await page.close();
}

// Read to me: play from just before a page begins and note the recording's time when the page turns.
const checks = { 'peter-rabbit': [5, 13, 22], aesop: [2, 4, 6], 'mother-goose': [2, 5, 9] };
for (const [slug, ks] of Object.entries(checks)) {
	const book = JSON.parse(readFileSync(`static/books/${slug}/book.json`, 'utf8'));
	for (const k of ks) {
		const page = await open({ width: 1440, height: 900 }, `/book/${slug}`);
		const start = book.pages[k].start;
		const t = await page.evaluate(async (k, start) => {
			const main = document.querySelector('main');
			const audio = document.querySelector('audio');
			// Start on the page before, a few seconds before this page begins.
			document.querySelector('button[aria-label="Next page"]');
			for (let i = 0; i < k - 1; i++) document.querySelector('button[aria-label="Next page"]').click();
			await new Promise((r) => setTimeout(r, 900));
			audio.currentTime = Math.max(0, start - 3);
			await audio.play();
			return await new Promise((resolve) => {
				const mo = new MutationObserver(() => {
					if (Number(main.dataset.at) === k) resolve(audio.currentTime);
				});
				mo.observe(main, { attributes: true });
				setTimeout(() => resolve(null), 9000);
			});
		}, k, start);
		const first = book.pages[k].times[0];
		ok(t !== null && t - start < 0.35 && t >= start - 0.05, `${slug} page ${k}: turned at ${t?.toFixed(2)}s; page starts ${start}s, first word ${first}s`);
		await page.close();
	}
}

await browser.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
