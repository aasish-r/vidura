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
  const sure = payments.filter((p) => p.sure).length; await expect(card).toContainText(/\d+ payments found/, { timeout: 60_000 }); await expect(card).toContainText('payments wait for it'); await shot('2-found');
  // Each account is asked about once, where its payments are missed, and then all of them count.
  for (const ends of ['1234', '5678', '4321']) { await expect(card).toContainText(new RegExp(`(?:account|card) ending ${ends} yours\\?|${payments.length} entries`)); if (await card.getByRole('button', { name: 'Yes, mine' }).isVisible()) await card.getByRole('button', { name: 'Yes, mine' }).click(); }
  await expect(card).toContainText(`${payments.length} entries, last read today`); await expect(page.locator('.lane').filter({ hasText: 'Spending' })).toContainText(/₹[\d,]+ in /); await expect(page.getByRole('heading', { name: /^Where .* went$/ })).toBeVisible(); await expect(page.getByRole('heading', { name: 'Last entries' })).toBeVisible(); await expect(page.locator('.entry')).toHaveCount(5); await fits(); await shot('3-money');
  // The likely one asks for a look, here in the list of its month.
  const likely = payments.find((p) => !p.sure)!; expect(sure).toBeGreaterThan(150); await page.goto(`/#/entries`); const back = page.locator('.entry').filter({ hasText: 'Please check' }); for (let i = 0; i < 4 && !await back.count(); i++) { await page.locator('.quiet-links a').first().click(); await page.waitForTimeout(300); }
  await expect(back.first()).toContainText('1,180'); expect(likely.n).toBe(-118_000); await fits(); await shot('4-check'); const n = await back.count(); await back.first().getByRole('button', { name: /No, take it out/ }).click(); await expect(back).toHaveCount(n - 1); await page.goto('/#/bell'); await expect(page.getByText('am not certain. Is it right?')).toBeVisible(); await shot('5-bell');
});
