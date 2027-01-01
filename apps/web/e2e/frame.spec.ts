// The frame of every page: what the window is called, what stays when the phone is turned, the way back, and what can be seen and touched.
import { demoEngine } from '@vidura/engine/demo';
import type { Locator } from '@playwright/test';
import { COPY, NAMES, PAGES } from '../src/copy.ts';
import { test as base, expect, type Page } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { SITE } from './port.ts';
import { emptyDay, say } from './screens.ts';
import { stands } from './track.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look !== 'light' && look !== 'laptop', 'behaviour does not change with the look'));
const on = (look: Look, which: 'light' | 'laptop') => test.skip(look !== which, 'about the other size');
const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' });
const filled = (page: Page) => expect(page.locator('[aria-busy=true]')).toHaveCount(0, { timeout: 15_000 });
const open = async (page: Page, at = '') => { await page.goto(`/?demo${at}`); await expect(page.locator('main .page-in > :nth-child(2)').first()).toBeVisible(); await filled(page); };
/** Goes there in the open window, as a link from elsewhere would, and waits until the page has drawn it. */
const goes = async (page: Page, hash: string) => {
  await page.evaluate((h) => new Promise<void>((yes) => { addEventListener('popstate', () => requestAnimationFrame(() => requestAnimationFrame(() => yes())), { once: true }); location.hash = h; }), hash);
  await filled(page);
};
const top = (page: Page) => page.evaluate(() => Math.round(scrollY));
const inside = (page: Page, sel: string) => page.locator('main').locator(sel);

// ---- A page that is not there yet

/** The engine is busy for a moment, as after the first day on a slow phone: whoever asks for the tasks is heard that much later. */
const lateTasks = (page: Page, ms: number) => page.addInitScript((late) => {
  const post = Worker.prototype.postMessage as (this: Worker, m: unknown, ...r: unknown[]) => void;
  Worker.prototype.postMessage = function (this: Worker, m: { k?: string; view?: string }, ...r: unknown[]) { if (m?.k === 'watch' && m.view === 'tasks') { if (late) setTimeout(() => { post.call(this, m, ...r); }, late); } else post.call(this, m, ...r); } as typeof Worker.prototype.postMessage;
}, ms);
/** What each picture of the browser had below the four words: nothing, the page of before, or the new one. */
const pictures = (page: Page, hash: string, ms: number) => page.evaluate(([h, most]) => new Promise<{ seen: string[]; title: string }>((yes) => {
  const seen: string[] = [], from = performance.now();
  const look = () => {
    const pages = [...document.querySelectorAll<HTMLElement>('main .page-in')].filter((x) => x.checkVisibility()), full = pages.filter((x) => [...x.children].some((y) => !y.matches('.top-bar, .hidden') && y.textContent?.trim()));
    const now = !full.length ? 'empty' : full.length > 1 ? 'two' : full[0].inert ? 'before' : full[0].getAttribute('aria-busy') === 'true' ? 'half' : 'there'; if (seen.at(-1) !== now) seen.push(now);
    if (performance.now() - from < (most as number)) requestAnimationFrame(look); else yes({ seen, title: document.title });
  };
  addEventListener('popstate', () => { requestAnimationFrame(look); }, { once: true }); location.hash = h as string;
}), [hash, ms] as const);
test('the page of before stands until the new one has something to show, and no picture between them is empty', async ({ page, look }) => {
  on(look, 'light'); await lateTasks(page, 600); await open(page); const { seen, title } = await pictures(page, '#/tasks', 1500);
  expect(seen).toEqual(['before', 'there']); expect(title).toMatch(/^Tasks/); await expect(page.locator('main .page-in')).toHaveCount(1); expect(await top(page)).toBe(0);
  // Whoever goes back meanwhile is back at once, and can press again.
  await page.reload(); await filled(page); await page.evaluate(() => { location.hash = '#/'; }); await filled(page); await page.evaluate(() => { location.hash = '#/tasks/tag:work'; }); await expect(page.locator('main .page-in[inert]')).toHaveCount(1); await page.goBack(); await expect(page.locator('main .page-in')).toHaveCount(1); await expect(page.locator('main .page-in[inert]')).toHaveCount(0);
});
test('a page with keys on it goes at once, also when the next one has nothing to show yet', async ({ page, look }) => {
  on(look, 'light'); await lateTasks(page, 600); await open(page, '#/sealed'); expect((await pictures(page, '#/tasks', 1200)).seen).toEqual(['empty', 'there']);
});
test('whoever goes back while the next page is coming finds the page opened anew, with no form left open on it', async ({ page, look }) => {
  on(look, 'light'); await lateTasks(page, 0); await open(page, '#/notes');
  await page.evaluate(() => { const own = document.querySelector('main .page-in')!; (own as HTMLElement).dataset.first = 'yes'; location.hash = '#/tasks'; }); await expect(page.locator('main .page-in[inert]')).toHaveCount(1);
  await page.goBack(); await expect(page.locator('main .page-in')).toHaveCount(1); await expect(page.locator('main .page-in[inert]')).toHaveCount(0); await expect(page.locator('main .page-in[data-first]')).toHaveCount(0); await filled(page);
});
test('a page that does not come at all is no reason to show the old one for ever', async ({ page, look }) => {
  on(look, 'light'); await lateTasks(page, 0); await open(page); const { seen, title } = await pictures(page, '#/tasks', 1800); expect(seen).toEqual(['before', 'empty']); expect(title).toMatch(/^Tasks/);
});

// ---- What the window is called

const FIXED = new Set<string>([...Object.values(NAMES), ...Object.values(PAGES), COPY.first.title]);
const DATE = /^(?:\w+day,? \d{1,2} \w+|Week of \d{1,2} \w+|\w+day, closed)$/;
test('the window is only ever called by fixed words and dates, never by what is in a record', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'what a window is called does not hang on the browser, and WebKit allows only a hundred steps in ten seconds');
  test.setTimeout(180_000);
  await open(page);
  const todo = ['#/tasks/tag:work', '#/tasks', '#/track', '#/track/money', '#/track/body', '#/track/time', '#/track/time/week', '#/track/time/apps', '#/entries', '#/haveOwe', '#/health', '#/medicines', '#/notes', '#/you', '#/notes/tag:memory', '#/card', '#/devices', '#/device/laptop', '#/bell', '#/reads', '#/leaves', '#/sealed', '#/recovery', '#/words/2026-12-17', '#/week/2026-12-17', '#/night/2026-12-16'];
  const seen = new Set<string>(), many = new Map<string, number>(), wrong: string[] = [];
  for (let at = todo.shift(); at; at = todo.shift()) {
    // The days go on for ever, and so do the months of entries.
    const kind = at.split('/')[1], n = many.get(kind) ?? 0;
    if (seen.has(at) || n >= 30) continue;
    seen.add(at); many.set(kind, n + 1);
    await goes(page, at);
    const title = await page.title(), name = title.replace(/ · Vidura$/, '');
    if (name === title || !(FIXED.has(name) || DATE.test(name))) wrong.push(`${at}: ${title}`);
    todo.push(...await page.locator('main a[href^="#/"]').evaluateAll((all) => all.map((a) => a.getAttribute('href')!)));
  }
  expect(wrong).toEqual([]);
  for (const kind of ['task', 'goal', 'line', 'entries', 'note', 'person', 'device']) expect(many.get(kind) ?? 0, kind).toBeGreaterThan(0);
});

/** Hands the page the day once more, with another title, as a new minute does. */
const nextMinute = async (page: Page) => {
  await page.addInitScript(() => {
    globalThis.Worker = class extends Worker {
      private day?: number;
      override postMessage(m: { k: string; n: number; view?: string }) { if (m.k === 'watch' && m.view === 'day') this.day = m.n; super.postMessage(m); }
      override addEventListener(kind: string, f: EventListenerOrEventListenerObject) {
        const hear = f as (e: unknown) => void;
        super.addEventListener(kind, kind !== 'message' ? f : (e) => {
          const m = (e as MessageEvent).data;
          if (m.k === 'draw' && m.n === this.day) Object.assign(globalThis, { minute: () => hear({ data: { ...m, out: { ...m.out, title: 'Someday 1 June' } } }) });
          hear(e);
        });
      }
    } as typeof Worker;
  });
};
test('on a laptop the window is called after the right side, also when the day is drawn again', async ({ page, look }) => {
  on(look, 'laptop');
  await nextMinute(page);
  await open(page, '#/notes');
  await expect(page).toHaveTitle('Notes · Vidura');
  await page.evaluate(() => (globalThis as unknown as { minute: () => void }).minute());
  await expect(page.locator('.day-side').getByText('Someday 1 June')).toBeVisible();
  await expect(page).toHaveTitle('Notes · Vidura');
});

// ---- One record never acts on another

test('an Undo and an open form of one task are gone when another task is opened', async ({ page, look }) => {
  on(look, 'laptop');
  await open(page, '#/task/electricity');
  const moving = inside(page, '.moving'), called = (name: string) => page.getByRole('main').getByRole('heading', { name, level: 1 });
  await goes(page, '#/task/flights');                                        // both were seen before, so nothing is asked for again
  await moving.getByRole('button', { name: 'Move', exact: true }).click();
  await moving.getByLabel('Day').fill('2026-12-19');
  await moving.getByRole('button', { name: 'Move it' }).click();
  await expect(moving.getByRole('button', { name: 'Undo' })).toBeVisible();
  await page.locator('.day-side').getByRole('link', { name: 'Pay the electricity bill' }).click();
  await expect(called('Pay the electricity bill')).toBeVisible();
  await expect(inside(page, 'button').filter({ hasText: 'Undo' })).toHaveCount(0);
  await moving.getByRole('button', { name: 'Move', exact: true }).click();
  await goes(page, '#/task/flights');
  await expect(called('Book the flights')).toBeVisible();
  await expect(inside(page, 'form')).toHaveCount(0);
});

test('a note that is being changed does not hand its words to the next note', async ({ page }) => {
  await open(page, '#/note/rasam');
  await goes(page, '#/note/places');
  await inside(page, 'button').filter({ hasText: 'Change it' }).click();
  await expect(page.getByRole('textbox', { name: 'The note' })).toBeVisible();
  await goes(page, '#/note/rasam');
  await expect(page.getByRole('heading', { name: 'Amma\'s rasam' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'The note' })).toHaveCount(0);
});

test('what was deleted on one note is not said on the next note', async ({ page }) => {
  await open(page, '#/note/rasam');
  await goes(page, '#/note/places');                                         // both were seen before, so nothing is asked for again
  await inside(page, 'button').filter({ hasText: /^Delete$/ }).click();
  await expect(inside(page, '.gone')).toBeVisible();
  await goes(page, '#/note/rasam');
  await expect(page.getByRole('heading', { name: 'Amma\'s rasam' })).toBeVisible();
  await expect(inside(page, '.gone')).toHaveCount(0);
});

test('the field for a new tag closes with its note', async ({ page }) => {
  await open(page, '#/note/rasam');
  await goes(page, '#/note/places');
  await inside(page, '.tags .add').click();
  await expect(inside(page, '.tags .add')).toHaveCount(0);                  // the field is open in its place
  await goes(page, '#/note/rasam');
  await expect(page.getByRole('heading', { name: 'Amma\'s rasam' })).toBeVisible();
  await expect(inside(page, '.tags .add')).toHaveCount(1);
});

// ---- Turning the phone, and unfolding it

const UPRIGHT = { width: 390, height: 844 }, SIDE = { width: 915, height: 412 };
/** The demo has no vault, so the key it shows is made up here. */
const withKey = (page: Page) => page.addInitScript(() => {
  globalThis.Worker = class extends Worker {
    private hear?: (e: unknown) => void;
    override addEventListener(kind: string, f: EventListenerOrEventListenerObject) { if (kind === 'message') this.hear = f as (e: unknown) => void; super.addEventListener(kind, f); }
    override postMessage(m: { k: string; n: number; s?: { step: string } }) {
      if (m.k === 'keys' && m.s?.step === 'paper') this.hear!({ data: { k: 'back', n: m.n, out: { ok: true, paper: 'AAAA-BBBB-CCCC-DDDD-EEEE-FFFF-GGGG-HHHH' } } }); else super.postMessage(m);
    }
  } as typeof Worker;
});
test('the key on paper, shown once, stays when the phone is turned', async ({ page, look }) => {
  on(look, 'light');
  await withKey(page);
  await open(page, '#/recovery');
  await page.getByRole('button', { name: 'Show my key' }).click();
  await expect(page.locator('[data-paper]')).toContainText('BBBB');
  for (const size of [SIDE, UPRIGHT]) {
    await page.setViewportSize(size);
    await expect(page.locator('.day-side')).toHaveCount(size === SIDE ? 1 : 0);
    await expect(page.locator('[data-paper]')).toContainText('HHHH');
  }
});

test('words that are being typed stay, with the place in them, when the phone is turned', async ({ page, look }) => {
  on(look, 'light');
  await open(page, '#/note/places');
  await inside(page, 'button').filter({ hasText: 'Change it' }).click();
  const note = page.getByRole('textbox', { name: 'The note' });
  const turn = async (box: Locator, words: string) => {
    for (const size of [SIDE, UPRIGHT]) {
      await page.setViewportSize(size);
      await expect(page.locator('.day-side')).toHaveCount(size === SIDE ? 1 : 0);
      await expect(box).toHaveValue(words);
      await expect(box).toBeFocused();
    }
  };
  await note.fill('Half a');
  await turn(note, 'Half a');
  await inside(page, 'button').filter({ hasText: 'Leave it' }).click();
  await bar(page).click();
  await bar(page).pressSequentially('Call the plu');
  await turn(bar(page), 'Call the plu');
});

test('on a laptop the bar comes first by keyboard, and on a phone the page does', async ({ page, look }) => {
  await open(page, '#/tasks');
  const first = await page.evaluate(() => !!(document.querySelector('.say')!.compareDocumentPosition(document.querySelector('main')!) & Node.DOCUMENT_POSITION_FOLLOWING));
  expect(first).toBe(look === 'laptop');
});

test('after the first thing is said on a laptop, the next one can be typed at once', async ({ page, look }) => {
  on(look, 'laptop');
  await page.goto('/');
  await emptyDay(page);
  await expect(page.locator('.day-side')).toBeVisible();
  await expect(bar(page)).toBeFocused();
});

// ---- The way back

test('back finds the link that was opened, and the page where it stood', async ({ page }) => {
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 560 });
  await open(page, '#/tasks');
  const link = inside(page, '.task-row a').last(), href = await link.getAttribute('href');
  await link.click();
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeFocused();
  await page.goBack();
  const again = inside(page, `a[href="${href}"]`);
  await expect(again).toBeFocused();
  await expect(again).toBeInViewport();
  // Someone who tapped it sees no ring; that is for the keyboard.
  expect(await again.evaluate((e) => e.matches(':focus-visible'))).toBe(false);
});

test('a day that was left at its top is found at its top', async ({ page, look }) => {
  on(look, 'light');
  await page.setViewportSize({ width: 390, height: 560 });
  await open(page);
  await expect.poll(() => top(page)).toBeGreaterThan(20);                    // it opens at now
  await page.evaluate(() => scrollTo(0, 0));
  await inside(page, '.day-row a').first().click();
  await expect(page.locator('.back-bar')).toBeVisible();
  await page.goBack();
  await expect(page.getByText('One review stands', { exact: false })).toBeVisible();
  await page.waitForTimeout(100);
  expect(await top(page)).toBe(0);
});

test('a page is found where it was left after a reload, also beside the day', async ({ page }) => {
  await open(page, '#/entries');
  await page.evaluate(() => scrollTo(0, 700));
  await page.waitForTimeout(100);
  const y = await top(page);
  expect(y).toBeGreaterThan(200);
  await page.reload();
  await filled(page);
  await expect.poll(() => top(page)).toBe(y);
});

test('back brings the lane that was opened into view', async ({ page, look }) => {
  on(look, 'light');
  const v = await demoEngine().once('track', { page: 'goals' }), one = v.groups[0].cards[0];
  await stands(page, 'track', { ...v, groups: [{ ...v.groups[0], cards: Array.from({ length: 7 }, (_, i) => ({ ...one, id: `l${i}`, name: `Line ${i}`, go: { to: 'line', id: `l${i}` } })) }] });
  await open(page, '#/track');
  const lane = page.locator('.lane', { hasText: 'Line 6' });
  await lane.getByRole('link').click();
  await expect(page.locator('.back-bar')).toBeVisible();
  await page.goBack();
  await expect(lane).toBeVisible();
  await expect.poll(async () => { const [a, b] = [await lane.boundingBox(), await page.locator('.lane-row').boundingBox()]; return a!.x >= b!.x - 1 && a!.x + a!.width <= b!.x + b!.width + 1; }).toBe(true);
});

// ---- The bar, the sheet and the keyboard

test('however tall the bar grows, the end of the page can be scrolled clear of it', async ({ page }) => {
  await open(page, '#/entries');
  await bar(page).fill('one\ntwo\nthree\nfour\nfive');
  const room = () => page.evaluate(() => { scrollTo(0, document.documentElement.scrollHeight); return document.querySelector('.say')!.getBoundingClientRect().top - document.querySelector('main .page-in')!.getBoundingClientRect().bottom; });
  expect((await page.locator('.say').boundingBox())!.height).toBeGreaterThan(130);
  await expect.poll(room).toBeGreaterThanOrEqual(0);
  // By keyboard, nothing stops behind the bar.
  await page.evaluate(() => scrollTo(0, 0));
  const last = inside(page, 'a').last();
  await last.focus();
  const [a, b] = [(await last.boundingBox())!, (await page.locator('.say').boundingBox())!];
  expect(a.y + a.height).toBeLessThanOrEqual(b.y);
});

test('the page does not grow while the sheet is open', async ({ page }) => {
  await open(page, '#/entries');
  const tall = () => page.evaluate(() => document.documentElement.scrollHeight), was = await tall();
  await bar(page).click();
  await expect(page.getByRole('heading', { name: 'You could say' })).toBeVisible();
  await page.waitForTimeout(100);
  expect(await tall()).toBe(was);
});

test('the page does not scroll away behind the open sheet', async ({ browser, look, browserName }) => {
  test.skip(look !== 'light' || browserName !== 'chromium', 'only Chromium can be given a finger that swipes');
  const context = await browser.newContext({ viewport: { width: 390, height: 620 }, hasTouch: true, isMobile: true, baseURL: SITE, locale: 'en-IN', timezoneId: 'Asia/Kolkata' }), page = await context.newPage();
  await open(page, '#/entries');
  const cdp = await context.newCDPSession(page);
  /** A finger that moves up by 150 px. */
  const swipe = async (x: number, y: number) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let d = 10; d <= 150; d += 10) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - d }] }); await page.waitForTimeout(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(300);
  };
  await swipe(190, 400);
  const y = await top(page);
  expect(y).toBeGreaterThan(50);                                              // the finger does scroll the page
  await bar(page).tap();
  await expect(page.getByRole('heading', { name: 'You could say' })).toBeVisible();
  const sheet = (await page.locator('.sheet').boundingBox())!;
  await swipe(190, sheet.y - 10);                                             // over the page
  await swipe(190, sheet.y + sheet.height - 20);                              // in the sheet, twice: to its end and then on
  await swipe(190, sheet.y + sheet.height - 20);
  expect(await top(page)).toBe(y);
  await context.close();
});

test('a field on the page stands above the bar when the keyboard comes', async ({ page, look }) => {
  on(look, 'light');
  await page.addInitScript(() => { Object.defineProperty(window, 'visualViewport', { value: Object.assign(new EventTarget(), { height: 844, offsetTop: 0, scale: 1 }) }); });
  await open(page, '#/sealed');
  const field = page.getByRole('textbox', { name: 'Type it here' }).or(page.locator('.to-lock input'));
  await field.first().focus();
  await page.evaluate(() => { Object.assign(window.visualViewport!, { height: 480 }); window.visualViewport!.dispatchEvent(new Event('resize')); });
  await expect.poll(async () => { const [a, b] = [(await field.first().boundingBox())!, (await page.locator('.say').boundingBox())!]; return a.y > 0 && a.y + a.height <= b.y; }).toBe(true);
});

/** The rule for the iPhone is behind a condition that no browser here fulfils. So it is taken out of the condition, in its own place, and then looked at. */
test('on an iPhone every field has words of 16 px, so that Safari does not enlarge the page', async ({ page, look }) => {
  on(look, 'light');
  for (const [at, act] of [['#/sealed'], ['#/notes/tag:memory'], ['#/task/flights', 'Move'], ['#/note/places', 'Change it']]) {
    await open(page, at);
    if (act) await inside(page, 'button').filter({ hasText: act }).first().click();
    const found = await page.evaluate(() => {
      let n = 0;
      for (const sheet of document.styleSheets) for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
        const rule = sheet.cssRules[i];
        if (rule instanceof CSSSupportsRule && rule.conditionText.includes('-webkit-touch-callout')) { for (const r of [...rule.cssRules].reverse()) sheet.insertRule(r.cssText, i + 1); n++; }
      }
      return { n, small: [...document.querySelectorAll('input:not([type=checkbox], [type=radio], [type=file]), textarea, select')].filter((e) => Number.parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.outerHTML.slice(0, 80)) };
    });
    expect(found.n).toBeGreaterThan(0);
    expect(found.small).toEqual([]);
  }
});

// ---- Little room

for (const [width, size] of [[360, 100], [360, 115], [320, 100], [320, 115]]) {
  test(`at ${width} px and text at ${size}% everything in the top bar is on the screen`, async ({ page, look }) => {
    on(look, 'light');
    await page.setViewportSize({ width, height: 740 });
    await page.addInitScript((s) => { new MutationObserver((_, o) => { if (document.documentElement) { o.disconnect(); document.documentElement.style.fontSize = `${s}%`; } }).observe(document, { childList: true }); }, size);
    for (const at of ['', '#/tasks', '#/track', '#/notes']) {
      await open(page, at);
      expect(await page.evaluate(() => [...document.querySelectorAll('.top-bar a, .top-bar a span')].filter((e) => { const b = e.getBoundingClientRect(); return b.right > innerWidth || b.left < 0; }).map((e) => (e as HTMLElement).className || e.textContent)), at).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), at).toBeLessThanOrEqual(width);
    }
  });
}

test('in a window that is enlarged to 400%, the bars leave room for the day, and the sheet can be read', async ({ page, look }) => {
  on(look, 'laptop');
  for (const size of [{ width: 455, height: 256 }, { width: 342, height: 160 }]) {
    await page.setViewportSize(size);
    await open(page);
    await page.evaluate(() => scrollTo(0, 400));
    const free = await page.evaluate(() => { const under = document.querySelector('.say')!.getBoundingClientRect().top; return under - Math.max(0, ...[...document.querySelectorAll('.top-bar, main .date')].map((e) => e.getBoundingClientRect().bottom)); });
    expect(free, `${size.height} high`).toBeGreaterThan(size.height * 0.55);
    await bar(page).click();
    const sheet = (await page.locator('.sheet').boundingBox())!;
    expect(sheet.y).toBeGreaterThanOrEqual(0);
    expect(sheet.height).toBeGreaterThanOrEqual(90);
    await page.goBack();
  }
});

// ---- What a finger and a mouse can do

test('in the week, a tap anywhere on a day opens it', async ({ page, look }) => {
  on(look, 'light');
  await open(page, '#/week/2026-12-17');
  const friday = (await page.locator('.day-column ul').nth(4).boundingBox())!;
  await page.touchscreen.tap(friday.x + friday.width / 2, friday.y + friday.height / 2);
  await expect(page).toHaveURL(/#\/day\/2026-12-18$/);
});

/** A task of ten minutes on Friday, too short for its own name. */
const withShort = async (page: Page) => {
  const v = await demoEngine().once('week', { day: '2026-12-17' });
  await stands(page, 'week', { ...v, days: v.days.map((d) => (d.day === '2026-12-18' ? { ...d, blocks: [...d.blocks, { ...d.blocks.find((b) => b.kind === 'planned')!, id: 'electricity', name: 'Pay the electricity bill', at: 900, minutes: 10, go: { to: 'task', id: 'electricity' } }] } : d)) });
};
test('on a laptop a block too short for its name can be opened, and shows that it has the focus', async ({ page, look }) => {
  on(look, 'laptop');
  await withShort(page);
  await open(page);
  const block = page.locator('.block', { hasText: 'Pay the electricity bill' }), link = block.getByRole('link');
  await link.focus();                                                        // nothing was clicked before, so this counts as the keyboard's
  await expect(block).toHaveCSS('outline-style', 'solid');
  const box = (await block.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page).toHaveURL(/#\/task\/electricity$/);
});

test('whatever can be pressed shows it, and what opens nothing does not', async ({ page, look }) => {
  const tint = async (e: Locator, part?: string) => {
    await e.scrollIntoViewIfNeeded();
    await e.hover();
    await page.mouse.down();
    return e.evaluate((x, p) => getComputedStyle(x, p).backgroundImage, part).finally(async () => { await page.mouse.move(2, 2); await page.mouse.up(); });
  };
  const presses = async (at: string, ...what: [string, string?][]) => {
    await open(page, at);
    for (const [sel, part] of what) await expect.poll(() => tint(page.locator(sel).first(), part), `${at} ${sel}`).toContain('gradient');
  };
  await presses('', ['.words .bell'], ['.words .four a:not([aria-current])'], ['.words .initial'], ['.speak']);
  await presses('#/track', ['.lane figcaption a', '::after'], ['.sub-words a:not([aria-current])']);
  await presses('#/note/places', ['.chip'], ['a.link-card'], ['.back-bar button']);
  await presses('#/tasks', ['main a.row-in'], ['.group-head a', '::after']);
  await presses('#/person/amma', ['main a.row-in']);
  await open(page, '#/sealed');
  expect(await tint(page.locator('div.row-in').first())).toBe('none');
  if (look !== 'light') return;
  await bar(page).click();
  await page.mouse.move(100, 100);
  await page.mouse.down();
  expect(await page.locator('.scrim').evaluate((e) => getComputedStyle(e).backgroundImage)).toBe('none');
  await page.mouse.up();
});

test('an unfolded phone is not told to drag, and its rows are as tall as a finger needs', async ({ browser, page, look, browserName }) => {
  test.skip(look !== 'laptop' || browserName !== 'chromium', 'only Chromium plays a finger in place of the mouse');
  await open(page);
  await expect(page.getByText('Drag a block to move it', { exact: false })).toBeVisible();   // with a mouse it is told
  const context = await browser.newContext({ viewport: { width: 1000, height: 800 }, hasTouch: true, isMobile: true, baseURL: SITE, locale: 'en-IN', timezoneId: 'Asia/Kolkata' }), unfolded = await context.newPage();
  await open(unfolded);
  expect(await unfolded.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
  await expect(unfolded.locator('.timetable')).toBeVisible();
  await expect(unfolded.getByText('Drag a block to move it', { exact: false })).toHaveCount(0);
  const low = (sel: string) => unfolded.locator(sel).evaluateAll((all) => Math.min(...all.map((e) => e.getBoundingClientRect().height)));
  expect(await low('.day-side a.row-in')).toBeGreaterThanOrEqual(44);
  await goes(unfolded, '#/tasks');
  expect(await low('.sub-words a')).toBeGreaterThanOrEqual(48);
  expect(await low('.ring input')).toBeGreaterThanOrEqual(48);
  await context.close();
});

// ---- High contrast

test('in high contrast the drawings, what is chosen and the focus can still be seen', async ({ page, look, browserName }, info) => {
  test.skip(browserName !== 'chromium', 'no other browser here has it');
  await page.emulateMedia({ forcedColors: 'active' });
  const ground = (sel: string) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).backgroundColor);
  const picture = (name: string) => page.screenshot({ path: `pictures/${info.project.name}/Contrast${name}.png` });
  await open(page);
  const paper = await ground('body');
  for (const sel of ['.now i', ...(look === 'light' ? ['.part-sleep'] : ['.week-now'])]) expect(await ground(sel), sel).not.toBe(paper);
  await picture('Day');
  await page.keyboard.press('/');
  if (look === 'light') { await bar(page).focus(); await page.keyboard.press('Shift'); }
  await expect(bar(page)).toBeFocused();
  expect(await bar(page).evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid');
  await open(page, '#/track');
  for (const sel of ['.lane-now', '.dot']) expect(await ground(sel), sel).not.toBe(paper);
  expect(await page.locator('.lane-box').first().evaluate((e) => getComputedStyle(e).borderTopColor)).toBe(paper);   // a border that only makes room stays unseen
  await picture('Track');
  await open(page, '#/track/time');
  for (const sel of ['.today-strip .is-deep', '.today-now', '.of-deep .six i']) expect(await ground(sel), sel).not.toBe(paper);
  await picture('Time');
  await open(page, '#/track/time/week');
  expect(await ground('.bar b')).not.toBe(paper);
  await open(page, '#/note/places');
  expect(await ground('main .chip.on')).not.toBe(paper);
  await open(page, '#/notes/tag:memory');
  await page.getByRole('searchbox').focus();
  expect(await page.locator('.find-box').evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid');
});

// ---- What the page review found

test('going on by Tab closes the examples, and Shift and Tab come back to the bar', async ({ page, look, browserName }) => {
  test.skip(look !== 'laptop' || browserName !== 'chromium', 'this WebKit leaves links out of the Tab order, as Safari does by itself');
  await open(page, '#/task/flights'); await page.keyboard.press('Tab');
  await expect(page.locator('.sheet')).toBeVisible();
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');              // the microphone, then the page
  await expect(page.locator('.sheet')).toHaveCount(0);
  expect(await page.evaluate(() => !!document.activeElement?.closest('.laptop'))).toBe(true);
  expect(page.url()).toContain('#/task/flights');
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab');
  await expect(page.locator('.say textarea')).toBeFocused();
});

test('by keyboard the page behind the examples can be read, and under a finger the first Tab opens the way to it', async ({ page, look, browserName }) => {
  test.skip((look !== 'light' && look !== 'laptop') || browserName !== 'chromium', 'as above');
  const dim = () => page.evaluate(() => ({ out: !!document.querySelector('[inert] main'), faint: [...document.querySelectorAll('main .page-in > *')].some((e) => Number(getComputedStyle(e).opacity) < 1) }));
  await open(page, '#/task/flights'); await page.locator('.say textarea').click(); await expect(page.locator('.sheet')).toBeVisible();
  expect(await dim(), 'pressed: as drawn').toEqual({ out: true, faint: true });
  await page.keyboard.press(look === 'laptop' ? 'Tab' : 'Shift+Tab'); expect(await dim(), 'after the first Tab').toEqual({ out: false, faint: false });
  for (let i = 0; i < 12 && await page.locator('.sheet').count(); i++) await page.keyboard.press(look === 'laptop' ? 'Tab' : 'Shift+Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('.laptop, .phone')), 'the focus is on the page').toBe(true);
});

test('names in the week are whole lines, and one that does not fit says so', async ({ page, look }) => {
  test.skip(look !== 'light' && look !== 'narrow' && look !== 'laptop');
  await open(page, look === 'laptop' ? '' : '#/week/2026-12-17'); await expect(page.locator('.block-name').first()).toBeVisible();
  const cut = await page.locator('.block-name').evaluateAll((all) => all.flatMap((e) => {
    const line = Number.parseFloat(getComputedStyle(e).lineHeight), own = e.getBoundingClientRect(), block = e.closest('.block')!.getBoundingClientRect(), lines = own.height / line;
    return Math.abs(lines - Math.round(lines)) > 0.05 || lines < 0.9 || own.bottom > block.bottom + 0.5 || getComputedStyle(e).textOverflow !== 'ellipsis' ? [`${e.textContent}: ${lines.toFixed(2)} lines, ${Math.round(own.bottom - block.bottom)} below`] : [];
  }));
  expect(cut).toEqual([]);
});

test('leaving what did not fit is said on the page, with an Undo that brings the choice back', async ({ page, look }) => {
  test.skip(look !== 'light');
  await open(page); await say(page, 'Plan my week.');
  const choice = page.locator('main .card', { has: page.locator('.futures') });
  await choice.getByRole('button', { name: 'Leave it for now' }).click();
  await expect(choice).toHaveCount(0); await expect(page.getByText('It has no day for now.', { exact: false }).and(page.locator('main *'))).toBeVisible();
  await page.locator('main .card').getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(choice).toHaveCount(1);
});

test('every night of the week that was measured says how long it was, the short one too', async ({ page, look }) => {
  test.skip(look === 'large' || look === 'zoomed');
  await open(page, look === 'laptop' ? '' : '#/week/2026-12-17');
  await expect(page.locator('.block.sleep.first > span[aria-hidden]')).toHaveText(['7h 10', '7h 30', '6h 40', '7h 20']);
  expect(await page.locator('.block.sleep.first').evaluateAll((all) => all.filter((b) => { const w = b.querySelector('span')!.getBoundingClientRect(), o = b.getBoundingClientRect(); return w.top < o.top - 0.5 || w.bottom > o.bottom + 0.5; }).length)).toBe(0);
});

test('in the week what is there every day steps back, and what belongs to one day has its fill', async ({ page, look }) => {
  test.skip(look !== 'light' && look !== 'dark' && look !== 'laptop');
  await open(page, look === 'laptop' ? '' : '#/week/2026-12-17'); await expect(page.locator('.block.daily').first()).toBeVisible();
  const seen = await page.locator('.day-column').evaluateAll((days) => days.flatMap((d) => [...d.querySelectorAll<HTMLElement>('.block:not(.sleep, .sleepAhead)')].map((b) => ({ day: d.querySelector('h2 .hidden')!.textContent!.slice(0, 3), name: (b.querySelector('.name, a') ?? [...b.children].find((x) => !/^\d|^, /.test(x.textContent!)))!.textContent!, written: !!b.querySelector('.block-name'), filled: getComputedStyle(b).backgroundColor !== getComputedStyle(b.parentElement!).backgroundColor || getComputedStyle(b).color !== getComputedStyle(document.querySelector('.block.daily')!).color, edge: getComputedStyle(b).borderTopColor !== 'rgba(0, 0, 0, 0)' }))));
  // Today's own ground is as light as a block, so there it is the words that are grey or dark.
  expect(seen.filter((b) => b.name === 'Wind down').map((b) => b.filled)).not.toContain(true);
  expect(seen.filter((b) => b.name === 'Dinner').map((b) => [b.day, b.filled])).toEqual([['Thu', false], ['Fri', true], ['Sat', false], ['Sun', false]]);   // on Fridays it is later, after guitar
  expect(seen.filter((b) => !['Wind down', 'Dinner'].includes(b.name)).filter((b) => !b.filled)).toEqual([]);
  expect(seen.filter((b) => !b.filled && !b.edge)).toEqual([]);
  expect([...new Set(seen.filter((b) => !b.filled).map((b) => b.written))]).toEqual([look === 'laptop']);   // on a phone the outline alone, and never "Win…"
});

// ---- What the walk beside the drawings found

test('on a laptop how a day closed is told once, beside the day that stands at the left', async ({ page, look }) => {
  test.skip(look !== 'laptop' && look !== 'light');
  await page.goto('/?demo=2026-12-18T07:10#/night/2026-12-17'); await expect(page.getByRole('heading', { name: 'Thursday, closed' })).toBeVisible(); await filled(page);
  await expect(page.getByText('Friday 18 December', { exact: true })).toHaveCount(1); await expect(page.getByText('Sleep last night · no data')).toHaveCount(1);
  await expect(page.locator('main h1')).toHaveCount(1);
});

test('on a laptop small lines begin where the words above them begin, and no line of Vidura touches a card', async ({ page, look }) => {
  test.skip(look !== 'laptop');
  const wrong: string[] = [];
  for (const at of ['#/sealed', '#/leaves', '#/person/amma', '#/card', '#/reads', '#/recovery', '#/entries', '#/goal/goa', '#/goal/home', '#/note/garden']) {
    await open(page, at);
    wrong.push(...await page.evaluate((at) => {
      const text = (e: Element) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }, out: string[] = [], main = document.querySelector('main')!, lead = main.querySelector('.title h1, .voice');
      for (const f of main.querySelectorAll('.foot')) if (lead && Math.abs(text(f).left - text(lead).left) > 1) out.push(`${at} ${f.textContent!.slice(0, 30)}: ${Math.round(text(f).left - text(lead).left)}`);
      for (const l of main.querySelectorAll('.line')) { const next = l.nextElementSibling?.querySelector('.card, .chart, a, p') ?? l.nextElementSibling; if (next && next.getBoundingClientRect().top - l.querySelector('.voice')!.getBoundingClientRect().bottom < 6) out.push(`${at} touches: ${l.textContent!.slice(0, 30)}`); }
      return out;
    }, at));
  }
  expect(wrong).toEqual([]);
});

test('whatever shows words is called by them, so that a voice can press it', async ({ page, look }) => {
  test.skip(look !== 'light' && look !== 'laptop'); const wrong: string[] = [];
  const look_ = async (at: string) => wrong.push(...await page.evaluate((at) => [...document.querySelectorAll<HTMLElement>('a, button, input, textarea, select')].flatMap((e) => {
    const name = e.getAttribute('aria-label'); if (!name || !e.checkVisibility()) return [];
    const seen = ('placeholder' in e ? (e as HTMLInputElement).placeholder : [...e.childNodes].filter((n) => !(n instanceof Element && n.matches('.hidden, svg, [aria-hidden]'))).map((n) => n.textContent).join('')).trim().replace(/\s+/g, ' ');
    return !/\p{L}{2,}/u.test(seen) || name.toLowerCase().includes(seen.toLowerCase()) ? [] : [`${at} shows "${seen}" and is called "${name}"`];
  }), at));
  for (const at of ['', '#/week/2026-12-17', '#/tasks', '#/track', '#/notes', '#/note/places', '#/entries', '#/notes/tag:memory', '#/note/garden', '#/person/amma', '#/sealed', '#/reads', '#/you', '#/bell', '#/devices']) { await open(page, at); await look_(at || 'day'); }
  await page.goto('/?demo=new'); await page.getByRole('button', { name: 'By my name' }).click(); await look_('hello, by name'); await page.goto('/?demo=new#/'); await page.reload(); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await expect(page.getByText('People say things like')).toBeVisible(); await look_('the first words');
  expect(wrong).toEqual([]);
});
