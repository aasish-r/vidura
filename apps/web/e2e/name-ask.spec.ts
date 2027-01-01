// "Yes, ask about one name at a time" (the owner, 2 January 2027): one question about a shop or a person that nobody sorted, one answer for all payments to it, with Undo and Skip (docs/decisions/278). From an empty app, in the browser, with invented mails.
import { mail } from '@vidura/money/fixtures';
import { expect, test as base, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { google } from './played-mail.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] }).extend(usualWindow);
const day = (back: number) => new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit', timeZone: 'Asia/Kolkata' }).format(Date.now() - back * 86_400_000).replaceAll('/', '-');
let ref = 900_000_000_000; const pays = (n: string, to: string, who: string, back: number) => mail('hdfc', `Rs.${n} is debited from your account ending 1234 towards VPA ${to} (${who}) on ${day(back)}. UPI transaction reference no.: ${++ref}.`);
const box = () => [pays('1840.00', 'sharma@okbank', 'SHARMA STORES', 2), pays('1210.00', 'sharma@okbank', 'SHARMA STORES', 6), pays('860.00', 'sharma@okbank', 'SHARMA STORES', 11), pays('450.00', 'sharma@okbank', 'SHARMA STORES', 15), pays('2500.00', 'asha.s@oksample', 'Asha Sample', 4), pays('640.00', 'swiggy@okbank', 'SWIGGY SAMPLE', 3), pays('90.00', 'nuts@okbank', 'Nut Sample', 1)];

test('one name at a time: an answer sorts all payments to it, Undo brings them back, a skipped one waits at its entry, and nothing else asks', async ({ page, context }, info) => {
  const shot = async (n: string) => { await page.screenshot({ path: `pictures/${info.project.name}-name-${n}.png`, fullPage: true }); }, ask = page.locator('.name-ask'), bar = (name: string) => page.locator('.entries .bar, .entries li, .entries div').filter({ hasText: name }).first();
  await google(context, box()); await page.goto('/#/track/money'); await page.locator('.mail-card').getByRole('button', { name: 'Read my bank’s mail' }).click({ timeout: 20_000 }); await page.getByRole('button', { name: 'Go on to Google' }).click();
  await expect(ask.getByRole('heading', { name: 'What is Sharma Stores?' })).toBeVisible({ timeout: 40_000 }); await expect(ask).toContainText('4 payments, ₹4,360 together'); await expect(page.locator('.name-ask h2')).toHaveCount(1); await shot('1-asked'); expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await ask.getByRole('button', { name: 'Food' }).click(); await expect(ask).toContainText('4 payments to Sharma Stores, ₹4,360, are now under “Food”. Later ones go there too.'); await expect(ask.getByRole('heading', { name: 'What did you pay Asha Sample for?' })).toBeVisible(); await expect(bar('₹5,000')).toBeVisible(); await shot('2-answered');
  await ask.getByRole('button', { name: 'Undo this sorting' }).click(); await expect(ask.getByRole('heading', { name: 'What is Sharma Stores?' })).toBeVisible(); await ask.getByRole('button', { name: 'Food' }).click();
  await ask.getByRole('button', { name: 'Skip' }).click(); await expect(ask).toContainText('Then Asha Sample stays under “Not sorted yet”.'); await expect(ask.getByRole('heading')).toHaveCount(0); await shot('3-skipped');
  await page.reload(); await expect(page.locator('.entry').filter({ hasText: 'Asha Sample' })).toBeVisible({ timeout: 20_000 }); await expect(ask).toHaveCount(0); await page.goto('/#/bell'); await expect(page.getByText('Sharma Stores')).toHaveCount(0); await page.goto('/#/track/money');
  await page.locator('.entry').filter({ hasText: 'Asha Sample' }).getByRole('link').click(); await expect(ask.getByRole('heading', { name: 'What did you pay Asha Sample for?' })).toBeVisible(); await shot('4-entry'); await ask.getByRole('button', { name: 'Rent' }).click(); await expect(ask).toContainText('1 payment to Asha Sample');
  await page.reload(); await expect(ask).toContainText('You sorted all payments to Asha Sample under “Rent”.', { timeout: 20_000 }); await shot('5-stands'); await ask.getByRole('button', { name: 'Change that' }).click(); await ask.getByRole('button', { name: 'Gift' }).click(); await expect(ask).toContainText('under “Gift”');
});
