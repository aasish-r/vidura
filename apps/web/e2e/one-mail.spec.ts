// "I want it to open the specific email which is being asked about" (the owner, 2 January 2027). The mail opens under the question, on the phone and in the browser. All of it invented: the mailbox, Google and the phone.
import { mail, ME, playGmail } from '@vidura/money/fixtures';
import type { Page } from '@playwright/test';
import { expect, test as base, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { google, playApp, TOKEN } from './played-mail.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] }).extend(usualWindow);
const on = (back: number, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', ...o }).format(Date.now() - back * 86_400_000), day = (back: number) => on(back, { day: '2-digit', month: '2-digit', year: '2-digit' }).replaceAll('/', '-');
const ID = '19a0c0de00001234';
/** As banks write them: a page with a picture, a link, small print, and here also what must never work. */
const came = (sum: string, back: number, id: string) => {
  const m = mail('hdfc', `<html><head><style>p{color:red}</style><script>globalThis.ran=1</script></head><body><img src="https://pictures.example/seen.gif" onerror="globalThis.ran=2"><table><tr><td><p>Dear Customer,</p><p>Rs. ${sum} has been credited to your account **1234 on ${day(back)}.</p><p>Sender: MEERA RAO (VPA: meera@oksample)</p><p>UPI Reference No.: 70000000${String(back).padStart(4, '0')}</p><p>Thank you for banking with us.</p><form action="https://forms.example/"><input name="pin"></form><p>For more details on this transaction, please visit <a href="https://bank.example/">our website</a>.</p><p>Warm regards,</p><p>HDFC Bank</p></td></tr></table></body></html>`, true);
  return { ...m, id: `mail:${id}`, headers: [...m.headers.map(([k, v]) => [k, k === 'To' ? `Meera <${ME}>` : k === 'Subject' ? 'View: Account update for your HDFC Bank A/c' : k === 'From' ? `HDFC Bank InstaAlerts <${v}>` : v] as [string, string]), ['Date', `${on(back, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} 18:42:10 +0530`] as [string, string]] };
};
const box = () => [came('80000.00', 1, ID), came('1200.00', 4, '19a0c0de00000902'), came('700.00', 9, '19a0c0de00000903')];
/** Once the bank's signature was believed: in a picture stands no real bank and no real address. */
const invent = (mails: ReturnType<typeof box>) => { for (const m of mails) { m.headers = m.headers.map(([k, v]) => [k, k === 'From' ? 'Sample Bank <alerts@bank.example>' : k === 'Subject' ? 'Account update' : v]); m.html = m.html!.replace('HDFC Bank', 'Sample Bank'); } return mails; };
const asks = (page: Page) => page.locator('.mail-card .mail-asks'), open = (page: Page) => asks(page).getByRole('button', { name: 'Open the mail' }).filter({ visible: true }).first();
/** As the phone's screen shows it, with the question at its top. */
const shot = async (page: Page, name: string) => { await page.evaluate(() => { const a = document.querySelector('.mail-card .mail-asks')!; window.scrollTo(0, a.getBoundingClientRect().top + window.scrollY - 76); }); await page.screenshot({ path: `pictures/one-mail-${test.info().project.name}-${name}.png` }); };
test.use({ deviceScaleFactor: 2 });
async function stays(page: Page) {
  const m = asks(page).locator('.one-mail'); await expect(m).toContainText('Rs. 80000.00 has been credited to your account **1234', { timeout: 20_000 }); await expect(m).toContainText('Sample Bank <alerts@bank.example>'); await expect(m.locator('img, a, form, input, script, iframe')).toHaveCount(0);
  expect(await page.evaluate(() => (globalThis as { ran?: number }).ran)).toBeUndefined(); await expect(asks(page).getByRole('button', { name: 'No, somebody else' })).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href, history.state])), 'kept nowhere on the page').not.toMatch(/bank\.example|a-leave-that/); return m;
}
/** What `Mail.one` in Kotlin would answer. */
async function phoneHas(page: Page, mails: ReturnType<typeof box>) {
  const g = playGmail({ me: ME, mails }); await page.exposeFunction('inventedOne', async (id: string) => { const a = await g.ask(`messages/${id}?format=full&fields=id,payload`); return { status: a.status, ...(a.body ? { body: JSON.stringify(a.body) } : {}) }; });
  await page.addInitScript(() => { const c = (globalThis as unknown as { Capacitor: { nativePromise(p: string, m: string, o?: { id?: string; names?: string[] }): Promise<unknown> } }).Capacitor, before = c.nativePromise, k = { one: 'yes' }; Object.assign(globalThis, { one: k });
    c.nativePromise = async (p, m, o) => { if (p !== 'Sources') return before(p, m, o); if (m === 'ask' && k.one === 'ask') { k.one = 'yes'; return { mail: 'yes', mailAsked: 'yes' }; } if (m !== 'look') return before(p, m, o); return k.one === 'ask' ? { leave: 'ask' } : k.one === 'offline' ? { status: 0 } : (globalThis as unknown as { inventedOne(id: string): Promise<unknown> }).inventedOne(o!.id!); }; });
  return g;
}
const set = (page: Page, one: string) => page.evaluate((one) => { (globalThis as unknown as { one: { one: string } }).one.one = one; }, one);
async function inApp(page: Page, context: Parameters<typeof playApp>[1], has = invent(box())) {
  await playApp(page, context, 'yes', box()); await phoneHas(page, has); await page.goto('/#/track/money'); const b = page.locator('.mail-card').getByRole('button', { name: 'Read my bank’s mail' }); await b.click({ timeout: 20_000 }); const yes = page.getByRole('button', { name: 'Go on to Google' }); await yes.click();
  await expect(asks(page)).toContainText('Is Meera Rao you?', { timeout: 40_000 }); await expect(open(page)).toBeVisible();
}
test('on the phone the mail opens under the question, and the answer stands under it', async ({ page, context }) => {
  const else_: string[] = []; page.on('request', (r) => { if (/example/.test(r.url())) else_.push(r.url()); });
  await inApp(page, context); await shot(page, 'phone-1-question'); await open(page).click(); const m = await stays(page); await shot(page, 'phone-2-open'); await m.getByText('Show the rest of the mail').click(); await expect(m).toContainText(/please visit our website/); await shot(page, 'phone-3-rest'); expect(else_).toEqual([]);
  await m.getByRole('button', { name: 'Close the mail' }).click(); await expect(m).toHaveCount(0); await open(page).click(); await stays(page); await asks(page).getByRole('button', { name: 'No, somebody else' }).click(); await expect(page.locator('.one-mail')).toHaveCount(0);
});
test('on the phone a leave that ran out is one tap, and then the mail opens by itself', async ({ page, context }) => {
  await inApp(page, context); await set(page, 'ask'); await open(page).click(); await expect(asks(page)).toContainText('Google wants your yes again'); await shot(page, 'phone-4-leave'); await asks(page).getByRole('button', { name: 'Ask Google' }).click(); await stays(page);
  await asks(page).getByRole('button', { name: 'Close the mail' }).click(); await set(page, 'offline'); await open(page).click(); await expect(asks(page)).toContainText('I could not reach Google just now.'); await set(page, 'yes'); await asks(page).getByRole('button', { name: 'Try again' }).click(); await stays(page);
});
test('on the phone a mail that is gone is said', async ({ page, context }) => { await inApp(page, context, []); await open(page).click(); await expect(asks(page)).toContainText('This mail is no longer in your mailbox.'); await shot(page, 'phone-5-gone'); });
for (const needs of [false, true]) test(`in a browser the page goes to Google and comes back to the same question with the mail open${needs ? ', also when Google needs a page of its own' : ''}`, async ({ page, context }) => {
  const mails = box(), { went } = await google(context, mails); if (needs) await context.route(/accounts\.google\.com.*prompt=none/, (r) => { const q = new URL(r.request().url()).searchParams; went.asked.push(q); return r.fulfill({ status: 200, contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(`${q.get('redirect_uri')}#error=interaction_required&state=${encodeURIComponent(q.get('state')!)}`)})</script>` }); });
  await page.goto('/#/track/money'); await page.locator('.mail-card').getByRole('button', { name: 'Read my bank’s mail' }).click({ timeout: 20_000 }); await page.getByRole('button', { name: 'Go on to Google' }).click(); await expect(asks(page)).toContainText('Is Meera Rao you?', { timeout: 40_000 }); const before = went.asked.length; invent(mails);
  await open(page).click(); await stays(page); expect(went.asked.length - before).toBe(needs ? 2 : 1); expect(went.asked[before].get('prompt')).toBe('none'); expect(went.asked[before].get('login_hint')).toBe(ME); expect(new URL(page.url()).hash).toBe('#/track/money'); expect(JSON.stringify(went.else)).not.toContain(TOKEN); expect(went.else.filter((u) => /example/.test(u))).toEqual([]);
  await shot(page, `browser${needs ? '-needs' : ''}`);
  await asks(page).getByRole('button', { name: 'Close the mail' }).click(); await expect(open(page)).toBeVisible({ timeout: 20_000 }); await expect(page.locator('.one-mail')).toHaveCount(0);
  await expect.poll(() => page.evaluate((u) => fetch(u).then(() => 'spoke', () => 'refused'), 'https://gmail.googleapis.com/gmail/v1/users/me/profile').catch(() => '')).toBe('refused');
});
test('in a browser the right to speak to Gmail goes after an answer, and a mail that is gone or a no from Google is said by a page without it', async ({ page, context }) => {
  const mails = box(), { went } = await google(context, mails), spoke = () => page.evaluate((u) => fetch(u).then(() => 'spoke', () => 'refused'), 'https://gmail.googleapis.com/gmail/v1/users/me/profile').catch(() => ''); await page.goto('/#/track/money'); await page.locator('.mail-card').getByRole('button', { name: 'Read my bank’s mail' }).click({ timeout: 20_000 }); await page.getByRole('button', { name: 'Go on to Google' }).click(); await expect(asks(page)).toContainText('Is Meera Rao you?', { timeout: 40_000 }); invent(mails);
  went.says = 'no'; await open(page).click(); await expect(asks(page)).toContainText('Google gave no yes, so the mail stays closed.', { timeout: 20_000 }); await expect.poll(spoke).toBe('refused');
  went.says = 'yes'; const all = mails.splice(0); await asks(page).getByRole('button', { name: 'Ask Google' }).click(); await expect(asks(page)).toContainText('This mail is no longer in your mailbox.', { timeout: 20_000 }); await expect.poll(spoke).toBe('refused');
  mails.push(...all); await page.reload(); await asks(page).getByText('What the mail says').first().click(); await asks(page).getByRole('button', { name: 'Open the mail' }).filter({ visible: true }).nth(1).click(); await expect(asks(page).locator('.one-mail')).toContainText('Rs. 1200.00', { timeout: 20_000 }); await expect(asks(page).locator('.one-mail')).toBeVisible(); await asks(page).getByRole('button', { name: 'Close the mail' }).click(); await expect(page.locator('.one-mail')).toHaveCount(0); await open(page).click(); await stays(page); await asks(page).getByRole('button', { name: 'No, somebody else' }).click(); await expect(page.locator('.one-mail')).toHaveCount(0);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true }); }); await expect.poll(spoke, { timeout: 15_000 }).toBe('refused');
});
