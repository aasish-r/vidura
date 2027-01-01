// Google as the one way in (issue 171), as far as a page shows it before anybody has gone there: one button, no bar, and an address of a way from before leads to what is said about it. The road to Google and back is tested beside this.
import type { BrowserContext, Page } from '@playwright/test';
import { expect, test as base, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { SITE } from './port.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] }).extend(usualWindow);
const CLIENT = '1234-abc.apps.googleusercontent.com', OLD = /fingerprint|on paper|used Vidura before|another device|recovery/i;
/** The site says that Google is the way in. */
const oneWay = (context: BrowserContext) => context.route((u) => u.origin === SITE && ['/', '/i', '/link'].includes(u.pathname), async (r) => { const got = await r.fetch({ url: `${SITE}/` }); await r.fulfill({ response: got, body: (await got.text()).replace('name="google-way" content=""', `name="google-way" content="${CLIENT}" data-at="${SITE}"`) }); });
const google = (page: Page) => page.getByRole('button', { name: 'Continue with Google' });
/** All there is to press or to follow. */
const ways = (page: Page) => page.locator('button:visible, a:visible, input:visible, textarea:visible').allInnerTexts();

test('the first page: who this is, one button, a word on privacy, two small links, and nothing else to press', async ({ page, context }) => {
  // And, since anybody may come by the link (decision 244): what Vidura is. Since 1 January 2027 without the warnings: they stand in the terms.
  await oneWay(context); await page.goto('/'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('You rule your day. Vidura counsels.'); await expect(page.locator('main')).toContainText('I am Vidura.'); await expect(google(page)).toBeVisible();
  expect((await ways(page)).map((x) => x.trim())).toEqual(['Continue with Google', 'Privacy', 'Terms']); await expect(page.locator('main')).toContainText('It knows what else is on your plate, and shows how your plan changes.'); await expect(page.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', './privacy'); await expect(page.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', './early#terms'); await expect(page.locator('main')).not.toContainText(/invite/i); await expect(page.locator('main')).not.toContainText(OLD);
  for (const words of ['“Dentist on Tuesday at four”', '“Paid 600 for dinner”', '“Slept 7 hours”', 'Your life stays yours. Your records and files are locked on your device before they are copied, and we don’t have the key.', 'No ads, and nothing is sold.']) await expect(page.locator('main')).toContainText(words);
  await expect(page.locator('main')).not.toContainText(/early version|18 and over|for adults|rely on|software that uses AI/i);
  const box = (await google(page).boundingBox())!; expect(box.height).toBeGreaterThanOrEqual(44); expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  // By keyboard the button is the first thing.
  await page.keyboard.press('Tab'); if (test.info().project.name.startsWith('chromium')) await expect(google(page)).toBeFocused();
});
for (const [width, height] of [[320, 568], [360, 640]] as const) test(`the button is in sight without scrolling at ${width} by ${height}`, async ({ page, context }, info) => {
  test.skip(!/-(?:light|dark|narrow)$/.test(info.project.name), 'The size is the one of a small phone, with the text as it comes');
  await page.setViewportSize({ width, height }); await oneWay(context); await page.goto('/'); await expect(google(page)).toBeVisible(); await page.evaluate(() => document.fonts.ready); const b = (await google(page).boundingBox())!; expect(b.y + b.height).toBeLessThanOrEqual(height);
});
test('an invite is only a link: the same page, its code is out of the address, and nothing is used up before Google', async ({ page, context }) => {
  const sent: string[] = []; page.on('request', (r) => { if (r.method() !== 'GET') sent.push(r.url()); });
  await oneWay(context); await page.goto('/i#ABCDEFGHJK'); await expect(google(page)).toBeVisible(); expect(page.url()).not.toContain('ABCDEFGHJK'); expect((await ways(page)).length).toBe(3); expect(sent).toEqual([]);
});
test('whoever comes by a way in from before Google reads what has become of it and what to do, beside the one button, and the code of another device is nowhere', async ({ page, context }, info) => {
  await oneWay(context);
  for (const at of ['/#/enter', '/#/link', '/#/recovery', `/link#${'a'.repeat(43)}`]) {
    await page.goto('/privacy'); await page.goto(at); await expect(google(page), at).toBeVisible(); expect((await ways(page)).length, at).toBe(3); expect(page.url(), at).not.toContain('aaaa');
    for (const words of ['Nothing of yours was deleted.', 'Does a device of yours still open your records?', 'Does no device open them any more?']) await expect(page.locator('main'), at).toContainText(words);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0); await page.screenshot({ path: `pictures/${info.project.name}-older.png`, fullPage: true });
});
test('somebody new meets the same page at every address, and not the app without its records', async ({ page, context }) => {
  await oneWay(context); for (const at of ['/#/you', '/#/notes', '/#/tasks', '/#/bell']) { await page.goto('/privacy'); await page.goto(at); await expect(google(page), at).toBeVisible(); expect((await ways(page)).length, at).toBe(3); }
});
test('no address opens an example life where Google is the way in: it looks like the app, and nothing written there stays; a trial of ours says so on the device itself', async ({ page, context }) => {
  await oneWay(context); for (const at of ['/?demo', '/?demo=new', '/?demo=2026-12-18T07:10#/tasks', '/?demo&demo=yes']) { await page.goto('/privacy'); await page.goto(at); await expect(google(page), at).toBeVisible(); expect((await ways(page)).length, at).toBe(3); }
  await page.evaluate(() => { localStorage.setItem('demo', 'yes'); }); await page.goto('/privacy'); await page.goto('/?demo'); await expect(page.locator('.day .row').first()).toBeVisible();
});
test('without a client id nothing of it is shown, and no older way in either', async ({ page }) => {
  await page.goto('/'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('You rule your day. Vidura counsels.'); await expect(page.getByText(OLD)).toHaveCount(0); await expect(google(page)).toHaveCount(0);
});
test('at another address of ours nobody new begins: one line leads to the one where Vidura is, and there is nothing to write in', async ({ page, context }) => {
  await context.route((u) => u.origin === SITE && u.pathname === '/', async (r) => { const got = await r.fetch(); await r.fulfill({ response: got, body: (await got.text()).replace('name="google-way" content=""', `name="google-way" content="${CLIENT}" data-at="https://vidura.day"`) }); });
  for (const at of ['/', '/#/tasks', '/#/enter']) { await page.goto('/privacy'); await page.goto(at); await expect(page.getByRole('link', { name: 'vidura.day' }), at).toHaveAttribute('href', 'https://vidura.day'); expect((await ways(page)).map((x) => x.trim()), at).toEqual(['vidura.day']); await expect(page.locator('main'), at).toContainText('Nothing of yours was deleted.'); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0); await page.screenshot({ path: `pictures/${test.info().project.name}-lives-at.png` });
});
