// The files that are kept in a browser: they open the app with no connection, and a new version takes their place without anyone losing a word.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, type Page, test as base, usualWindow } from './errors.ts';
import { assets, site } from './site.ts';

const test = base.extend(usualWindow);
test.use({ serviceWorkers: 'allow' });
test.beforeEach(({ browserName: _ }, info) => { test.skip(!info.project.name.endsWith('light'), 'behaviour does not change with the look'); });
const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' });
const tell = async (page: Page, words: string) => { await bar(page).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible(); };
/** Somebody's own records, with one thing in them, and the app's files kept beside them. */
async function begun(page: Page, at = '') {
  await page.goto(`${at}/`); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await tell(page, 'Buy a ladder by Friday');
  await page.evaluate(() => navigator.serviceWorker.ready);
}
const ladder = (page: Page) => page.getByText('Buy a ladder', { exact: true });

test('the app opens again, and with no connection', async ({ page, context, browserName }) => {
  await begun(page);
  // The second visit is answered from the files that were kept. A page that the site had sent on to its own name is refused here.
  await page.goto('/#/tasks'); await page.reload(); await expect(ladder(page)).toBeVisible();
  await page.goto('/privacy'); await page.getByRole('link', { name: 'Vidura', exact: true }).click(); await expect(page.locator('.day')).toBeVisible();
  test.skip(browserName !== 'chromium', 'WebKit in Playwright cannot go offline with a service worker');
  await context.setOffline(true);
  await page.goto('/#/tasks'); await page.reload(); await expect(ladder(page)).toBeVisible();
  // No AI can be asked now. The words are kept, and that is said; what never leaves is still told apart here.
  await tell(page, 'Buy a broom by Friday'); await expect(page.locator('.turn .voice')).toHaveText('Kept on this device. I will read it when there is a connection.'); await page.goto('/#/'); await tell(page, 'my card is 4111 1111 1111 1111'); await expect(page.getByText('4111')).toHaveCount(0);
  for (const name of ['/privacy', '/privacy.html']) { await page.goto(name); await expect(page.getByRole('heading', { name: 'What we cannot promise' })).toBeVisible(); }
  // An invite can be opened in a train. The app keeps it until there is a connection.
  await page.goto('/i#ABCDEFGHJK'); await page.getByRole('button', { name: 'I am 18 or over. Use my invite' }).click(); await expect(page.locator('main .voice', { hasText: 'Your invite is kept.' })).toBeVisible();
  // The line is back, and what was said meanwhile is read by itself.
  await context.setOffline(false); await page.goto('/#/tasks'); await expect(page.getByText('Buy a broom', { exact: true })).toBeVisible({ timeout: 30_000 });
});

test('opened yesterday, and today with no connection: what is said before anything else is there is kept with its day, and nothing is fetched for it', async ({ context, browserName }) => {
  test.skip(browserName !== 'chromium', 'WebKit in Playwright cannot go offline with a service worker');
  const s = await site(path.resolve(import.meta.dirname, '../dist')); try {
    // The engine of the first visit lives a day earlier. What is kept for later is the file as it is.
    s.before(/assets\/worker-/, 'const real = Date.now.bind(Date); Date.now = () => real() - 86_400_000;\n'); const first = await context.newPage(); const loaded = first.waitForResponse(/assets\/worker-/); await first.goto(`${s.at}/`); await loaded; s.mend();
    await first.getByRole('button', { name: 'Madam', exact: true }).click(); await tell(first, 'Paid 340 at the canteen'); await first.evaluate(() => navigator.serviceWorker.ready); await first.close();
    await context.setOffline(true); const asked = s.asked.length, page = await context.newPage(); await page.goto(`${s.at}/`); await bar(page).fill('Paid 20 for tea'); await page.keyboard.press('Enter');
    await expect(page.locator('.turn .voice').first()).toHaveText('Kept on this device. I will read it when there is a connection.'); await expect(page.locator('.turn .voice', { hasText: 'could not read' })).toHaveCount(0); await expect(bar(page)).toHaveValue('');
    const on = async (day: string) => { await page.goto(`${s.at}/#/words/${day}`); return page.locator('main'); }, day = (n: number) => new Date(Date.now() + 19_800_000 - n * 86_400_000 - 4 * 3_600_000).toISOString().slice(0, 10);
    await expect(await on(day(0))).toContainText('Paid 20 for tea'); await expect(page.locator('main')).not.toContainText('canteen'); await expect(await on(day(1))).toContainText('Paid 340 at the canteen'); expect(s.asked.slice(asked).filter((f) => f !== '/sw.js'), 'nothing was fetched, but for the browser\'s own look for a newer version, which no test can hold back').toEqual([]);
  } finally { await context.setOffline(false); await s.close(); }
});
test('nothing for a later day is fetched while the first screen waits for its records, and nobody pays for the example', async ({ page }) => {
  let go = () => {}; const held = new Promise<void>((yes) => { go = yes; });
  await page.route(/assets\/worker-/, async (r) => { await held; await r.continue(); });
  await page.goto('/'); await page.waitForTimeout(1500);
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 'the files wait').toBe(0);
  go(); await expect(page.getByRole('button', { name: 'Madam', exact: true })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  const kept = await page.evaluate(async () => { const all: string[] = []; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) all.push(new URL(r.url).pathname); return all; });
  expect(kept).toContain('/'); expect(kept.some((f) => f.includes('pdf-thread')), 'a statement can be read with no connection').toBe(true);
  expect(kept.filter((f) => /example/.test(f))).toEqual([]); expect(kept.filter((f) => /assets\/reading-/.test(f)).length, 'the rules are there with no connection, and once').toBe(1);
  for (const name of ['one-road', 'on-road', 'medicine-card', 'road-answers', 'look-up', 'answered', 'choices', 'papers']) expect(kept.filter((f) => f.includes(`assets/${name}-`)).length, `what is fetched on demand is there with no connection: ${name}`).toBeGreaterThan(0);
});

test('the two fonts of the first words are asked for by the page itself, once', async ({ page }) => {
  // The site holds the engine back, so Vidura says nothing yet, and its voice is needed by nothing that is drawn. What the site is asked for is counted there: a browser reports what it had already, too.
  // The two with the rarer letters come later, for a day with no connection.
  const s = await site(path.resolve(import.meta.dirname, '../dist')), fonts = () => s.asked.filter((f) => /-basic-.*woff2$/.test(f)).map((f) => f.replace(/.*\/|-[\w-]{8}\.woff2/g, '')).sort(), said: string[] = [];
  page.on('console', (m) => { if (/preload/.test(m.text())) said.push(m.text()); });
  try {
    const go = s.hold(/assets\/worker-/); await page.goto(s.at); await expect(page.locator('main.opening')).toBeAttached(); await expect.poll(fonts).toEqual(['inter-basic', 'newsreader-italic-basic']); expect(s.asked.filter((f) => f.includes('-wide-'))).toEqual([]);
    expect(await page.evaluate(() => performance.getEntriesByType('resource').filter((r) => /-basic-.*woff2$/.test(r.name)).map((r) => (r as PerformanceResourceTiming).initiatorType)), 'by the page, and not first by a word that is drawn').toEqual(['link', 'link']);
    go(); await expect(page.locator('.first h1')).toBeVisible(); await page.waitForTimeout(4000);
    expect(said, 'a font that was fetched and not used').toEqual([]); expect(fonts(), 'fetched once, though used in many places').toEqual(['inter-basic', 'newsreader-italic-basic']);
  } finally { await s.close(); }
});

/** Here something is broken on purpose, so an error that nobody caught is what is asked for. */
const broken = test.extend({ uncaught: async ({ browserName: _ }, use) => { await use(undefined); } });
broken.describe('a version with a mistake of ours in it', () => {
  const dist = path.resolve(import.meta.dirname, '../dist'), MINE = 'I cannot show this page properly. The mistake is mine, and your records are safe.', SHUT = 'Your records are here, and I cannot open them. I have changed nothing.';
  for (const [wrong, what, line, kind] of [['view', 'a view fails in the engine', MINE, /^TypeError opening-/], ['page', 'a page fails while it is drawn', MINE, /^TypeError index-/], ['start', 'the engine fails while it opens', SHUT, /^RangeError opening-/]] as const) broken(`says so when ${what}, "Try again" brings the mended one, and it leaves a trace without a word of anyone's`, async ({ page }, info) => {
    broken.setTimeout(120_000); broken.skip(!info.project.name.endsWith('light'));
    // The mended version is this one, and tells the site what trace it finds on the disk.
    const [bad, mended] = [wrong, 'seen'].map((what) => { const to = mkdtempSync(path.join(tmpdir(), 'vidura-wrong-')); execFileSync('node', ['e2e/later.ts', to, what], { cwd: path.dirname(dist), stdio: 'inherit', timeout: 120_000 }); return to; });
    const s = await site(dist);
    /** What happens when all windows were closed: the version that the site has now comes in. */
    const next = () => page.evaluate(async () => { const r = (await navigator.serviceWorker.getRegistration())!; await r.update(); const w = r.installing ?? r.waiting; if (!w) throw new Error('nothing new'); await new Promise<void>((yes) => { const look = () => { if (w.state === 'installed') w.postMessage('come in'); if (w.state === 'activated') yes(); }; w.addEventListener('statechange', look); look(); }); });
    try {
      await begun(page, s.at); s.put(bad); await next(); await page.goto(`${s.at}/#/today`); await page.reload();
      const says = page.getByRole('main').getByText(line); await expect(says).toBeVisible();
      if (wrong !== 'start') {
        // The rest goes on, and what is wrong is said only where it is.
        await page.goto(`${s.at}/#/tasks`); await expect(ladder(page)).toBeVisible(); await expect(says).toHaveCount(0);
        await page.goto(`${s.at}/#/today`); await expect(says).toBeVisible();
      }
      // A page that opens looks for a newer version by itself (251), so the load after that would bring the mended one without the button. In one of the three walks that look is over before the mended one is there: then only the button can bring it.
      const looks = () => s.asked.filter((f) => f.endsWith('/sw.js')).length, n = looks();
      if (wrong !== 'start') s.put(mended);
      await page.reload(); await expect(says, 'a reload alone brings the same version').toBeVisible();
      if (wrong === 'start') { let was = -1; await expect.poll(() => { const now = looks(), still = now > n && now === was; was = now; return still; }, { intervals: [1500], timeout: 20_000 }).toBe(true); s.put(mended); }
      let loads = 0; page.on('load', () => { loads++; });
      await page.getByRole('main').getByRole('button', { name: 'Try again' }).click(); await expect(page.locator('.day')).toBeVisible({ timeout: 30_000 }); await expect(says).toHaveCount(0); if (wrong === 'start') expect(loads, 'the button brings it with its first load, and not the broken one once more').toBe(1);
      await page.goto(`${s.at}/#/tasks`); await expect(ladder(page)).toBeVisible();
      await page.goto(`${s.at}/#/leaves`); const version = /version (\w{7})\./.exec(await page.getByText('This is version', { exact: false }).innerText())![1];
      // What the page had in its drawer goes to the records after they have opened, and is found there at the next start.
      type Trace = { at: string; made: string; what: string }[]; const noted = () => s.asked.filter((f) => f.startsWith('/noted/')).map((f) => JSON.parse(decodeURIComponent(f.slice('/noted/'.length))) as Trace).at(-1) ?? [];
      await expect(async () => { const n = s.asked.length; await page.reload(); await expect(ladder(page).or(page.getByText('This is version', { exact: false })).first()).toBeVisible(); await expect.poll(() => s.asked.slice(n).some((f) => f.startsWith('/noted/'))).toBe(true); expect(noted().some((m) => kind.test(m.what)), JSON.stringify(noted())).toBe(true); }).toPass({ timeout: 30_000 });
      for (const m of noted()) { expect(m.made).toBe(version); expect(m.at).toMatch(/^\d{4}-\d\d-\d\dT\d\d$/); expect(Object.keys(m).sort()).toEqual(['at', 'made', 'what']); } expect(JSON.stringify(noted())).not.toMatch(/ladder/i);
    } finally { await s.close(); for (const x of [bad, mended]) rmSync(x, { recursive: true, force: true }); }
  });
});

test.describe('a new version', () => {
  const dist = path.resolve(import.meta.dirname, '../dist'); let next = '';
  test.beforeAll(({ browserName: _ }, info) => {
    if (!info.project.name.endsWith('light')) return;
    next = mkdtempSync(path.join(tmpdir(), 'vidura-later-')); execFileSync('node', ['e2e/later.ts', next], { cwd: path.dirname(dist), stdio: 'inherit', timeout: 120_000 });
  });
  test.afterAll(() => { if (next) rmSync(next, { recursive: true, force: true }); });
  /** The files with changing names that this window was given, told apart by version. */
  const uses = (page: Page) => page.evaluate(() => [...new Set([...performance.getEntriesByType('resource').map((r) => new URL(r.name).pathname), ...[...document.scripts].map((s) => new URL(s.src).pathname)])].filter((p) => p.startsWith('/assets/')));
  /** What a person can need of one version and the other does not have. The example life and our own pages are not kept. */
  const only = (one: string, other: string) => { const has = new Set(assets(other)), kept = readFileSync(path.join(one, 'sw.js'), 'utf8'); return assets(one).filter((f) => !has.has(f) && kept.includes(f)); };
  /** The window a person looks at asks for the records. */
  const front = async (page: Page) => { await page.bringToFront(); await page.evaluate(() => { dispatchEvent(new Event('focus')); }); };

  test('comes with the button of a window that is too old for the records, and no word is lost', async ({ context }) => {
    test.setTimeout(120_000);
    const s = await site(dist), old = await context.newPage(), before = only(dist, next), after = only(next, dist);
    try {
      await begun(old, s.at); await old.goto(`${s.at}/#/tasks`); await old.reload(); await expect(ladder(old)).toBeVisible();
      const beside = await context.newPage(); await beside.goto(`${s.at}/#/notes`); await beside.evaluate(() => { document.title = 'still here'; }); await beside.keyboard.press('Shift');   // somebody is at it: one that was only just opened would bring the newer version by itself (newest.spec.ts)
      await expect(old.getByText('Moving here from your other window.')).toBeVisible({ timeout: 20_000 });
      // Half a sentence in the old window. Then a window of a later version takes the records and changes them, and the old one asks for them again.
      await front(old); await bar(old).fill('Ask Amma about the'); s.put(next);
      const fresh = await context.newPage(); await fresh.goto(`${s.at}/fresh#/tasks`); await expect(ladder(fresh)).toBeVisible({ timeout: 20_000 });
      await front(old);
      const line = old.getByRole('heading', { name: 'A newer Vidura wrote these records.', exact: false }); await expect(line).toBeVisible({ timeout: 20_000 });
      // A window that opens asks for 0.3 seconds whether another one is gone, and takes over the words of one that ends just then. Nobody presses as fast as that, and a test does: so the new window has asked first.
      await expect.poll(() => old.evaluate(async () => (await navigator.locks.query()).pending!.filter((l) => l.name!.startsWith('vidura-page@')).length)).toBe(0);
      await old.getByRole('main').getByRole('button').click();
      await expect(ladder(old)).toBeVisible({ timeout: 30_000 }); await expect(line).toHaveCount(0); await expect(bar(old)).toHaveValue('Ask Amma about the');
      const mine = await uses(old);
      expect(mine.filter((f) => before.includes(f)), 'no window mixes two versions').toEqual([]); expect(mine.filter((f) => after.includes(f)).length).toBeGreaterThan(0);
      // Only the window whose button was pressed was loaded again. The other old one goes on, with files the site no longer has.
      await beside.bringToFront();
      expect(await beside.evaluate(async (all) => { const gone: string[] = []; for (const f of all) if (!(await fetch(f, { cache: 'no-store' })).ok) gone.push(f); return gone; }, before), 'an old window can still fetch what is its own').toEqual([]);
      expect((await uses(beside)).filter((f) => after.includes(f))).toEqual([]);
    } finally { await s.close(); }
  });

  test('is there when the page is loaded again, once the vault takes nothing from this one', async ({ page }) => {
    test.setTimeout(120_000);
    const s = await site(dist), after = only(next, dist);
    try {
      await begun(page, s.at); await page.reload(); s.put(next); s.refuseOld();
      await page.goto(`${s.at}/i#ABCDEFGHJK`); await page.getByRole('button', { name: 'I am 18 or over. Use my invite' }).click(); await expect(page.locator('main .voice', { hasText: 'A newer Vidura is needed for this. Load the page again.' })).toBeVisible({ timeout: 20_000 });
      await bar(page).fill('Ask Amma about the');
      const waits = () => page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return (await caches.keys()).length < 2 || !!r?.installing || !!r?.waiting || r?.active?.state !== 'activated'; });
      await expect.poll(waits, { message: 'the new version is let in', timeout: 30_000 }).toBe(false);
      expect((await uses(page)).filter((f) => after.includes(f)), 'by itself the window stays what it is').toEqual([]);
      await page.reload(); await expect(bar(page)).toHaveValue('Ask Amma about the'); expect((await uses(page)).filter((f) => after.includes(f)).length).toBeGreaterThan(0);
    } finally { await s.close(); }
  });
});
