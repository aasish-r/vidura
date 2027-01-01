// The newest version arrives by itself (docs/decisions/251): from the versions that were online before this, and from this one to the next. Nobody closes a window, nobody loses a word, and nothing is loaded again and again.
// `ONLINE=<folder>,<folder>` plays it from real builds of older versions instead of the one that is made like them here.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { BrowserContext } from '@playwright/test';
import { mail, ME, playGmail } from '@vidura/money/fixtures';
import { AT_MAIL, HEADERS } from '../../front/policy.ts';
import { expect, type Page, test as base, usualWindow } from './errors.ts';
import { assets, site } from './site.ts';

const test = base.extend(usualWindow);
test.use({ serviceWorkers: 'allow' });
test.beforeEach(({ browserName: _ }, info) => { test.skip(!info.project.name.endsWith('light'), 'behaviour does not change with the look'); test.setTimeout(120_000); });

const dist = path.resolve(import.meta.dirname, '../dist'), real = process.env.ONLINE?.split(',').map((f) => path.resolve(f));
/** A build of the version after this one that is there already saves the time of making it: NEXT=<folder>. */
const made: string[] = [], folder = () => { const to = mkdtempSync(path.join(tmpdir(), 'vidura-newest-')); made.push(to); return to; };
let next = '', online: string[] = real ?? [''];
test.beforeAll(({ browserName: _ }, info) => {
  if (!info.project.name.endsWith('light')) return; test.setTimeout(240_000);
  const build = (...what: string[]) => { const to = folder(); execFileSync('node', ['e2e/later.ts', to, ...what], { cwd: path.dirname(dist), stdio: 'inherit', timeout: 120_000 }); return to; };
  next = process.env.NEXT ?? build(); if (!real) online = [build('online')];
});
test.afterAll(() => { for (const x of made.splice(0)) rmSync(x, { recursive: true, force: true }); });

const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' });
const ladder = (page: Page) => page.getByText('Buy a ladder', { exact: true }).first();
const line = (page: Page) => page.getByText('A newer Vidura is here.');
/** Somebody's records with one thing in them, the files kept, and the page opened again, so that nobody has touched it. */
async function begun(page: Page, at: string) {
  await page.goto(`${at}/`); await page.getByRole('button', { name: 'Madam', exact: true }).click();
  await bar(page).fill('Buy a ladder by Friday'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready); await page.goto(`${at}/#/tasks`); await page.reload(); await expect(ladder(page)).toBeVisible();
}
const uses = (page: Page) => page.evaluate(() => [...new Set([...performance.getEntriesByType('resource').map((r) => new URL(r.name).pathname), ...[...document.scripts].map((s) => new URL(s.src).pathname)])].filter((p) => p.startsWith('/assets/')));
const only = (one: string, other: string) => { const has = new Set(assets(other)), kept = readFileSync(path.join(one, 'sw.js'), 'utf8'); return assets(one).filter((f) => !has.has(f) && kept.includes(f)); };
/** Which version a window is, by the files it was given. `mixed` is never right. */
const is = async (page: Page, old: string, now: string) => { const u = await uses(page), a = u.some((f) => only(old, now).includes(f)), b = u.some((f) => only(now, old).includes(f)); return a && b ? 'mixed' : a ? 'old' : b ? 'new' : 'none'; };
/** How often this window was loaded from now on. */
const loads = (page: Page) => { const n = { n: 0 }; page.on('domcontentloaded', () => { n.n++; }); return n; };
/** The version whose files are kept under this folder's name answers for the site. */
const inCharge = (page: Page, dir: string) => { const shelf = `files-${/["'`]([0-9a-f]{12})["'`]/.exec(readFileSync(path.join(dir, 'sw.js'), 'utf8'))![1]}`; return expect.poll(() => page.evaluate(async (s) => { const r = await navigator.serviceWorker.getRegistration(); return (await caches.has(s)) && !r?.installing && !r?.waiting && r?.active?.state === 'activated' && navigator.serviceWorker.controller === r.active; }, shelf).catch(() => false), { message: 'the new version is in charge', timeout: 40_000 }).toBe(true); };
const shelves = (page: Page) => page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('files-')).length);
/** The browser looks for a newer service worker when a page is loaded, and after a while by itself. */
const looks = (page: Page) => page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())!.update().catch(() => {}); });
/** Somebody goes to another app or tab, and comes back. A headless browser never hides a page, so it is told. */
async function away(page: Page) { await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); }); }
async function back(page: Page) { await page.bringToFront(); await page.evaluate(() => { Reflect.deleteProperty(document, 'hidden'); Reflect.deleteProperty(document, 'visibilityState'); document.dispatchEvent(new Event('visibilitychange')); dispatchEvent(new Event('focus')); }); }
/** All of a version's own files can still be had by this window. */
const hasItsFiles = async (page: Page, files: string[]) => expect(await page.evaluate(async (all) => { const gone: string[] = []; for (const f of all) if (!(await fetch(f, { cache: 'no-store' })).ok) gone.push(f); return gone; }, files), 'a window can still fetch what is its own').toEqual([]);

/** Google and Gmail as far as one reading goes, at this address, with pages of this folder. `go` lets the mailbox answer. */
async function google(context: BrowserContext, at: string, dir: () => string) {
  const spent = (n: string, shop: string) => mail('hdfc', `Rs.${n} is debited from your HDFC Bank Credit Card ending 4321 towards ${shop} on ${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(Date.now()).replace(/ (?=\d{4}$)/, ', ')} at 00:10:00.`);
  const g = playGmail({ me: ME, mails: [spent('612.40', 'SAMPLE BISTRO'), spent('90.00', 'TEA SAMPLE')] }); let go = () => {}; const held = new Promise<void>((yes) => { go = yes; });
  await context.route(`${at}/m`, (r) => r.fulfill({ status: 200, headers: { ...HEADERS, 'Content-Security-Policy': AT_MAIL, 'content-type': 'text/html; charset=utf-8' }, body: readFileSync(path.join(dir(), 'index.html'), 'utf8') }));
  await context.route('https://accounts.google.com/**', (r) => { const q = new URL(r.request().url()).searchParams, a = new URLSearchParams({ access_token: 'only-the-test', token_type: 'Bearer', expires_in: '3599', scope: q.get('scope')!, state: q.get('state')! }); return r.fulfill({ status: 200, contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(`${q.get('redirect_uri')}#${a}`)})</script>` }); });
  await context.route('https://gmail.googleapis.com/**', async (r) => {
    const cors = { 'access-control-allow-origin': at, 'access-control-allow-headers': 'authorization' }; if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    await held; const a = await g.ask(r.request().url().split('/users/me/')[1]); return r.fulfill({ status: a.status, headers: cors, contentType: 'application/json', body: JSON.stringify(a.body ?? {}) });
  });
  return { go };
}
/** The same build as a folder of its own, and the word that mail can be read at this address. */
const copy = (dir: string) => { const to = folder(); cpSync(dir, to, { recursive: true }); return to; };
const withMail = (dir: string, at: string) => { const f = path.join(dir, 'index.html'), was = readFileSync(f, 'utf8'), now = was.replace('name="google-mail" content=""', `name="google-mail" content="1234-abc.apps.googleusercontent.com" data-at="${at}"`); if (now === was) throw new Error('the page has no place for the mail'); writeFileSync(f, now); };
const mailRow = (page: Page) => page.locator('li.list-row').filter({ hasText: /^Mail/ });
async function reads(page: Page, at: string) {
  await page.goto(`${at}/#/reads`); await mailRow(page).getByRole('button', { name: 'Connect' }).click(); await page.getByRole('button', { name: 'Go on to Google' }).click(); await expect(mailRow(page)).toContainText('Reading', { timeout: 20_000 });
}

for (let i = 0; i < online.length; i++) test.describe(`a browser that stands on a version from before${real ? ` (${i + 1})` : ''}`, () => {
  test('one window: half a sentence stays, the next load is the new version, and then it stays still', async ({ page }) => {
    const old = online[i], s = await site(old); try {
      await begun(page, s.at); await bar(page).fill('Ask Amma about the'); s.put(dist);
      await page.reload(); await expect(ladder(page)).toBeVisible(); await expect(bar(page)).toHaveValue('Ask Amma about the'); const n = loads(page);
      await inCharge(page, dist); await page.waitForTimeout(1500); expect(n.n, 'nobody loads a page that cannot say what is open on it').toBe(0); expect(await is(page, old, dist)).toBe('old'); await hasItsFiles(page, only(old, dist));
      await page.reload(); await expect(ladder(page)).toBeVisible(); await expect(bar(page)).toHaveValue('Ask Amma about the'); expect(await is(page, old, dist)).toBe('new');
      await expect.poll(() => shelves(page), { message: 'what no window needs any more is cleared away', timeout: 20_000 }).toBe(1); await page.waitForTimeout(3000); expect(n.n, 'once').toBe(1); await expect(line(page)).toHaveCount(0);
    } finally { await s.close(); }
  });

  test('two windows: each goes on whole with its own files, and the records hold', async ({ page, context }) => {
    const old = online[i], s = await site(old); try {
      await begun(page, s.at); const beside = await context.newPage(); await beside.goto(`${s.at}/#/notes`); await expect(beside.locator('main')).toBeVisible();
      s.put(dist); await looks(beside); await inCharge(beside, dist); await page.bringToFront(); await page.reload(); await expect(ladder(page)).toBeVisible({ timeout: 20_000 });
      expect(await is(page, old, dist)).toBe('new'); expect(await is(beside, old, dist)).toBe('old'); await page.waitForTimeout(2000); await hasItsFiles(beside, only(old, dist)); expect(await shelves(page), 'the files of the other window stay').toBe(2);
      // Something is written by the new one, then something by the old one, and both are there. The version of 28 December does not list a task from a later one, because it knows no tags: it is on record all the same, as the end shows.
      await bar(page).fill('Buy a broom by Friday'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible(); await page.goto(`${s.at}/#/tasks`); await expect(page.getByText('Buy a broom', { exact: true }).first()).toBeVisible();
      await back(beside); await beside.goto(`${s.at}/#/tasks`); await expect(ladder(beside)).toBeVisible({ timeout: 20_000 }); await bar(beside).fill('Remind me to buy a rope'); await beside.keyboard.press('Enter'); await expect(beside.locator('.turn .voice')).toBeVisible();
      await beside.reload(); expect(await is(beside, old, dist)).toBe('new'); await beside.goto(`${s.at}/#/tasks`); for (const what of ['ladder', 'broom', 'rope']) await expect(beside.getByText(new RegExp(`^buy a ${what}$`, 'i')).first()).toBeVisible({ timeout: 20_000 });
    } finally { await s.close(); }
  });

  test('with no connection the old one opens as before, and the new one too once it is here', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'WebKit in Playwright cannot go offline with a service worker');
    const old = online[i], s = await site(old); try {
      await begun(page, s.at); s.put(dist); await context.setOffline(true); await page.reload(); await expect(ladder(page)).toBeVisible(); expect(await is(page, old, dist)).toBe('old');
      await context.setOffline(false); await looks(page); await inCharge(page, dist); await context.setOffline(true); await hasItsFiles(page, only(old, dist));
      await page.reload(); await expect(ladder(page)).toBeVisible(); expect(await is(page, old, dist)).toBe('new');
    } finally { await context.setOffline(false); await s.close(); }
  });

  test('a mail reading goes on to its end while the new one comes in', async ({ page, context }) => {
    const old = copy(online[i]), now = copy(dist), s = await site(old); let at = old; try {
      withMail(old, s.at); withMail(now, s.at);
      const g = await google(context, s.at, () => at); await begun(page, s.at); await reads(page, s.at); s.put(now); at = now; const n = loads(page);
      await looks(page); await inCharge(page, now); await page.waitForTimeout(1500); expect(n.n, 'it is not broken off').toBe(0); g.go();
      await expect(mailRow(page)).toContainText('One account I do not know yet', { timeout: 30_000 }); expect(await is(page, old, now)).toBe('new');
    } finally { await s.close(); }
  });
});

test.describe('from this version to the next', () => {
  test('whoever opens it gets the next one without a tap, once, and where they were', async ({ page }) => {
    const s = await site(dist); try {
      await begun(page, s.at); s.put(next); const n = loads(page); await page.reload();
      await expect.poll(() => n.n, { timeout: 30_000 }).toBeGreaterThan(1); await expect(ladder(page)).toBeVisible(); expect(await is(page, dist, next)).toBe('new'); expect(new URL(page.url()).hash).toBe('#/tasks');
      await page.waitForTimeout(4000); expect(n.n, 'the one of the person, and one more').toBe(2); await expect(line(page)).toHaveCount(0); expect(await shelves(page)).toBe(1);
    } finally { await s.close(); }
  });

  test('whoever comes back to a window gets it, and half a sentence keeps it: one line, one tap, and the words are there', async ({ page }) => {
    const s = await site(dist); try {
      await begun(page, s.at); await bar(page).fill('Ask Amma about the'); await page.keyboard.press('Escape'); await expect(bar(page)).not.toBeFocused(); await away(page); s.put(next); const n = loads(page);
      await page.clock.install(); await page.clock.fastForward(61_000); await back(page); await expect(line(page)).toBeVisible({ timeout: 30_000 }); await page.waitForTimeout(1500); expect(n.n, 'not by itself').toBe(0); await expect(bar(page)).toHaveValue('Ask Amma about the');
      await page.getByRole('button', { name: 'Open it' }).click(); await expect.poll(() => n.n).toBe(1); await expect(ladder(page)).toBeVisible(); await expect(bar(page)).toHaveValue('Ask Amma about the'); expect(await is(page, dist, next)).toBe('new'); await page.waitForTimeout(2000); await expect(line(page)).toHaveCount(0);
    } finally { await s.close(); }
  });

  test('whoever comes back to a window with nothing open gets it quietly; with a form open, or where a number may stand, nothing is shut', async ({ page }) => {
    const s = await site(dist); try {
      await begun(page, s.at); await ladder(page).click(); await page.getByRole('button', { name: 'Move' }).click(); await expect(page.locator('main form')).toBeVisible();
      await away(page); s.put(next); await looks(page); await inCharge(page, next); const n = loads(page); await back(page); await page.waitForTimeout(2500); expect(n.n, 'a form is open').toBe(0); await expect(page.locator('main form')).toBeVisible(); await expect(line(page)).toBeVisible();
      await page.goto(`${s.at}/#/sealed`); await away(page); await back(page); await page.waitForTimeout(2500); expect(n.n, 'a sealed number may stand here').toBe(0); await expect(line(page)).toHaveCount(0);
      await page.goto(`${s.at}/#/tasks`); await expect(ladder(page)).toBeVisible(); await away(page); await back(page); await expect.poll(() => n.n, { timeout: 20_000 }).toBe(1); await expect(ladder(page)).toBeVisible(); expect(await is(page, dist, next)).toBe('new');
    } finally { await s.close(); }
  });

  test('nobody who is reading the page has it changed under their eyes', async ({ page }) => {
    const s = await site(dist); try {
      await begun(page, s.at); await page.mouse.move(200, 300); await page.mouse.wheel(0, 50); s.put(next); const n = loads(page); await looks(page); await inCharge(page, next);
      await expect(line(page)).toBeVisible({ timeout: 20_000 }); await page.waitForTimeout(2000); expect(n.n).toBe(0);
    } finally { await s.close(); }
  });

  test('a mail reading is not broken off, and nothing is said beside it', async ({ page, context }) => {
    const old = copy(dist), now = copy(next), s = await site(old); let at = old; try {
      withMail(old, s.at); withMail(now, s.at);
      const g = await google(context, s.at, () => at); await begun(page, s.at); await reads(page, s.at); await away(page); s.put(now); at = now; const n = loads(page);
      await looks(page); await inCharge(page, now); await back(page); await page.waitForTimeout(2500); expect(n.n).toBe(0); await expect(line(page)).toHaveCount(0); g.go();
      await expect(mailRow(page)).toContainText('One account I do not know yet', { timeout: 30_000 }); expect(await is(page, old, now)).toBe('new');
    } finally { await s.close(); }
  });

  test('a page that never becomes the newer one is loaded once and not again and again', async ({ page }) => {
    // The files say "newer" and hand out the page from before.
    const wrong = folder(); cpSync(dist, wrong, { recursive: true }); cpSync(next, wrong, { recursive: true }); cpSync(path.join(dist, 'index.html'), path.join(wrong, 'index.html')); const s = await site(dist); try {
      await begun(page, s.at); s.put(wrong); const n = loads(page); await page.reload(); await expect.poll(() => n.n, { timeout: 30_000 }).toBe(2); await page.waitForTimeout(6000); expect(n.n).toBe(2); await away(page); await back(page); await page.waitForTimeout(3000); expect(n.n).toBe(2); await expect(ladder(page)).toBeVisible();
    } finally { await s.close(); }
  });

  test('going back to the version from before works as well', async ({ page }) => {
    const old = online[online.length - 1], s = await site(dist); try {
      await begun(page, s.at); s.put(old); await page.reload(); await expect(ladder(page)).toBeVisible(); await inCharge(page, old); await page.reload(); await expect(ladder(page)).toBeVisible(); expect(await is(page, dist, old)).toBe('new');
    } finally { await s.close(); }
  });

  test('a window whose file for new versions was refused asks for it again, and hears of the next one all the same', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'only Chromium lets a test empty what the browser keeps by itself');
    // The refusal happens by chance when a version takes over in the same moment (1 January 2027: in every second run of the test below). Here it is certain: the kept file is taken away, also from the browser's own store, and the site does not give it either.
    const s = await site(dist), file = /^\/assets\/newest-/; try {
      await begun(page, s.at); await page.evaluate(async () => { for (const k of await caches.keys()) { const c = await caches.open(k); for (const r of await c.keys()) if (new URL(r.url).pathname.startsWith('/assets/newest-')) await c.delete(r); } }); await (await context.newCDPSession(page)).send('Network.clearBrowserCache');
      const tries = () => s.asked.filter((f) => file.test(f)).length, n = tries(), beside = await context.newPage(); s.breaks(file); await beside.goto(`${s.at}/#/tasks`); await expect(ladder(beside)).toBeVisible(); await expect.poll(tries, { message: 'it was refused', timeout: 20_000 }).toBeGreaterThan(n); await away(beside);
      const refused = tries(); s.mend(); await expect.poll(tries, { message: 'it is asked for again', timeout: 20_000 }).toBeGreaterThan(refused); s.put(next); await looks(page); await inCharge(page, next);
      const m = loads(beside); await back(beside); await expect.poll(() => m.n, { timeout: 30_000 }).toBe(1); await expect(ladder(beside)).toBeVisible({ timeout: 20_000 }); expect(await is(beside, dist, next)).toBe('new');
    } finally { await s.close(); }
  });

  test('two windows, and no connection: the one behind keeps its files, and comes when somebody goes back to it', async ({ page, context, browserName }) => {
    const s = await site(dist); try {
      await begun(page, s.at); const beside = await context.newPage(); await beside.goto(`${s.at}/#/notes`); await expect(beside.locator('main')).toBeVisible(); await away(beside);
      s.put(next); await back(page); const n = loads(page); await page.reload(); await expect.poll(() => n.n, { timeout: 30_000 }).toBe(2); await expect(ladder(page)).toBeVisible({ timeout: 20_000 }); await page.waitForTimeout(2000);
      expect(await is(beside, dist, next)).toBe('old'); await hasItsFiles(beside, only(dist, next)); if (browserName === 'chromium') await context.setOffline(true);
      const m = loads(beside); await back(beside); await expect.poll(() => m.n, { timeout: 30_000 }).toBe(1); await beside.goto(`${s.at}/#/tasks`); await expect(ladder(beside)).toBeVisible({ timeout: 20_000 }); expect(await is(beside, dist, next)).toBe('new'); await beside.waitForTimeout(2000); expect(m.n).toBe(1);
    } finally { await context.setOffline(false); await s.close(); }
  });
});
