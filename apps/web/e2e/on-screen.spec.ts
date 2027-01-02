// A question stands on the page, and the answer is typed in one's own words (the owner, 2 January 2027). From an empty app, in the browser, with invented mails and somebody in the place of the AI.
import { mail, ME } from '@vidura/money/fixtures';
import { expect, test as base, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { google } from './played-mail.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] }).extend(usualWindow);
const day = (back: number) => new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit', timeZone: 'Asia/Kolkata' }).format(Date.now() - back * 86_400_000).replaceAll('/', '-');
const came = () => { const m = mail('hdfc', `Rs. 80000.00 has been credited to your account **1234 on ${day(2)}.\n\nSender: MEERA RAO (VPA: meera@oksample)\n\nUPI Reference No.: 700000001234`); return { ...m, id: 'mail:19a0c0de00001234', headers: m.headers.map(([k, v]) => [k, k === 'To' ? `Meera <${ME}>` : v] as [string, string]) }; };

test('"I think this is a loan I took", typed under the question: it is owed, the question is over, and Undo asks it again. A button in other words does what the button does', async ({ page, context }, info) => {
  const shot = async (name: string) => { await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `pictures/${info.project.name}-screen-${name}.png`, fullPage: true }); }, bar = page.getByRole('textbox', { name: 'Tell Vidura, or ask' }), q = page.locator('.card.question').filter({ hasText: 'Is Meera Rao you?' });
  await google(context, [came()]); await page.goto('/#/track/money'); await page.locator('.mail-card').getByRole('button', { name: 'Read my bank’s mail' }).click({ timeout: 20_000 }); await page.getByRole('button', { name: 'Go on to Google' }).click(); await expect(page.locator('.mail-card .mail-asks')).toContainText('Is Meera Rao you?', { timeout: 40_000 });
  await page.goto('/#/bell'); await expect(q).toBeVisible(); await bar.fill('I think this is a loan I took from Sample Finance'); await shot('1-asked'); await page.keyboard.press('Enter');
  const turn = page.getByRole('main'); await expect(turn).toContainText('You owe Sample Finance ₹80,000.', { timeout: 20_000 }); await expect(turn).toContainText('is that loan, and no income.'); await shot('2-answered');
  await page.goto('/#/haveOwe'); await expect(page.getByRole('heading', { name: 'Owe', exact: true })).toBeVisible(); await expect(page.getByRole('link', { name: /You owe Sample Finance.*₹80,000/ })).toBeVisible(); await shot('3-owe'); await page.goto('/#/bell'); await expect(page.getByText('Nothing needs you', { exact: false }).or(page.getByRole('heading', { name: 'Waiting on you' })).first()).toBeVisible(); await expect(q).toHaveCount(0);
  await page.goBack(); await page.goBack(); await turn.getByRole('button', { name: 'Undo' }).first().click(); await page.goto('/#/bell'); await expect(q).toBeVisible();
  await bar.fill('That came from my other account'); await page.keyboard.press('Enter'); await expect(turn).toContainText('your own money that moved', { timeout: 20_000 }); await page.goto('/#/bell'); await expect(q).toHaveCount(0);
});
test('"move this to Friday" on the page of a task moves that one', async ({ page }, info) => {
  const bar = page.getByRole('textbox', { name: 'Tell Vidura, or ask' }); await page.goto('/#/'); await bar.fill('Order the blue lamp'); await page.keyboard.press('Enter'); await expect(page.getByRole('main')).toContainText('Order the blue lamp'); await page.goto('/#/tasks'); await page.getByRole('link', { name: /Order the blue lamp/ }).first().click(); await expect(page.getByRole('heading', { name: 'Order the blue lamp' })).toBeVisible();
  await bar.fill('Move this to Friday'); await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `pictures/${info.project.name}-screen-4-task.png`, fullPage: true }); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice').first()).toContainText(/Order the blue lamp.*(Fri|tomorrow)/, { timeout: 20_000 }); await page.screenshot({ path: `pictures/${info.project.name}-screen-5-moved.png`, fullPage: true });
});
