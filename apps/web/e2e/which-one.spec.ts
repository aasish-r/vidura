// The owner, 2 January 2027, on the open page of a task: "I said move this to work. It asked me which task. I pressed the right one but it still said storing your words type thing." From an empty app, in the browser, with somebody in the place of the AI who is not sure.
import { expect, test as base, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] }).extend(usualWindow);

test('"move this to work", which task, a tap on the right one: it is under Work, on its page and in the list, and Undo takes it off', async ({ page }, info) => {
  const shot = async (name: string) => { await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `pictures/${info.project.name}-which-${name}.png` }); }, bar = page.getByRole('textbox', { name: 'Tell Vidura, or ask' }), main = page.getByRole('main'), ONE = 'Ask about the allowance';
  for (const x of ['Order the blue lamp', ONE]) { await page.goto('/#/'); await bar.fill(x); await page.keyboard.press('Enter'); await expect(main).toContainText(x); }
  const open = async () => { await page.goto('/#/tasks'); await page.getByRole('link', { name: new RegExp(ONE) }).first().click(); await expect(page.getByRole('heading', { name: ONE })).toBeVisible(); };
  await open(); await bar.fill('Move this to work'); await shot('1-said'); await page.keyboard.press('Enter'); await expect(main).toContainText('Which task do you mean?', { timeout: 20_000 }); await shot('2-asks');
  await main.locator('button.plain').filter({ hasText: ONE }).click(); await expect(main).toContainText(`${ONE} is under Work now.`, { timeout: 20_000 }); await expect(main).not.toContainText(/words are kept|could not/i); await shot('3-done');
  const at = page.url(); await page.goto('/#/tasks/tag:work'); await expect(main.getByRole('link', { name: new RegExp(ONE) }).first()).toBeVisible(); await expect(main).not.toContainText('Order the blue lamp'); await open(); await expect(main).toContainText('Work'); await shot('4-task');
  await page.goto(at); await main.getByRole('button', { name: 'Undo' }).first().click(); await page.goto('/#/tasks/tag:work'); await expect(main.getByRole('link', { name: new RegExp(ONE) })).toHaveCount(0);
  await open(); await bar.fill('Put this under Garden'); await page.keyboard.press('Enter'); await expect(main).toContainText(`Garden is a new tag, and ${ONE} is under it now.`, { timeout: 20_000 }); await shot('5-new');
});
