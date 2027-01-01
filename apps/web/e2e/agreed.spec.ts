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
test('a payment: its page says how it is put right, Delete takes it out at once, and Undo brings it back in the same place', async ({ page, look }) => {
  await open(page, look, '/?demo#/track/money'); await main(page).getByRole('link', { name: 'Every entry' }).click(); await expect(main(page).locator('.entry').first()).toBeVisible(); const row = main(page).locator('.entry a').first(); await row.click(); const title = main(page).locator('h1'); await expect(button(page, 'Delete')).toBeVisible(); const called = await title.innerText();
  await good(page); await button(page, 'Delete').click(); await expect(title).toHaveText(new RegExp(`^Deleted: `)); await expect(title).toBeFocused(); await good(page); await button(page, 'Undo').click(); await expect(title).toHaveText(called);
});
test('“Find it a place”: a tap on one of its free times puts it there, and Undo takes it away again', async ({ page, look }) => {
  await open(page, look, '/?demo#/task/passport'); await button(page, 'Find it a place').click(); const box = main(page).getByRole('group', { name: 'When?' }); await expect(box).toBeVisible(); await good(page); const first = box.getByRole('button').first(), when = (await first.innerText()).trim(); await first.click();
  await expect(main(page).getByText(`Planned: ${when}.`)).toBeFocused(); await expect(main(page).getByText(when, { exact: true })).toBeVisible(); await good(page); await button(page, 'Undo').click(); await expect(button(page, 'Find it a place')).toBeVisible();
});
test('an empty page of tasks and of notes offers one sentence; a tap puts it into the field and sends nothing', async ({ page, look }) => {
  await open(page, look, '/?demo=new'); await button(page, 'Madam').click(); for (const [at, words] of [['#/tasks', 'Remind me to pay the electricity bill'], ['#/notes', 'Note: the blue tiles, not the green']] as const) {
    await to(page, at); const one = main(page).getByRole('list', { name: 'You could say' }).getByRole('button'); await expect(one).toHaveCount(1); await expect(one).toHaveText(words); expect((await one.boundingBox())!.height).toBeGreaterThanOrEqual(44); await good(page); await one.click(); const bar = page.locator('.say input:not([type="file"]), .say textarea').first(); await expect(bar).toHaveValue(words); await bar.fill(''); await expect(main(page).locator('.task-row')).toHaveCount(0);
  }
});
test('what leaves: what goes now stands before everything else, and each part begins with how it stands', async ({ page, look }) => {
  await open(page, look, '/?demo#/leaves'); await expect(main(page).locator('.leaves > *').first()).toHaveText(/^Right now /); const parts = main(page).locator('.leaves section'); await expect(parts.first().locator('h2 + p')).toHaveClass(/plan/); await expect(main(page).getByRole('link', { name: 'Privacy, in plain words' })).toHaveCount(1); await expect(main(page)).not.toContainText(/\bvault\b|\bmodel\b/i); await good(page);
});
test('what is for today stands on top, each with its goal, and a tick leaves it there', async ({ page, look }) => {
  await open(page, look, '/?demo#/tasks'); const today = main(page).locator('section').first(), rows = today.locator('.task-row'); await expect(today.getByRole('heading')).toHaveText('Today'); await expect(rows).toHaveCount(3); await expect(rows.filter({ hasText: 'Review: Q4 plan' }).locator('.row-tags')).toContainText('Q4 plan'); await expect(main(page).locator('.task-row').filter({ hasText: 'Review: Q4 plan' })).toHaveCount(1); await good(page);
  await rows.filter({ hasText: 'electricity bill' }).getByRole('checkbox').check({ force: true }); await expect(rows).toHaveCount(3); await expect(rows.first()).toContainText('electricity bill'); await expect(rows.first().getByRole('checkbox')).toBeChecked(); await good(page);
});
test('the offer of longer days is a button with a ring, and says when it is taken', async ({ page, look }) => {
  await open(page, look, '/?demo'); await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill('Take on the Meridian website, 40 hours, due the 24th'); await page.keyboard.press('Enter'); const offer = main(page).locator('button.look-longer'); await expect(offer.locator('.pick')).toBeVisible(); await expect(offer.locator('svg')).toHaveCount(0); expect(await offer.evaluate((x) => getComputedStyle(x).fontStyle)).toBe('normal'); await good(page);
  await offer.click(); await expect(main(page).locator('button.look-longer[aria-pressed="true"] svg')).toHaveCount(1); await good(page);
});
