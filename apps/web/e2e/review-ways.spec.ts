// The page reviewer again: opening, and people who use the app with a keyboard, a screen reader, large text or little motion.
import path from 'node:path';
import { test as base, expect, type Page, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { grow, say } from './screens.ts';
import { site } from './site.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
const usual = test.extend(usualWindow);
const on = (look: Look, ...which: Look[]) => test.skip(!which.includes(look), 'about another size');
const open = async (page: Page, at = '') => { await page.goto(`/?demo${at}`); await expect(page.locator('main .page-in > :nth-child(2)').first()).toBeVisible(); await expect(page.locator('[aria-busy=true]')).toHaveCount(0, { timeout: 15_000 }); };

// ---- Opening

usual.describe('with the files kept', () => {
  usual.use({ serviceWorkers: 'allow' });
  usual('every address of the app opens on a second visit, sent on or not, and with no connection', async ({ page, context, look, browserName }) => {
    on(look, 'light');
    const s = await site(path.resolve(import.meta.dirname, '../dist'));
    try {
      await page.goto(`${s.at}/`); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await say(page, 'Buy a ladder by Friday');
      await page.evaluate(() => navigator.serviceWorker.ready); await page.reload();
      const all = ['/', '/index.html', '/index', '/?from=home', '/#/tasks', '/index.html#/tasks', '/i', '/link', '/privacy', '/privacy.html'], wrong: string[] = [];
      const visit = async (how: string) => { for (const a of all) { await page.goto(`${s.at}/privacy`); const r = await page.goto(s.at + a).catch((e: Error) => e.message.split('\n')[0]); const seen = await page.locator('main, h1').first().isVisible({ timeout: 3000 }).catch(() => false) || await page.locator('main, h1').first().waitFor({ timeout: 3000 }).then(() => true, () => false); if (!seen) wrong.push(`${how} ${a}: ${typeof r === 'string' ? r : r?.status()}`); } };
      await visit('second visit');
      if (browserName === 'chromium') { await context.setOffline(true); await s.close(); await visit('offline'); }
      expect(wrong).toEqual([]);
    } finally { await s.close().catch(() => {}); }
  });
});

// ---- Only a keyboard

const PAGES = ['', '#/tasks', '#/track', '#/track/body', '#/notes', '#/note/places', '#/task/electricity', '#/bell', '#/you', '#/notes/tag:memory', '#/note/garden', '#/person/amma', '#/entries', '#/sealed', '#/devices', '#/reads', '#/leaves', '#/line/fund', '#/goal/goa', '#/week/2026-12-17'];
test('by keyboard alone everything that can be pressed is reached, seen, marked, and never lies under a bar', async ({ page, look, browserName }) => {
  on(look, 'light', 'laptop'); test.setTimeout(150_000); test.skip(browserName === 'webkit', 'this WebKit leaves links out of the Tab order, as Safari does by itself');
  const wrong: string[] = [];
  for (const at of PAGES) {
    await open(page, at); await page.evaluate(() => { scrollTo(0, 0); (document.activeElement as HTMLElement | null)?.blur(); });
    const want = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('a[href], button, input:not([type=file]), textarea, summary, select')].filter((e) => e.tabIndex >= 0 && e.checkVisibility({ visibilityProperty: true }) && !e.closest('[inert]')).length);
    const seen = new Set<string>();
    for (let i = 0; i < want + 4; i++) {
      await page.keyboard.press('Tab');
      const f = await page.evaluate(() => {
        const e = document.activeElement as HTMLElement; if (!e || e === document.body) return;
        e.dataset.n ??= String(Math.random()); const own = getComputedStyle(e), near = [e, e.parentElement!, e.closest('label')!, e.nextElementSibling!, e.closest('form')!, e.closest('li')!, e.closest('figure')!].filter(Boolean) as Element[];
        const mark = near.some((x) => ['', '::after', '::before'].some((p) => { const s = getComputedStyle(x, p || undefined); return s.outlineStyle !== 'none' && Number.parseFloat(s.outlineWidth) > 0; }));
        const box = (e.matches('.ring input') ? e.closest('label')! : e).getBoundingClientRect(), hides = [...document.querySelectorAll('.say, .top-bar, .back-bar, main .date')].filter((b) => !b.contains(e)).map((b) => b.getBoundingClientRect()).some((b) => b.width > 0 && box.top >= b.top - 1 && box.bottom <= b.bottom + 1 && box.left < b.right && box.right > b.left);
        return { n: e.dataset.n, edge: e.matches('.say textarea, .find-box input'), name: (e.ariaLabel ?? e.textContent ?? '').trim().slice(0, 40) || e.outerHTML.slice(0, 80), mark, hides, off: box.bottom < 0 || box.top > innerHeight, o: own.outlineStyle };
      });
      if (!f || seen.has(f.n)) continue;
      seen.add(f.n);
      // These two show the focus by a darker edge, which was looked at and can be seen.
      if (!f.mark && !f.edge) wrong.push(`${at} no ring: ${f.name}`); if (f.hides) wrong.push(`${at} under a bar: ${f.name}`); if (f.off) wrong.push(`${at} out of sight: ${f.name}`);
      if (await page.locator('.say.open').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(60); }
    }
    if (seen.size < want) wrong.push(`${at} reached ${seen.size} of ${want}`);
  }
  expect(wrong).toEqual([]);
});

test('a whole errand by keyboard: said, opened, moved, undone, ticked', async ({ page, look, browserName }) => {
  on(look, 'light', 'laptop'); test.skip(browserName === 'webkit', 'as above');
  await open(page, '#/task/flights');
  if (look === 'laptop') await page.locator('main h1').focus();   // past the say bar, which has a test of its own
  const tabTo = async (name: RegExp) => { for (let i = 0; i < 60; i++) { await page.keyboard.press('Tab'); if (name.test(await page.evaluate(() => { const e = document.activeElement as HTMLElement; return e.ariaLabel ?? e.textContent ?? ''; }))) return; } throw new Error(`not reached: ${name}`); };
  await tabTo(/^Move$/); await page.keyboard.press('Enter'); await expect(page.locator('.moving form')).toBeFocused();
  await page.getByRole('textbox', { name: 'Day' }).or(page.locator('input[name=day]')).first().fill('2026-12-19'); await tabTo(/^Move it$/); await page.keyboard.press('Enter'); await expect(page.getByText('Saturday', { exact: false }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Move', exact: true }), 'the form is gone and its button has the focus again').toBeFocused();   // the new day is drawn a moment before that
  await page.keyboard.press('Shift+Tab'); expect(await page.evaluate(() => document.activeElement?.textContent), 'Undo is one step back').toBe('Undo'); await page.keyboard.press('Enter');
  await expect(page.getByText('Back as it was.')).toBeFocused();
});

test('on a laptop Tab leads from the say bar to the page', async ({ page, look, browserName }) => {
  on(look, 'laptop'); test.skip(browserName === 'webkit', 'as above');
  await open(page, '#/task/flights'); const seen: string[] = [];
  for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); seen.push(await page.evaluate(() => { const e = document.activeElement as HTMLElement; return `${e.closest('main') ? 'page' : e.closest('.say') ? 'bar' : e.closest('.day-side') ? 'day' : 'elsewhere'}: ${(e.ariaLabel ?? e.textContent ?? '').slice(0, 30)}`; })); }
  expect(seen.filter((x) => x.startsWith('page')).length, `forty times Tab: ${[...new Set(seen)].join(', ')}`).toBeGreaterThan(0);
});

test('Ctrl+Z right after a tick takes the tick back', async ({ page, look }) => {
  on(look, 'laptop');
  await open(page, '#/tasks'); const first = page.locator('main .ring input').first();
  await first.click(); await expect(first).toBeChecked(); await page.waitForTimeout(200); await page.keyboard.press('Control+z');
  await expect(first).not.toBeChecked();
});

test('Ctrl+Z says on the page what it took back', async ({ page, look }) => {
  on(look, 'laptop');
  await open(page, '#/tasks'); const first = page.locator('main .ring input').first(); await first.click(); await page.waitForTimeout(200);
  await first.evaluate((e: HTMLElement) => { e.blur(); }); const was = await page.locator('body').innerText();
  await page.keyboard.press('Control+z'); await expect(page.locator('[aria-live]').first()).not.toHaveText(''); const words = await page.locator('[aria-live]').first().innerText();
  expect(was).not.toContain(words); await expect(page.locator(':not(.hidden)', { hasText: words }).filter({ visible: true }).locator(`:scope:text-is(${JSON.stringify(words)}):not(.hidden)`).first(), `somebody who sees is told too: ${words}`).toBeVisible({ timeout: 1500 });
});

// ---- A screen reader

test('every page has one main, one first heading, no level left out, and nothing without a name', async ({ page, look }) => {
  on(look, 'light', 'laptop'); test.setTimeout(120_000); const wrong: string[] = [];
  for (const at of PAGES) {
    await open(page, at);
    wrong.push(...await page.evaluate((at) => {
      const out: string[] = [], heads = [...document.querySelectorAll('main h1, main h2, main h3, main h4')].map((h) => Number(h.tagName[1]));
      if (document.querySelectorAll('main').length !== 1) out.push('mains'); if (heads.filter((h) => h === 1).length !== 1) out.push(`first headings: ${heads.filter((h) => h === 1).length}`); 
      heads.forEach((h, i) => { if (i && h > heads[i - 1] + 1) out.push(`level ${heads[i - 1]} to ${h}`); });
      const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); for (const d of new Set(ids.filter((x, i) => ids.indexOf(x) !== i))) out.push(`id twice: ${d}`);
      const live = document.querySelectorAll('[aria-live], [role=status], [role=alert]').length; if (live !== 1) out.push(`voices: ${live}`);
      return out.map((o) => `${at || '#/'} ${o}`);
    }, at));
  }
  expect(wrong).toEqual([]);
});

// ---- Large text, little motion, two themes at once

for (const [name, width, height] of [['small phone', 320, 640], ['usual Android phone', 360, 740], ['phone on its side', 740, 360]] as const) test(`text at 200% on a ${name}: everything can still be read and reached`, async ({ page, look }) => {
  on(look, 'light'); test.setTimeout(120_000); await page.setViewportSize({ width, height }); await grow(page, 'large'); const wrong: string[] = [];
  for (const at of PAGES) {
    await open(page, at);
    wrong.push(...await page.evaluate((at) => {
      const out: string[] = [], w = document.documentElement.clientWidth; if (document.documentElement.scrollWidth > w) out.push(`page ${document.documentElement.scrollWidth} of ${w}`);
      const top = Math.max(0, ...[...document.querySelectorAll('.top-bar, .back-bar')].map((e) => e.getBoundingClientRect().height)), say = document.querySelector('.say')!.getBoundingClientRect().height, free = innerHeight - top - say; if (free < innerHeight * 0.33) out.push(`bars leave ${Math.round(free)} of ${innerHeight}`);
      for (const e of document.querySelectorAll<HTMLElement>('main button, main a, .top-bar a, .back-bar *')) { if (e.closest('.lane-row, .timetable, .hidden, svg, .can-del > .row-del')) continue; /* it waits beyond the end of its row until that is drawn aside, and that it is reached then is in delete.spec.ts */ const b = e.getBoundingClientRect(), row = e.closest('.sub-words.chips'); /* the tags: a finger pushes their row aside, and each fits it (takes.spec.ts) */ if (row ? b.width > row.clientWidth || row.getBoundingClientRect().right > w + 1 : b.width && b.right > w + 1) out.push(`${e.className || e.tagName} ends at ${Math.round(b.right)}: ${e.textContent?.slice(0, 30)}`); }
      return out.map((o) => `${at || '#/'} ${o}`);
    }, at));
  }
  expect(wrong).toEqual([]);
});

test('with less motion nothing moves by itself', async ({ page, look }) => {
  on(look, 'light'); await open(page); await say(page, 'Lunch 400, and call the bank');
  expect(await page.evaluate(() => document.getAnimations().filter((a) => { const t = a.effect?.getComputedTiming(); return (Number(t?.duration) || 0) > 120; }).map((a) => (a as CSSAnimation).animationName ?? String(a)))).toEqual([]);
});

// ---- Two futures

test('what did not fit into the week comes with two ways, each with its cost', async ({ page, look }) => {
  on(look, 'light'); await open(page); await say(page, 'Plan my week.'); await expect(page.locator('.placed')).toBeVisible();
  const cards = page.locator('main .card', { has: page.locator('.futures') }); await expect(cards.first()).toBeVisible();
  for (const card of await cards.all()) expect(await card.locator('.future').count(), (await card.innerText()).replace(/\n/g, ' | ')).toBe(2);
});
