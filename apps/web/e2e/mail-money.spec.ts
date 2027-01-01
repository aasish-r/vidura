// Where bank mail stands, on the page of money (the owner, 1 January 2027): not connected, reading, stopped early, done, and an app that cannot read it. In every look, with Google and Gmail played.
import type { Page } from '@playwright/test';
import { gmailReader, readBox } from '@vidura/money';
import { mail, ME, playGmail } from '@vidura/money/fixtures';
import { atEleven } from './clock.ts';
import { expect, test as base, usualWindow } from './errors.ts';
import { google, playApp, playLeave, spent, TOKEN } from './played-mail.ts';
import type { Look } from './playwright.config.ts';
import { grow } from './screens.ts';
import { SITE } from './port.ts';
import type { Shell } from './wire.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] }).extend(usualWindow);
test.beforeEach(async ({ page, look }) => { if (look === 'large' || look === 'zoomed') await grow(page, look); });
const card = (page: Page) => page.locator('.mail-card'), button = (page: Page, name: string) => card(page).getByRole('button', { name, exact: true });
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'nothing is cut off at the side').toBeLessThanOrEqual(0);
const shot = async (page: Page, name: string, state: string) => { await fits(page); await page.screenshot({ path: `pictures/${name}-money-mail-${state}.png` }); };
const money = async (page: Page) => { await page.goto('/#/track/money'); await expect(card(page)).toBeVisible({ timeout: 15_000 }); };
const toGoogle = async (page: Page) => { await button(page, 'Read my bank’s mail').click(); await button(page, 'Go on to Google').click(); };
const lot = (n: number) => Array.from({ length: n }, (_, i) => spent(`${i + 1}.00`, `SHOP SAMPLE ${String.fromCharCode(65 + (i % 26))}`));
/** Moves the page's clock on, some seconds at a time, until this stands on the card. */
const until = (page: Page, what: RegExp, by = 4000) => expect.poll(async () => { await page.clock.fastForward(by).catch(() => { /* it is being loaded afresh */ }); return card(page).innerText({ timeout: 2000 }).catch(() => ''); }, { timeout: 60_000, intervals: [120] }).toMatch(what);
const row = (page: Page) => page.locator('li.list-row').filter({ hasText: /^Mail/ });

test('from an empty page of money to the first payment: what it brings, what Google will show, back to this page, the account, and the payment stands here', async ({ page, context, look }, info) => {
  await atEleven(page); const { went } = await google(context, [spent('612.40', 'SAMPLE BISTRO')]); await money(page);
  await expect(card(page)).toContainText('Bring in your payments from bank mail?'); await expect(page.getByRole('button', { name: 'Choose a statement' }), 'a statement is offered once').toHaveCount(1); if (look !== 'large' && look !== 'zoomed') await expect(button(page, 'Read my bank’s mail')).toBeInViewport({ ratio: 1 }); await shot(page, info.project.name, '1-new');
  const window = page.waitForEvent('filechooser'); await button(page, 'Choose a statement').click(); await window;
  await button(page, 'Read my bank’s mail').click(); await expect(card(page)).toContainText('has not checked this app'); await expect(card(page)).toContainText('I may see all your mail'); expect(went.asked).toHaveLength(0); await shot(page, info.project.name, '1-asks');
  await button(page, 'Go on to Google').click(); await expect(button(page, 'Read new mail'), 'the reading is over, and the page was loaded afresh').toBeVisible({ timeout: 20_000 }); await expect(card(page)).toContainText('One account I do not know yet'); expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe('/#/track/money');
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href, history.state])), 'the leave is kept nowhere').not.toContain(TOKEN); expect(await page.evaluate((u) => fetch(u).then(() => 'spoke', () => 'refused'), 'https://gmail.googleapis.com/gmail/v1/users/me/profile')).toBe('refused');
  await card(page).getByRole('link', { name: 'Open the bell' }).click(); await page.getByRole('button', { name: 'Yes, mine' }).click(); await expect(page.getByText('1 entry from your mail.').first()).toBeVisible();
  await page.goto('/#/track/money'); await expect(card(page)).toContainText('1 entry, last read today'); await expect(card(page)).not.toContainText('One account I do not know yet'); await expect(page.locator('.lane').filter({ hasText: 'Spending' })).toContainText('612'); await expect(button(page, 'Read new mail')).toBeVisible(); await expect(button(page, 'Go back a year')).toBeVisible(); await shot(page, info.project.name, '4-done');
  await page.goto('/#/reads'); await expect(row(page), 'both say the same').toContainText('1 entry, last read today'); expect(went.else).toEqual([]);
});
test('while it reads the page says how far it is and that it has to stay open; loaded anew in the middle it says why it stopped, and one tap goes on', async ({ page, context }, info) => {
  const { g } = await google(context, lot(75)); await page.clock.install(); await money(page); await toGoogle(page);
  await expect(card(page)).toContainText(/Reading, \d+ of 75 read\. You can use the other pages meanwhile\. Keep this window open\./, { timeout: 20_000 }); await until(page, /(?:5\d|6\d) of 75 read/, 1500); await expect(card(page).getByRole('progressbar')).toHaveAttribute('max', '75'); await expect(card(page).getByRole('button')).toHaveCount(0); await shot(page, info.project.name, '2-reading');
  // What is kept already can be used while the rest is read.
  await page.evaluate(() => { location.hash = '#/bell'; }); await page.getByRole('button', { name: 'Yes, mine' }).click(); await page.evaluate(() => { location.hash = '#/track/money'; }); await expect(page.locator('.lane').filter({ hasText: 'Spending' })).toContainText('₹'); await expect(card(page)).toContainText('of 75 read');
  const asked = g.asked.length; await page.reload(); await money(page); await expect(card(page)).toContainText('I have not come to the end yet. What I read is kept, and the next reading goes on from there.', { timeout: 15_000 }); await expect(card(page)).toContainText('and not to the end yet'); await shot(page, info.project.name, '3-stopped');
  await button(page, 'Read on').click(); await until(page, /I have read to the end\./); expect(g.asked.slice(asked).filter((p) => p.includes('format=full')).length, 'what was kept is not opened again').toBeLessThanOrEqual(25); await expect(card(page)).toContainText('75 entries, last read today'); await expect(button(page, 'Read on')).toHaveCount(0);
});
for (const [what, trouble, says] of [
  ['Google’s limit', { status: 403, body: { error: { code: 403, errors: [{ reason: 'dailyLimitExceeded' }] } } }, 'Google’s limit stopped me before the end.'],
  ['the end of the leave', { status: 401 }, 'Google’s leave ran out before the end.'],
  ['a broken line', { status: 503 }, 'The line to Google broke before the end.'],
] as const) test(`stopped early by ${what}: the reason stands here, also later, with one tap to go on`, async ({ page, context, look }) => {
  test.skip(look !== 'light', 'the words do not change with the look');
  await google(context, lot(30), 'yes', SITE, (_, n) => (n > 30 ? trouble : undefined)); await page.clock.install(); await money(page); await toGoogle(page); await until(page, new RegExp(says)); await expect(card(page)).toContainText('What I read is kept');
  await page.reload(); await money(page); await expect(card(page)).toContainText(says, { timeout: 15_000 }); await expect(button(page, 'Read on')).toBeVisible();
});
test('a search that Google refuses: the rest is there, and the page says whose mail was not looked for, now and later', async ({ page, context }, info) => {
  const bad = (p: string) => (p.startsWith('messages?') && (new URLSearchParams(p.split('?')[1]).get('q') ?? '').includes('icicibank.com') ? { status: 400, body: { error: { code: 400, errors: [{ reason: 'badRequest' }] } } } : undefined);
  await google(context, [], 'yes', SITE, bad); await money(page); await toGoogle(page); await expect(card(page)).toContainText('Google refused my search for mail from ICICI, so I may not have all of it.', { timeout: 20_000 }); await expect(card(page)).not.toContainText('a few of the mails'); await expect(card(page)).not.toContainText('read to the end');
  await page.reload(); await money(page); await expect(card(page)).toContainText('Google refused my search for mail from ICICI'); await expect(button(page, 'Read on')).toBeVisible(); await shot(page, info.project.name, '3-refused');
});
test('mails were looked at and nothing was entered: the page says why, in one line', async ({ page, context }, info) => {
  await google(context, [mail('hdfc', 'Rs.420.00 and Rs.560.00 were debited from account 1234 on 17-12-26.')]); await money(page); await toGoogle(page); await expect(card(page)).toContainText('I looked at 1 mail and made no new entry. 1 was from a bank, a card or a payment app: 0 understood, 1 not.', { timeout: 20_000 }); await page.reload(); await money(page); await expect(card(page)).toContainText('made no new entry'); await shot(page, info.project.name, '4-why');
});
test('"Not now" is asked once: one small line stays, and mail can be connected from it', async ({ page, context }, info) => {
  const { went } = await google(context, []); await money(page); await button(page, 'Not now').click(); await expect(card(page)).toContainText('Bank mail is not connected.'); await expect(card(page)).not.toContainText('Bring in'); await expect(page.locator('.gap-card')).toHaveCount(0);
  await page.reload(); await money(page); await expect(card(page)).toContainText('Bank mail is not connected.'); await expect(card(page)).not.toContainText('Bring in'); await shot(page, info.project.name, '1-later');
  await button(page, 'Connect').click(); await expect(card(page)).toContainText('has not checked this app'); await button(page, 'Not now').click(); await expect(button(page, 'Connect')).toBeVisible(); expect(went.asked).toEqual([]);
});
test('a no at Google comes back to this page, says so and leaves the small line', async ({ page, context, look }) => {
  test.skip(look !== 'light', 'the words do not change with the look'); const { g } = await google(context, [spent('50.00', 'A SAMPLE')], 'no'); await money(page); await toGoogle(page); await expect(card(page)).toContainText('Then I read no mail.', { timeout: 20_000 }); await expect(page).toHaveURL(/\/#\/track\/money$/); await expect(button(page, 'Connect')).toBeVisible(); expect(g.asked).toEqual([]);
});
test('what a page kept leads back to one of two places and nowhere else', async ({ page, context, look }) => {
  test.skip(look !== 'light', 'nothing of it is seen'); const { went } = await google(context, []); await money(page); await button(page, 'Read my bank’s mail').click();
  await page.evaluate(() => { const set = sessionStorage.setItem.bind(sessionStorage); Storage.prototype.setItem = function (k: string, v: string) { set(k, k === 'mail-asked' ? JSON.stringify({ ...(JSON.parse(v) as object), from: '#/forget' }) : v); }; });
  await button(page, 'Go on to Google').click(); await expect(row(page)).toContainText('Last read today', { timeout: 20_000 }); await expect(page).toHaveURL(/\/#\/reads$/); expect(went.asked).toHaveLength(1);
});
test('nothing found is said as it is, with what helps, a statement among it', async ({ page, context }, info) => {
  await google(context, []); await money(page); await toGoogle(page); await expect(card(page)).toContainText('I found no mail from a bank, a card or a payment app in the last 90 days.', { timeout: 20_000 }); await expect(card(page)).toContainText('Give your bank your Gmail address');
  await page.reload(); await money(page); await expect(card(page).getByText('I found no mail from a bank'), 'said once, and later too').toHaveCount(1); await expect(page.getByRole('button', { name: 'Choose a statement' })).toHaveCount(1); await shot(page, info.project.name, '4-nothing');
});
test('an app that Google does not know for mail says so at the first tap, leads nobody to Google, and names what works', async ({ page, context, look }, info) => {
  test.skip(look === 'laptop', 'it is the app on a phone'); await playApp(page, context, 'cannot'); await money(page); await button(page, 'Read my bank’s mail').click(); const says = async () => { await expect(card(page)).toContainText('This app cannot read bank mail', { timeout: 15_000 }); await expect(card(page)).toContainText('In a browser I can read it'); await expect(card(page).getByRole('link', { name: 'Open vidura.day' })).toHaveAttribute('href', 'https://vidura.day/#/track/money'); await expect(button(page, 'Choose a statement')).toBeVisible(); await expect(card(page).getByRole('button', { name: /Connect|Read|Google/ })).toHaveCount(0); };
  await says(); await shot(page, info.project.name, '5-cannot'); expect(await page.evaluate(() => (globalThis as unknown as { mailWent: string[] }).mailWent), 'nothing was asked for').toEqual([]);
  await page.goto('/#/reads'); await expect(row(page).getByRole('button', { name: 'Connect' }), 'and nothing was switched on').toBeVisible(); await row(page).getByRole('button', { name: 'Connect' }).click(); await page.getByRole('button', { name: 'Go on to Google' }).click(); await expect(row(page)).toContainText('Google does not know this app for mail yet'); await page.goto('/#/track/money'); await says();
});
test('the phone reads by itself: the page says so, counts only what the phone has handed over, and shows it at once', async ({ page, context, look }, info) => {
  test.skip(look === 'laptop', 'it is the app on a phone'); const mails = lot(12), g = playGmail({ me: ME, mails }), all = (await readBox(gmailReader(), (p) => g.ask(p), async () => {}))!;
  await playApp(page, context, 'yes', mails); await page.addInitScript(() => { (globalThis as { mailHeld?: true }).mailHeld = true; }); await money(page); await toGoogle(page);
  await expect(card(page)).toContainText('Reading. You can close the app: your phone goes on by itself.', { timeout: 15_000 }); await expect(card(page), 'no number is made up').not.toContainText(/\d/); await expect(card(page).getByRole('progressbar')).toHaveCount(0);
  await page.evaluate((body) => { (globalThis as unknown as { shell: Shell }).shell.fact({ id: 'mail:a.0', at: Date.now(), source: 'mail', kind: 'read', body }); }, { ...all, facts: all.facts.slice(0, 5), seen: all.seen.slice(0, 5), end: 'later', more: true, read: 5, of: 12, from: Date.now() });
  await expect(card(page)).toContainText('Reading, 5 of 12 read. You can close the app'); await expect(card(page)).toContainText('One account I do not know yet'); await shot(page, info.project.name, '2-app');
  await page.evaluate(() => { delete (globalThis as { mailHeld?: true }).mailHeld; }); await expect(button(page, 'Read new mail')).toBeVisible({ timeout: 15_000 }); await expect(card(page)).not.toContainText('Reading');
});
test('at another address of ours one line leads to the one where mail can be read, and a statement is offered as before', async ({ page, context, look }) => {
  test.skip(look !== 'light', 'one line'); await google(context, [], 'yes', 'https://vidura.day'); await money(page); await expect(card(page)).toHaveText('Bank mail can be read at vidura.day.'); await expect(card(page).getByRole('link')).toHaveAttribute('href', 'https://vidura.day/#/track/money'); await expect(page.locator('.gap-card').getByRole('button', { name: 'Choose a statement' })).toBeVisible();
});

// ---- a phone without a leave (1 January 2027: a new phone said that Google no longer let it read mail, after a new password)
interface Played { leave: string; given: boolean; outcome: string; offline: boolean; went: string[] }
const played = (page: Page, set: Partial<Played> = {}) => page.evaluate((set) => { const g = Object.assign((globalThis as unknown as { google: Played }).google, set); return g.went; }, set);
const BLAME = /no longer|password|Stopped|stopped/;
/** Mail is on, as another device of theirs left it, and the app is opened. */
const wasOn = async (page: Page) => { await money(page); await button(page, 'Read my bank’s mail').click(); await button(page, 'Go on to Google').click(); await expect(card(page)).toContainText('closed without a yes', { timeout: 15_000 }); await page.reload(); await expect(card(page)).toBeVisible({ timeout: 15_000 }); };
test('mail is on and nobody has said yes on this phone: it says just that and offers Connect, asks nobody by itself, and after a yes it reads at once', async ({ page, context, look }, info) => {
  test.skip(look === 'laptop', 'it is the app on a phone'); await playLeave(page, context, { leave: 'ask' }, [spent('612.40', 'SAMPLE BISTRO')]); await wasOn(page);
  await expect(card(page)).toContainText('Not connected on this phone yet', { timeout: 15_000 }); await expect(card(page)).toContainText('I can read your bank’s mail on this phone. Google asks you once for that'); await expect(card(page)).not.toContainText(BLAME); await expect(card(page).getByRole('button', { name: /Read/ })).toHaveCount(0); expect(await played(page)).not.toContain('ask'); await shot(page, info.project.name, '6-not-here');
  await page.goto('/#/reads'); await expect(row(page)).toContainText('Google asks you once for that'); await expect(row(page).getByRole('button', { name: 'Connect' })).toBeVisible(); await expect(row(page)).not.toContainText(BLAME); await fits(page); await page.goto('/#/track/money');
  await played(page, { outcome: 'yes' }); await button(page, 'Connect').click(); await expect(card(page), 'what Google will show is said first').toContainText('has not checked this app'); expect(await played(page)).not.toContain('ask'); await page.evaluate(() => { (globalThis as { mailHeld?: true }).mailHeld = true; }); await button(page, 'Go on to Google').click();
  await expect(card(page)).toContainText('Reading. You can close the app', { timeout: 15_000 }); await page.evaluate(() => { delete (globalThis as { mailHeld?: true }).mailHeld; }); await expect(card(page)).toContainText('One account I do not know yet', { timeout: 15_000 }); await expect(button(page, 'Read new mail')).toBeVisible(); await expect(card(page)).not.toContainText('Google asks you once');
});
for (const [outcome, says, next] of [['closed', 'Google’s page was closed without a yes, so I read no mail on this phone.', 'Connect'], ['unticked', 'The box for reading mail was not ticked at Google', 'Connect'], ['failed', 'Look whether this phone is online, and connect it once more.', 'Connect'], ['cannot', 'This app cannot read bank mail', 'Choose a statement']] as const) test(`after Google’s page, ${outcome}: what it was and what comes next`, async ({ page, context, look }) => {
  test.skip(look !== 'light', 'the words do not change with the look'); await playLeave(page, context, { leave: 'ask', outcome }); await money(page); await toGoogle(page); await expect(card(page)).toContainText(says, { timeout: 15_000 }); await expect(card(page)).not.toContainText(BLAME); await expect(button(page, next)).toBeVisible(); expect((await played(page)).filter((x) => x === 'ask')).toHaveLength(1);
  await page.reload(); await expect(card(page)).toBeVisible({ timeout: 15_000 }); if (outcome !== 'cannot') await expect(button(page, 'Connect')).toBeVisible({ timeout: 15_000 }); await expect(card(page)).not.toContainText(BLAME);
});
test('a real end on the phone is said as one, Connect asks Google and not the mailbox, and a line that is gone ends nothing', async ({ page, context, look }) => {
  test.skip(look !== 'light', 'the words do not change with the look'); await playLeave(page, context, { leave: 'ask', outcome: 'yes' }, [spent('50.00', 'A SAMPLE')]); await money(page); await toGoogle(page); await expect(button(page, 'Read new mail')).toBeVisible({ timeout: 15_000 });
  await played(page, { offline: true }); await button(page, 'Read new mail').click(); await expect(card(page)).toContainText('Your phone could not read your mail just now. What was read before is kept.'); await expect(card(page)).not.toContainText(BLAME);
  await played(page, { offline: false, leave: 'ask' }); await button(page, 'Read new mail').click(); await expect(card(page)).toContainText('Google no longer lets me read it here. Google does not say why: a new password can be the reason, or a leave that was taken back there.'); const asked = (await played(page)).filter((x) => x === 'ask').length;
  await button(page, 'Connect').click(); await button(page, 'Go on to Google').click(); await expect(button(page, 'Read new mail')).toBeVisible({ timeout: 15_000 }); await expect(card(page)).not.toContainText(BLAME); expect((await played(page)).filter((x) => x === 'ask')).toHaveLength(asked + 1);
});
test('the phone hears whether the records know of any mail: at the first reading, not at the next ones, also in an app that was just opened, and again after a stop', async ({ page, context, look }) => {
  test.skip(look !== 'light', 'nothing of it is seen'); await playLeave(page, context, { leave: 'ask', outcome: 'yes' }, [spent('50.00', 'A SAMPLE')]);
  await page.addInitScript(() => { const c = (globalThis as unknown as { Capacitor: { nativePromise(p: string, m: string, o?: { names?: string[]; anew?: boolean }): Promise<unknown> } }).Capacitor, before = c.nativePromise, told: boolean[] = []; Object.assign(globalThis, { told }); c.nativePromise = (p, m, o) => { if (p === 'Sources' && m === 'read' && o?.names?.includes('mail')) told.push(!!o.anew); return before(p, m, o); }; });
  const told = () => page.evaluate(() => (globalThis as unknown as { told: boolean[] }).told), ready = () => expect(button(page, 'Read new mail')).toBeVisible({ timeout: 15_000 });
  await money(page); await toGoogle(page); await ready(); await expect.poll(async () => (await told()).at(-1)).toBe(true); const n = (await told()).length; await button(page, 'Read new mail').click(); await expect.poll(async () => (await told()).slice(n)).toEqual([false]);
  await page.evaluate(() => { location.hash = '#/reads'; }); await row(page).getByRole('button', { name: 'Stop reading mail' }).click(); await page.evaluate(() => { location.hash = '#/track/money'; }); await button(page, 'Connect').click(); const m = (await told()).length; await button(page, 'Go on to Google').click(); await expect.poll(async () => (await told()).slice(m)[0]).toBe(true);
});
test('stopped and connected again in the app: a new yes takes away what was said of the stop, and while it reads nothing else is said, on both pages', async ({ page, context, look }) => {
  test.skip(look !== 'light', 'the words do not change with the look'); await playLeave(page, context, { leave: 'ask', outcome: 'yes' }, [spent('50.00', 'A SAMPLE')]); await money(page); await toGoogle(page); await expect(button(page, 'Read new mail')).toBeVisible({ timeout: 15_000 });
  await page.evaluate(() => { const c = (globalThis as unknown as { Capacitor: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }).Capacitor, before = c.nativePromise; c.nativePromise = async (p, m, o) => { const got = await before(p, m, o); return p === 'Sources' && m === 'follow' && !(o as { names: string[] }).names.includes('mail') ? { mailGone: true } : got; }; location.hash = '#/reads'; });
  await row(page).getByRole('button', { name: 'Stop reading mail' }).click(); await expect(row(page)).toContainText('I no longer read your mail.'); await expect(row(page)).not.toContainText('taken the leave back'); await page.evaluate(() => { location.hash = '#/track/money'; }); await expect(card(page)).toContainText('I no longer read your mail.'); await expect(card(page), 'one thing and not two').not.toContainText('Bank mail is not connected.');
  await page.evaluate(() => { (globalThis as { mailHeld?: true }).mailHeld = true; }); await button(page, 'Connect').click(); await button(page, 'Go on to Google').click(); await expect(card(page)).toContainText('Reading. You can close the app', { timeout: 15_000 }); await expect(card(page)).not.toContainText('no longer');
  await page.evaluate(() => { location.hash = '#/reads'; }); await expect(row(page)).toContainText('Reading. You can close the app'); await expect(row(page)).not.toContainText('no longer'); await expect(row(page).locator('.mail-said')).toHaveCount(0);
  await page.evaluate(() => { delete (globalThis as { mailHeld?: true }).mailHeld; }); await expect(row(page).getByRole('button', { name: 'Read new mail' })).toBeVisible({ timeout: 15_000 }); await expect(row(page)).not.toContainText('no longer');
});
