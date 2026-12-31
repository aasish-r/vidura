// The phone app (decision 239): one quiet line for whoever holds an Android phone, once there is an app; and in the app itself, once, that there is a newer one. The site's own half is in apps/front/test/front.test.ts, the installing in apps/android/way.sh.
import type { BrowserContext, Page } from '@playwright/test';
import { expect, test as base, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { SITE } from './port.ts';
import { playShell, wire } from './wire.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] }).extend(usualWindow);
test.beforeEach(({ look }) => test.skip(look !== 'light', 'behaviour does not change with the look'));
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Mobile Safari/537.36', IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1', COMPUTER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36';
/** The site as apps/front/build.ts leaves it: with an app or without, and with Google as the way in or the ways from before. */
const site = (to: BrowserContext, { app = '512', way = false }: { app?: string; way?: boolean }) => to.route((u) => u.origin === SITE && u.pathname === '/', async (r) => {
  const got = await r.fetch(); let body = (await got.text()).replace('name="phone-app" content=""', `name="phone-app" content="${app}"`); if (way) body = body.replace('name="google-way" content=""', `name="google-way" content="1234-abc.apps.googleusercontent.com" data-at="${SITE}"`); await r.fulfill({ response: got, body });
});
const line = (page: Page) => page.getByText('There is an app for this phone'), beside = (page: Page) => page.getByText('How to get the phone app');

test.describe('on an Android phone', () => {
  test.use({ userAgent: ANDROID, viewport: { width: 390, height: 844 } });
  test('the first page has one quiet line under the button, and behind it what Android will ask', async ({ page, context }, info) => {
    const asked: string[] = []; page.on('request', (r) => asked.push(new URL(r.url()).pathname));
    await site(context, { way: true }); await page.goto('/'); await expect(line(page)).toBeVisible(); const go = (await page.getByRole('button', { name: 'Continue with Google' }).boundingBox())!, at = (await line(page).boundingBox())!;
    expect(at.y).toBeGreaterThan(go.y + go.height); expect(at.height).toBeGreaterThanOrEqual(44); await expect(page.getByRole('link', { name: 'Get the app' })).toBeHidden(); await page.screenshot({ path: info.outputPath('first.png') });
    await line(page).click(); for (const words of ['Android 12 and later', 'not from the Play Store', 'may not install apps', 'take the leave back']) await expect(page.locator('.the-app')).toContainText(words);
    const get = page.getByRole('link', { name: 'Get the app' }); await expect(get).toHaveAttribute('href', './vidura.apk'); expect(await get.evaluate((a: HTMLAnchorElement) => a.href)).toBe(`${SITE}/vidura.apk`); expect((await get.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0); await page.screenshot({ path: info.outputPath('open.png'), fullPage: true });
    expect(asked.filter((x) => /apk|phone-app\.json|\/v1\/count/.test(x)), 'nothing is asked or told before the tap').toEqual([]);
  });
  test('and so does a row under You', async ({ page, context }, info) => {
    await site(context, {}); await page.goto('/?demo#/you'); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); await expect(line(page), 'an example life offers nothing').toHaveCount(0);
    await page.goto('/'); await page.getByRole('button', { name: 'Just my name' }).or(page.getByRole('button', { name: 'Madam' })).first().waitFor(); await page.getByRole('button', { name: 'Madam' }).click(); await page.goto('/#/you'); await expect(line(page)).toBeVisible(); await line(page).click(); await expect(page.getByRole('link', { name: 'Get the app' })).toBeVisible(); await page.screenshot({ path: info.outputPath('you.png'), fullPage: true });
  });
  test('without an app that is signed with the final key nothing is offered', async ({ page, context }) => {
    const files: string[] = []; page.on('request', (r) => files.push(r.url())); await site(context, { app: '', way: true }); await page.goto('/'); await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible(); await page.waitForLoadState('networkidle');
    await expect(line(page)).toHaveCount(0); await expect(page.locator('.the-app')).toHaveCount(0); expect(files.filter((f) => /the-app|vidura\.apk/.test(f))).toEqual([]);
  });
});
test.describe('on an iPhone', () => {
  test.use({ userAgent: IPHONE, viewport: { width: 390, height: 844 } });
  test('nothing is offered on the first page', async ({ page, context }) => {
    await site(context, { way: true }); await page.goto('/'); await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible(); await page.waitForLoadState('networkidle'); await expect(page.locator('.the-app')).toHaveCount(0);
  });
  test('nothing is offered under You and where the phone app is spoken of', async ({ page, context }) => {
    await site(context, {}); await page.goto('/'); await page.getByRole('button', { name: 'Madam' }).click(); for (const at of ['/#/reads', '/#/you']) { await page.goto(at); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); await page.waitForLoadState('networkidle'); await expect(page.locator('.the-app'), at).toHaveCount(0); }
  });
});
test.describe('at a computer', () => {
  test.use({ userAgent: COMPUTER, viewport: { width: 1280, height: 900 } });
  test('it is said where the phone app is spoken of already, and the file is not offered there', async ({ page, context }, info) => {
    await site(context, {}); await page.goto('/'); await page.getByRole('button', { name: 'Madam' }).click(); await page.goto('/#/reads'); await expect(page.locator('main')).toContainText('Only the phone app can read'); await beside(page).click();
    await expect(page.locator('.the-app')).toContainText(`Open ${new URL(SITE).host} on your Android phone`); await expect(page.getByRole('link', { name: 'Get the app' })).toHaveCount(0); await page.screenshot({ path: info.outputPath('computer.png') });
  });
});

test.describe('in the app', () => {
  // The rules of the app's own page name Vidura's address (apps/android/build.ts), and those of this trial's site do not.
  test.use({ viewport: { width: 390, height: 844 }, bypassCSP: true });
  /** The app with this number, and the site with that one as its newest. */
  async function app(page: Page, mine: number, answer: () => { status?: number; body?: string } | undefined) {
    const asked: Record<string, string>[] = []; await wire(page); await playShell(page);
    await page.addInitScript((n) => { const c = (globalThis as unknown as { Capacitor: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }).Capacitor, was = c.nativePromise; c.nativePromise = async (p, m, o) => (p === 'Shell' && m === 'number' ? { number: n } : was(p, m, o)); }, mine);
    await page.route((u) => u.pathname === '/phone-app.json', async (r) => { asked.push({ ...r.request().headers(), url: r.request().url(), method: r.request().method() }); const a = answer(); if (!a) { await r.abort(); return; } await r.fulfill({ status: a.status ?? 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: a.body }); });
    return asked;
  }
  const says = (page: Page) => page.locator('.newer-app'), day = async (page: Page) => { await page.goto('/'); const madam = page.getByRole('button', { name: 'Madam' }); await madam.or(page.locator('.say textarea')).first().waitFor(); };
  const begin = async (page: Page) => { await day(page); await page.getByRole('button', { name: 'Madam' }).click(); const bar = page.locator('.say textarea'); await bar.fill('Good film. Tired, but glad I went.'); await bar.press('Enter'); const back = page.getByRole('button', { name: 'Day', exact: true }).first(); await expect(page.locator('main')).toContainText('Good film'); await back.click(); };
  test('a newer one is said once on the day, stands under You after that, and is asked for once a day with nothing about this app', async ({ page }, info) => {
    const asked = await app(page, 511, () => ({ body: '{"number":512}' })); await begin(page); await expect(says(page)).toContainText('There is a newer version of this app.'); await page.screenshot({ path: info.outputPath('newer.png') });
    const get = says(page).getByRole('link', { name: 'Get the newer version' }); await expect(get).toHaveAttribute('href', /^https:\/\/[^/]+\/vidura\.apk$/);
    expect(asked.length).toBe(1); expect(asked[0].method).toBe('GET'); expect(new URL(asked[0].url).search).toBe(''); for (const k of ['cookie', 'authorization', 'referer', 'x-proof']) expect(asked[0][k], k).toBeUndefined(); expect(JSON.stringify(asked[0])).not.toContain('511');
    await page.reload(); await page.locator('.say textarea').waitFor(); await page.goto('/#/you'); await expect(page.getByText('There is a newer version of this app.')).toBeVisible(); await page.goto('/#/today'); await page.locator('.say textarea').waitFor(); await expect(says(page)).toHaveCount(0); expect(asked.length, 'once a day').toBe(1);
  });
  for (const [what, mine, answer] of [['this one is the newest', 512, { body: '{"number":512}' }], ['there is no app for people yet', 512, { body: '{"number":0}' }], ['the site answers something else', 511, { body: '{"number":"9999"}' }], ['the site has a fault', 511, { status: 500, body: '{"number":512}' }], ['there is no connection', 511, undefined]] as const)
    test(`nothing is said when ${what}`, async ({ page }) => { const asked = await app(page, mine, () => answer); await begin(page); await expect.poll(() => asked.length).toBeGreaterThan(0); await page.waitForTimeout(500); await expect(says(page)).toHaveCount(0); await page.goto('/#/you'); await expect(page.locator('.the-app')).toHaveCount(0); });
});
