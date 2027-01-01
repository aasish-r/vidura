// The past year from a bank's mail, for Money (#186), with Google and Gmail played as in mail.spec.ts: what the page offers, one more trip to Google, the line that says from when to when, and the way out.
import type { BrowserContext, Page } from '@playwright/test';
import { mail, ME, playGmail } from '@vidura/money/fixtures';
import { AT_MAIL, HEADERS } from '../../front/policy.ts';
import { expect, test as base, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { SITE } from './port.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] }).extend(usualWindow);
test.beforeEach(({ look }) => test.skip(look === 'laptop' || look === 'zoomed', 'behaviour does not change with the rest'));
const CLIENT = '1234-abc.apps.googleusercontent.com', TOKEN = 'a-leave-that-only-the-test-knows';

/** Google that says yes, and a mailbox that knows what day it is. */
async function google(context: BrowserContext, mails: Parameters<typeof playGmail>[0]['mails']) {
  const g = playGmail({ me: ME, mails }, { now: Date.now() }), went = { asked: [] as URLSearchParams[] };
  await context.route((u) => u.origin !== SITE, (r) => r.abort());
  for (const [path, policy] of [['/', HEADERS['Content-Security-Policy']], ['/m', AT_MAIL]] as const) await context.route((u) => u.origin === SITE && u.pathname === path, async (r) => {
    const got = await r.fetch({ url: `${SITE}/` }), html = (await got.text()).replace('name="google-mail" content=""', `name="google-mail" content="${CLIENT}" data-at="${SITE}"`); await r.fulfill({ status: 200, headers: { ...HEADERS, 'Content-Security-Policy': policy, 'content-type': 'text/html; charset=utf-8' }, body: html });
  });
  await context.route('https://accounts.google.com/**', async (r) => {
    const q = new URL(r.request().url()).searchParams; went.asked.push(q); const back = new URLSearchParams({ access_token: TOKEN, token_type: 'Bearer', expires_in: '3599', scope: q.get('scope')!, state: q.get('state')! });
    await r.fulfill({ status: 200, contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(`${q.get('redirect_uri')}#${back}`)})</script>` });
  });
  await context.route('https://gmail.googleapis.com/**', async (r) => {
    const cors = { 'access-control-allow-origin': SITE, 'access-control-allow-headers': 'authorization' }; if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (r.request().headers().authorization !== `Bearer ${TOKEN}`) return r.fulfill({ status: 401, headers: cors }); const a = await g.ask(r.request().url().split('/users/me/')[1]); return r.fulfill({ status: a.status, headers: cors, contentType: 'application/json', body: JSON.stringify(a.body ?? {}) });
  });
  return { went };
}
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'nothing is cut off at the side').toBeLessThanOrEqual(0);
const held = (page: Page) => page.evaluate(async () => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href, history.state]));

test('Money brings in the past year from the bank\'s mail when it is asked for, and only What Vidura reads takes it out again', async ({ page, context }, info) => {
  const ago = (n: string, shop: string, days: number) => { const at = Date.now() - days * 86_400_000; return { ...mail('hdfc', `Rs.${n} is debited from your HDFC Bank Credit Card ending 4321 towards ${shop} on ${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(at).replace(/ (?=\d{4}$)/, ', ')} at 00:10:00.`), at }; };
  const { went } = await google(context, [ago('50.00', 'A SAMPLE', 1), ago('60.00', 'B SAMPLE', 150), ago('70.00', 'C SAMPLE', 300), ago('80.00', 'TOO OLD SAMPLE', 390)]), card = page.locator('.mail-card'), mine = page.getByRole('listitem').filter({ hasText: 'From your bank’s mail,' }), TAKE = 'Take out what my bank’s mail brought';
  await page.goto('/#/track/money'); await expect(card.getByRole('button', { name: 'Read my bank’s mail' })).toBeVisible({ timeout: 15_000 }); await card.getByRole('button', { name: 'Read my bank’s mail' }).click(); await page.getByRole('button', { name: 'Go on to Google' }).click();
  await expect(card.getByRole('button', { name: 'Read new mail' })).toBeVisible({ timeout: 20_000 }); await expect(card).toContainText('One account'); await expect(page).toHaveURL(/#\/track\/money$/); await card.getByRole('link', { name: 'Open the bell' }).click(); await page.getByRole('button', { name: 'Yes, mine' }).click(); await expect(page.getByText('1 entry from your mail.').first()).toBeVisible();
  await page.goto('/#/track/money'); await fits(page); const n = went.asked.length; await card.getByRole('button', { name: 'Go back a year' }).click();
  await expect(card).toContainText('2 entries from your mail.', { timeout: 30_000 }); await expect(page).toHaveURL(/#\/track\/money$/); expect(went.asked).toHaveLength(n + 1); await expect(card.getByRole('button', { name: 'Go back a year' }), 'it is all read').toHaveCount(0);
  await expect(page.getByRole('button', { name: /take .*out/i }), 'the page of money offers no way out').toHaveCount(0); await expect(page.getByText('From your bank’s mail,')).toHaveCount(0); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}-mail-money-came.png`, fullPage: true });
  await page.goto('/#/reads'); await expect(mine).toHaveCount(1); await expect(mine).toContainText('Mail'); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}-mail-reads-came.png`, fullPage: true }); await mine.getByRole('button', { name: TAKE }).click();
  const out = page.getByRole('listitem').filter({ hasText: '3 entries are out.' }); await expect(out).toBeVisible(); await expect(page.getByRole('button', { name: TAKE })).toHaveCount(0); await out.getByRole('button', { name: 'Undo' }).click(); await expect(mine.getByRole('button', { name: TAKE })).toBeVisible(); await expect(out).toHaveCount(0); expect(await held(page)).not.toContain(TOKEN);
});
