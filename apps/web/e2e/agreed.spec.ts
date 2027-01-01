// What the owner agreed to on 1 January 2027 from the designer's review, as somebody meets it on a page: on a phone and a laptop, and with large letters.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { grow, isBig } from './screens.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
const main = (page: Page) => page.locator('main'), button = (page: Page, name: string | RegExp) => main(page).getByRole('button', { name, ...(typeof name === 'string' ? { exact: true } : {}) });
const open = async (page: Page, look: Look, at: string) => { if (isBig(look)) await grow(page, look); await page.goto(at); await expect(main(page)).toBeVisible(); };
const to = async (page: Page, hash: string) => { await page.evaluate((h) => { location.hash = h; }, hash); };
const good = async (page: Page) => { expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing beside the page').toBe(true); expect((await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]); };

test('a subscription that is let go: the card says who has to act, and the cancelling stands on the list', async ({ page, look }) => {
  await open(page, look, '/?demo#/bell'); await button(page, 'Let it lapse').click(); await expect(main(page).getByText('You let Hotstar go. Cancel it there today, or it renews tomorrow.')).toBeVisible(); await good(page);
  await to(page, '#/tasks'); await expect(main(page).locator('.task-row').filter({ hasText: 'Cancel Hotstar' })).toHaveCount(1); await good(page);
});
test('a bill put off on its last day keeps a quiet row on the day', async ({ page, look }) => {
  await open(page, look, '/?demo#/tasks'); await main(page).getByRole('link', { name: /electricity bill/i }).click(); await button(page, 'Not today').click(); await expect(main(page).getByText('Today was its last day.')).toBeVisible();
  await to(page, '#/'); const row = page.locator('.day-row').filter({ hasText: 'electricity bill' }); await expect(row).toHaveCount(1); await expect(row).toContainText('put off'); await expect(row).toContainText('last day'); await good(page);
});
