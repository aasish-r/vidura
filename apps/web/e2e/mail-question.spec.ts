// "The question is not making sense" (the owner, 1 January 2027): which account a payment was on is asked only where that is open, with the payments, and the answer can be changed. From an empty app, in the browser, with invented mails.
import { mail } from '@vidura/money/fixtures';
import { expect, test as base, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { google } from './played-mail.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] }).extend(usualWindow);
const day = (back: number) => new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit', timeZone: 'Asia/Kolkata' }).format(Date.now() - back * 86_400_000).replaceAll('/', '-');
/** An account at ICICI and, in `two`, a second one at HDFC. Five mails of HDFC name none. */
const box = (two: boolean) => [
  mail('hdfc', `Rs.640.00 has been debited from account **1234 to VPA a@okbank KIRANA SAMPLE on ${day(5)}.`), ...(two ? [mail('hdfc', `Rs.95.00 has been debited from account **7788 to VPA a@okbank CHAI SAMPLE on ${day(4)}.`)] : []), mail('icici', `Your ICICI Bank Account XX123 has been credited with INR 40 on ${day(3)}. Info: XX123:Int.Pd:interest.`),
  ...([['450.00', 'ZOMATO SAMPLE', 1], ['1200.00', 'KIRAN SAMPLE', 2], ['80.00', 'TEA SAMPLE', 2], ['310.00', 'BOOK SAMPLE', 6], ['220.00', 'PHARMACY SAMPLE', 7]] as const).map(([n, who, back]) => mail('hdfc', `Rs.${n} has been debited from your account to VPA a@okbank ${who} on ${day(back)}.`)),
];
test('with one account at the bank nothing is asked: every payment is there, and its page says which account it left and whether that is theirs', async ({ page, context }, info) => {
  await google(context, box(false)); await page.goto('/#/track/money'); const card = page.locator('.mail-card'); await card.getByRole('button', { name: 'Read my bank’s mail' }).click({ timeout: 20_000 }); await page.getByRole('button', { name: 'Go on to Google' }).click();
  await expect(card).toContainText('7 entries, last read today', { timeout: 40_000 }); await expect(card).toContainText(/I added these accounts, because your bank writes to you about them\. .*HDFC account ending 1234ICICI account ending 123/); await expect(card.locator('.mail-asks')).toHaveCount(0); await expect(page.locator('.lane').filter({ hasText: 'Spending' })).toContainText('₹'); await page.screenshot({ path: `pictures/${info.project.name}-question-1-one.png`, fullPage: true });
  await page.locator('.entry').filter({ hasText: 'Zomato Sample' }).getByRole('link').click(); await page.getByRole('link', { name: /Left HDFC account ending 1234/ }).click(); await expect(page.getByText('Some mails of HDFC do not say which account they mean. I count them here: 5 payments so far.')).toBeVisible(); await page.screenshot({ path: `pictures/${info.project.name}-question-2-account.png`, fullPage: true });
  await page.getByRole('button', { name: 'Not mine' }).click(); await expect(page.getByText(/^HDFC account ending 1234 is out, with 6 payments\./).filter({ visible: true }).first()).toBeVisible(); await page.getByRole('button', { name: 'Undo' }).click(); await page.goto('/#/track/money'); await expect(page.locator('.entry').filter({ hasText: 'Zomato Sample' })).toBeVisible();
});
test('with two accounts at the bank the question shows the payments and only accounts of that bank, and the answer can be changed on the page of the account', async ({ page, context }, info) => {
  await google(context, box(true)); await page.goto('/#/track/money'); const card = page.locator('.mail-card'), asks = card.locator('.mail-asks'); await card.getByRole('button', { name: 'Read my bank’s mail' }).click({ timeout: 20_000 }); await page.getByRole('button', { name: 'Go on to Google' }).click();
  await expect(asks).toContainText('Which of your accounts do these 5 payments belong to?', { timeout: 40_000 }); await expect(asks).toContainText('₹450 to Zomato Sample, yesterday'); await expect(asks).not.toContainText('ICICI'); await expect(asks.getByText('₹310 to Book Sample')).toBeHidden(); await page.screenshot({ path: `pictures/${info.project.name}-question-3-two.png`, fullPage: true });
  await asks.getByText('Show 2 more').click(); await expect(asks.getByText(/₹310 to Book Sample/)).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.goto('/#/bell'); await expect(page.getByRole('heading', { name: 'Which of your accounts do these 5 payments belong to?' })).toBeVisible(); await page.screenshot({ path: `pictures/${info.project.name}-question-4-bell.png`, fullPage: true });
  await page.getByRole('button', { name: 'HDFC account ending 7788' }).click(); await page.goto('/#/track/money'); await expect(card).toContainText('8 entries'); await expect(asks).toHaveCount(0);
  await page.locator('.entry').filter({ hasText: 'Zomato Sample' }).getByRole('link').click(); await page.getByRole('link', { name: /Left HDFC account ending 7788/ }).click(); await page.getByRole('button', { name: 'Ask me again' }).click(); await page.getByRole('button', { name: 'HDFC account ending 1234' }).click(); await page.goto('/#/track/money');
  await page.locator('.entry').filter({ hasText: 'Zomato Sample' }).getByRole('link').click(); await expect(page.getByRole('link', { name: /Left HDFC account ending 1234/ })).toBeVisible();
});
