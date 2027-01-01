// Snoozing a task (docs/decisions/254), from an empty app: where it stands on the lists and on its own page, with Undo, by finger, by mouse and by keyboard.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { grow } from './screens.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
const main = (page: Page) => page.locator('main'), button = (page: Page, name: string) => main(page).getByRole('button', { name, exact: true }), to = async (page: Page, hash: string) => { await page.evaluate((h) => { location.hash = h; }, hash); };
const picture = (page: Page, name: string) => page.screenshot({ path: `pictures/${test.info().project.name}/${name}.png` });
const good = async (page: Page) => { expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing beside the page').toBe(true); expect((await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]); };
const row = (page: Page) => main(page).locator('.task-row').filter({ hasText: /landlord/i });
/** An empty app in which one task was said, and given today, without an hour. */
const begun = async (page: Page, look: Look) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look); await page.goto('/?demo=new'); await button(page, 'Madam').click(); await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill('Someone should ask the landlord about the heating'); await page.keyboard.press('Enter'); await button(page, 'Yes, you may').click(); await expect(page.locator('ul.arriving > li').first()).toBeVisible();
  await to(page, '#/tasks'); await row(page).getByRole('link').click(); await button(page, 'Move').click(); await button(page, 'Move it').click(); await expect(button(page, 'Move')).toBeVisible();
};
test('on its own page: snoozed for an hour, undone, and snoozed until tomorrow', async ({ page, look }) => {
  await begun(page, look); await button(page, 'Snooze').click(); const ask = main(page).getByRole('group', { name: 'Until when?' }); await expect(ask).toBeFocused(); await good(page); await picture(page, 'TaskSnooze');
  await button(page, 'In 1 hour').click(); const line = main(page).locator('.moving .undone'); await expect(line).toHaveText(/landlord about the heating: snoozed until \d\d:\d\d\.$/i); await good(page); await picture(page, 'TaskSnoozed'); await button(page, 'Undo').click(); await expect(button(page, 'Snooze')).toBeVisible();
  await button(page, 'Snooze').click(); await button(page, 'Tomorrow').click(); await expect(line).toHaveText(/snoozed until tomorrow\.$/); await expect(main(page).locator('.facts')).toContainText('Tomorrow'); await expect(button(page, 'Snooze')).toHaveCount(0);
  await button(page, 'Move').click(); await expect(main(page).getByRole('form', { name: 'Move' })).toBeVisible();
});
test('on the list: the clock beside the bin, by keyboard too, with the line and Undo where it stood; "Another day" leads to its page', async ({ page, look }) => {
  await begun(page, look); await to(page, '#/tasks'); const clock = main(page).getByRole('button', { name: /^Snooze: .*landlord/i }); await expect(clock).toBeInViewport({ ratio: 1 }); const box = (await clock.boundingBox())!; expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44); await good(page); await picture(page, 'TaskRowSnooze');
  await clock.focus(); await page.keyboard.press('Enter'); await expect(main(page).getByRole('group', { name: 'Until when?' })).toBeFocused(); await good(page); await picture(page, 'TaskRowSnoozeAsks'); await button(page, 'Leave it').click(); await expect(clock).toBeFocused();
  await clock.click(); await button(page, 'Tomorrow').click(); const line = main(page).locator('.gone .undone'); await expect(line).toHaveText(/snoozed until tomorrow\.$/); await expect(line).toBeFocused(); await good(page); await picture(page, 'TaskRowSnoozed'); await button(page, 'Undo').click(); await expect(row(page)).toHaveCount(1);
  await clock.click(); await button(page, 'Another day').click(); await expect(button(page, 'Move')).toBeVisible();
});
test('on the day: what is for today can be put off where it stands', async ({ page, look }) => {
  await begun(page, look); await to(page, '#/'); const side = page.locator('main, .day-side').getByRole('button', { name: /^Snooze: .*landlord/i }).first(); await expect(side).toBeVisible(); await picture(page, 'DaySnooze');
  await side.click(); await page.getByRole('group', { name: 'Until when?' }).getByRole('button', { name: 'Tomorrow' }).click(); await expect(page.locator('.gone .undone').first()).toHaveText(/snoozed until tomorrow\.$/);
});
