// "If we show the mail also as a link or some thing it will give better context" (the owner, 2 January 2027): the sentence of the mail under the payment, and a link to that mail in Gmail. From an empty app, in the browser, with invented mails.
import { mail, ME } from '@vidura/money/fixtures';
import { expect, test as base, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { google } from './played-mail.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] }).extend(usualWindow);
const day = (back: number) => new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit', timeZone: 'Asia/Kolkata' }).format(Date.now() - back * 86_400_000).replaceAll('/', '-');
let n = 0; const id = () => `19a0c0de0000a${String(++n).padStart(3, '0')}`;
const as = (m: ReturnType<typeof mail>, at = id()) => ({ ...m, id: `mail:${at}`, headers: m.headers.map(([k, v]) => [k, k === 'To' ? `Meera <${ME}>` : v] as [string, string]) });
const came = (sum: string, back: number, at?: string) => as(mail('hdfc', `Rs. ${sum} has been credited to your account **1234 on ${day(back)}.\n\nSender: MEERA RAO (VPA: meera@oksample)\n\nUPI Reference No.: 70000000${String(back).padStart(4, '0')}`), at);
const pays = (sum: string, who: string, back: number) => as(mail('hdfc', `Rs.${sum} is debited from your account ending 1234 towards VPA lamp@oksample (${who}) on ${day(back)}. UPI transaction reference no.: 71000000${String(back).padStart(4, '0')}.`));

test('under the payment stands what the mail says, and its link opens that mail in Gmail, in a tab of its own', async ({ page, context }, info) => {
  const shot = async (name: string) => { await page.screenshot({ path: `pictures/${info.project.name}-beside-${name}.png`, fullPage: true }); }, first = '19a0c0de00001234', wide = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const { went } = await google(context, [came('80000.00', 1, first), came('1200.00', 4), came('700.00', 9), pays('900.00', 'LAMP SAMPLE', 2), pays('640.00', 'LAMP SAMPLE', 6)]);
  await page.goto('/#/track/money'); await page.locator('.mail-card').getByRole('button', { name: 'Read my bank’s mail' }).click({ timeout: 20_000 }); await page.getByRole('button', { name: 'Go on to Google' }).click(); const asks = page.locator('.mail-card .mail-asks');
  await expect(asks).toContainText('Is Meera Rao you?', { timeout: 40_000 }); await expect(asks).toContainText('The mail says: “Rs. 80000.00 has been credited to your account **1234'); await expect(asks.getByRole('link', { name: 'Open the mail' }).filter({ visible: true })).toHaveCount(1); expect(await wide()).toBeLessThanOrEqual(0); await shot('1-money');
  await page.goto('/#/bell'); const q = page.locator('.card.question'); await expect(q.getByRole('heading', { name: 'Is Meera Rao you?' })).toBeVisible(); await expect(q.getByText(/The mail says/).filter({ visible: true })).toHaveCount(1); await shot('2-bell');
  await q.getByText('What the mail says').first().click(); await expect(q.getByText(/The mail says: “Rs\. 1200\.00/)).toBeVisible(); await expect(q.getByRole('button')).toHaveText(['Yes, from another account of mine', 'Yes, from an investment of mine', 'No, somebody else', 'Dismiss']); expect(await wide()).toBeLessThanOrEqual(0);
  const link = q.getByRole('link', { name: 'Open the mail' }).first(); await expect(link).toHaveAttribute('href', `https://mail.google.com/mail/?authuser=${encodeURIComponent(ME)}#all/${first}`); await expect(link).toHaveAttribute('rel', /noreferrer/);
  const tab = context.waitForEvent('page'); await link.click(); await tab; await expect.poll(() => went.else.some((u) => u.startsWith(`https://mail.google.com/mail/?authuser=${encodeURIComponent(ME)}`))).toBe(true); await expect(page).toHaveURL(/#\/bell$/);
  await page.bringToFront(); await page.goto('/#/track/money'); await page.locator('.entry').filter({ hasText: '₹80,000' }).getByRole('link').click(); await expect(page.getByRole('heading', { name: 'Meera Rao', exact: true })).toBeVisible(); await expect(page.getByText(/The mail says: “Rs\. 80000\.00/)).toBeVisible(); await expect(page.getByRole('link', { name: 'Open the mail' })).toHaveCount(1); await shot('3-payment');
  // The next question comes when this one is answered.
  await page.goto('/#/bell'); await q.getByRole('button', { name: 'No, somebody else' }).click(); await page.goto('/#/track/money');
  const ask = page.locator('.name-ask'); await expect(ask).toContainText('The mail says: “Rs.900.00'); await ask.getByText('Show the other one').click(); await ask.getByText('What the mail says').click(); await expect(ask).toContainText('The mail says: “Rs.640.00'); await shot('4-name');
});
