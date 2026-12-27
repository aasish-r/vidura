// Money and Body from the first day (#184): with no records, with one, with two and with months. Each has its picture.
import type { Page } from '@playwright/test';
import { expect, test } from './errors.ts';
import { say } from './screens.ts';

const PAGES = [['money', 'Money', ['Spending', 'Put away']], ['body', 'Body', ['Weight', 'Sleep', 'Steps']]] as const;
const TOLD = { None: [], One: ['Paid 600 for dinner', 'Weight 72 kg'], Two: ['Paid 600 for dinner', 'Paid 240 for lunch', 'Weight 72 kg', 'Slept 7 hours'] } as const;
const lane = (page: Page, name: string) => page.locator('.lane:not(.blank, .add)').filter({ has: page.getByText(name, { exact: true }) });
const frame = async (page: Page, lanes: readonly string[]) => {
  for (const x of ['Goals', 'Money', 'Body', 'Time']) await expect(page.getByRole('main').getByRole('link', { name: x, exact: true }).or(page.getByRole('navigation').getByRole('link', { name: x, exact: true })).first()).toBeVisible();
  for (const x of lanes) await expect(lane(page, x)).toHaveCount(1);
  await expect(page.locator('.lane-scale .is-now').first()).toBeVisible(); expect(await page.locator('.lane-scale').first().locator('span:not(.is-now)').count()).toBeGreaterThan(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'nothing runs out of the page').toBeLessThanOrEqual(0);
};
for (const [many, told] of Object.entries(TOLD)) for (const [key, title, lanes] of PAGES) test(`${title} keeps its frame with ${many.toLowerCase()} on record`, async ({ page }, info) => {
  await page.goto('/'); for (const x of told) await say(page, x); await page.goto(`/#/track/${key}`); await frame(page, lanes);
  const main = page.getByRole('main');
  if (key === 'money') { await expect(main.getByRole('link', { name: 'Every entry' })).toBeVisible(); await expect(main.getByRole('link', { name: 'Have and owe' })).toBeVisible(); await expect(lane(page, 'Spending')).toContainText(told.length ? /₹/ : 'nothing yet'); await expect(lane(page, 'Put away')).toContainText('nothing yet'); }
  else { await expect(main.getByRole('heading', { name: 'Coming up' })).toBeVisible(); await expect(main.getByRole('heading', { name: 'Health record' })).toBeVisible(); await expect(lane(page, 'Weight')).toContainText(told.length ? '72 kg' : 'nothing yet'); await expect(lane(page, 'Sleep')).toContainText(many === 'Two' ? '7h' : 'nothing yet'); await expect(lane(page, 'Cycle')).toHaveCount(0); }
  // A point stands only where somebody told one.
  await expect(page.locator('.lane-box i.dot:not(.ring-dot)')).toHaveCount(!told.length ? 0 : key === 'money' || many === 'One' ? 1 : 2);
  if (!told.length) expect(await main.innerText()).not.toMatch(/\d/);
  await page.screenshot({ path: `pictures/${info.project.name}/${title}${many}.png`, fullPage: true });
});
for (const [key, title, lanes] of PAGES) test(`${title} with months on record is as drawn`, async ({ page }, info) => {
  await page.goto(`/?demo#/track/${key}`); await frame(page, key === 'money' ? ['Spending', 'Put away', 'Car loan'] : [...lanes, 'Cycle']); await page.screenshot({ path: `pictures/${info.project.name}/${title}Months.png`, fullPage: true });
});
