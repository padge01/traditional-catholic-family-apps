// The controls every phone and web check uses. On a phone the sections and the reader's settings are behind the menu.
import { expect, test as base, type Page } from '@playwright/test';

/** Every check fails on an error from the page or its console. */
export const test = base.extend<{ errors: string[] }>({
	errors: [async ({ page }, use) => {
		const errors: string[] = [];
		page.on('pageerror', error => errors.push(error.message));
		page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
		await use(errors);
		expect(errors).toEqual([]);
	}, { auto: true }]
});
export { expect };

export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
export const main = (page: Page) => page.locator('#main');
/** The first page of a run waits for the development server to build. */
export const start = { timeout: 25000 };

export const onPhone = (page: Page) => page.viewportSize()!.width < 768;
/** A painting stands beside the words, with the whole order under it. */
export const onComputer = (page: Page) => page.viewportSize()!.width >= 950;

const menu = (page: Page) => page.getByRole('dialog', { name: 'Menu' });
export async function openMenu(page: Page) {
	await button(page, 'Menu').click(start);
	await expect(menu(page)).toHaveCount(1);
	return menu(page);
}

export async function goTo(page: Page, section: string) {
	if (onPhone(page)) await openMenu(page);
	await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: section, exact: true }).click(start);
	await expect(menu(page)).toHaveCount(0);
}

async function setting(page: Page, group: string, choice: string, control: string) {
	if (!onPhone(page)) return button(page, control).click(start);
	const open = await openMenu(page);
	await open.getByRole('group', { name: group }).getByRole('button', { name: choice, exact: true }).click();
	await button(page, 'Close').click();
	await expect(open).toHaveCount(0);
}
export const readIn = (page: Page, font: 'Original' | 'Literata') => setting(page, 'Reading font', font, 'Literata reading font');
export const pagesFor = (page: Page, time: 'Day' | 'Evening') => setting(page, 'Pages', time, time);

export async function openChant(page: Page) {
	const chant = page.getByRole('button', { name: /^Sacred chant/ });
	if (onPhone(page) && !await menu(page).count()) await openMenu(page);
	await chant.click(start);
}

/** A choice behind its own small button, named with the choice in use. */
export const chooser = (page: Page, label: string, chosen = '') => page.getByRole('combobox', { name: `${label}: ${chosen}` });
export async function choose(page: Page, label: string, option: string) {
	await chooser(page, label).click(start);
	await page.getByRole('option', { name: option }).click();
	await expect(chooser(page, label, option)).toBeVisible();
}

/** Nothing runs past the page's side. */
export async function fitsAcross(page: Page, what?: string) {
	expect(await page.evaluate(() => Math.max(...[...document.querySelectorAll('body *')]
		.filter(el => el.checkVisibility() && !el.closest('.sr-only')).map(el => el.getBoundingClientRect().right)) - innerWidth), what).toBeLessThanOrEqual(1);
}
