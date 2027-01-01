// From Connect to a filled page of money, with three months of one person's bank mail (the real layouts, everything in them invented), on the phone: what the owner could not see on 1 January 2027.
import { mailbox } from '@vidura/money/fixtures';
import { expect, test as base, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { playLeave } from './played-mail.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] }).extend(usualWindow);
test('hundreds of bank mails are read on the phone: the page of money shows this month, the last entries and where the money went, and a likely one is settled with one tap', async ({ page, context, look }, info) => {
  test.skip(look === 'laptop' || look === 'zoomed', 'it is the app on a phone'); test.setTimeout(120_000);
  const { mails, payments } = mailbox(Date.now()), shot = (name: string) => page.screenshot({ path: `pictures/${info.project.name}-filled-${name}.png`, fullPage: true }), fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await playLeave(page, context, { leave: 'ask', outcome: 'yes' }, mails); await page.goto('/#/track/money'); const card = page.locator('.mail-card'); await card.getByRole('button', { name: /Read my bank’s mail|Connect/ }).click({ timeout: 20_000 }); await shot('1-asks'); await page.getByRole('button', { name: 'Go on to Google' }).click();
  const sure = payments.filter((p) => p.sure).length; 
  // Every account is known by its number, and nobody is asked whose it is.
  await expect(card).toContainText(`${payments.length} entries, last read today`, { timeout: 60_000 }); await expect(card).toContainText('HDFC account ending 1234'); await expect(card.locator('.mail-asks')).toHaveCount(0); await expect(page.locator('.lane').filter({ hasText: 'Spending' })).toContainText(/₹[\d,]+ in /); await expect(page.getByRole('heading', { name: /^Where .* went$/ })).toBeVisible(); await expect(page.getByRole('heading', { name: 'Last entries' })).toBeVisible(); await expect(page.locator('.entry')).toHaveCount(5); await fits(); await shot('3-money');
  // The likely one asks for a look, here in the list of its month.
  const likely = payments.find((p) => !p.sure)!; expect(sure).toBeGreaterThan(150); await page.goto(`/#/entries`); const back = page.locator('.entry').filter({ hasText: 'Please check' }); for (let i = 0; i < 4 && !await back.count(); i++) { await page.locator('.quiet-links a').first().click(); await page.waitForTimeout(300); }
  await expect(back.first()).toContainText('1,180'); expect(likely.n).toBe(-118_000); await fits(); await shot('4-check'); const n = await back.count(); await back.first().getByRole('button', { name: /No, take it out/ }).click(); await expect(back).toHaveCount(n - 1); await page.goto('/#/bell'); await expect(page.getByText('I am not sure that I understood it. Did this payment happen as it stands here?')).toBeVisible(); await shot('5-bell');
});
