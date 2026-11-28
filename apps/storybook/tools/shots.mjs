// Screenshots of the shelf and a reader page at the three sizes, in day and evening, with the installed Chrome.
//   node tools/shots.mjs <base url> <out dir>
import puppeteer from 'puppeteer-core';

const [base = 'http://localhost:5310', out = 'shots'] = process.argv.slice(2);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sizes = {
	phone: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
	laptop: { width: 1440, height: 900, deviceScaleFactor: 1 },
	tv: { width: 960, height: 540, deviceScaleFactor: 2 }
};
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const errors = [];
for (const [name, viewport] of Object.entries(sizes)) {
	for (const paper of ['day', 'evening']) {
		const page = await browser.newPage();
		page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
		page.on('console', (m) => m.type() === 'error' && errors.push(`${name}: ${m.text()}`));
		await page.setViewport(viewport);
		await page.evaluateOnNewDocument((p) => localStorage.setItem('storybook:paper', p), paper);
		const q = name === 'tv' ? '?tv' : '';
		await page.goto(`${base}/${q}`, { waitUntil: 'networkidle0' });
		await page.evaluate(() => document.fonts.ready);
		await page.screenshot({ path: `${out}/shelf-${name}-${paper}.png` });
		for (const [slug, n] of [['peter-rabbit', 0], ['peter-rabbit', 4], ['aesop', 3], ['mother-goose', 5], ['aesop', 8]]) {
			await page.evaluate((s, n) => localStorage.setItem(`storybook:place:family:${s}`, String(n)), slug, n);
			await page.goto(`${base}/book/${slug}${q}`, { waitUntil: 'networkidle0' });
			await page.evaluate(() => document.fonts.ready);
			await new Promise((r) => setTimeout(r, 600));
			await page.screenshot({ path: `${out}/${slug}-${n}-${name}-${paper}.png` });
		}
		// Reading aloud, part-way through a page, so the marked word shows.
		await page.evaluate(() => localStorage.setItem(`storybook:place:Reader:peter-rabbit`, '0'));
		await page.goto(`${base}/book/peter-rabbit${q}`, { waitUntil: 'networkidle0' });
		await page.evaluate(async () => {
			const a = document.querySelector('audio');
			a.currentTime = 104; // page 11, mid-sentence
			await a.play();
		});
		await new Promise((r) => setTimeout(r, 2600));
		await page.screenshot({ path: `${out}/reading-${name}-${paper}.png` });
		await page.close();
	}
}
await browser.close();
console.log(errors.length ? errors.join('\n') : 'no page errors');
