// The promises of the say bar and of "back", tested in a real browser.
import { test as base, expect, leaveApp, type Page, withEar } from './errors.ts';
import { SITE } from './port.ts';
import type { Look } from './playwright.config.ts';
import { say } from './screens.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look !== 'light' && look !== 'laptop', 'behaviour does not change with the look'));
/** The engine and the example never answer. What the page's own HTML asks for is the page itself, whatever the build has called it: `src/engine.ts`, its line to the engine, may be a file of its own. The engine is never among those, or nobody would see a page before it is there. */
const noEngine = async (page: Page) => {
  const own = await (await fetch(SITE)).text(); expect(own).toMatch(/assets\/index-/); expect(own).not.toMatch(/assets\/(worker|example)/);
  await page.route(/assets\/(worker|example|engine)/, (r) => (own.includes(new URL(r.request().url()).pathname.split('/').pop()!) ? r.fallback() : undefined));
};
const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' });

test('the frame is drawn while the engine is still on its way', async ({ page }) => {
  await noEngine(page);                 // never answers
  await page.goto('/?demo', { waitUntil: 'commit' });                   // the page never finishes loading, and must not need to
  await expect(bar(page)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Tasks' })).toBeVisible();
});

test('records that cannot be opened are said, with a way to try again', async ({ page }) => {
  await page.route(/assets\/(worker|example)/, (r) => r.abort());
  await page.goto('/?demo');
  await expect(page.getByRole('heading', { name: 'I could not open your records just now.', exact: false })).toBeVisible();
  await page.unrouteAll();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('One review stands', { exact: false })).toBeVisible();
});

test('a sentence is on the page at once, before anyone has read it', async ({ page }) => {
  await noEngine(page);                 // nobody ever reads it, so a sentence that waits for anything never comes
  await page.goto('/?demo', { waitUntil: 'commit' });
  await bar(page).fill('Lunch with the team, 400');
  await page.keyboard.press('Enter');
  await expect(page.locator('.turn .said')).toHaveText('Lunch with the team, 400');
  await expect(bar(page)).toHaveValue('');
});

test('nothing says that it is read in the first second, and after that one line does', async ({ page }) => {
  await noEngine(page);
  await page.addInitScript(() => { const at: Record<string, number> = {}; Object.assign(globalThis, { at }); new MutationObserver(() => { for (const k of ['said', 'reading']) if (document.querySelector(`.turn .${k}`)) at[k] ??= performance.now(); }).observe(document, { childList: true, subtree: true }); });
  await page.goto('/?demo', { waitUntil: 'commit' }); await bar(page).fill('Lunch with the team, 400'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .reading')).toHaveText('Reading that.');
  const { said, reading } = await page.evaluate(() => (globalThis as unknown as { at: Record<string, number> }).at); expect(reading - said).toBeGreaterThan(900);
});

test('a sentence sent before the records are open is answered in its place when they are', async ({ page }) => {
  await page.route(/assets\/(worker|example)/, async (r) => { await new Promise((yes) => setTimeout(yes, 2000)); await r.fallback(); });
  await page.goto('/?demo', { waitUntil: 'commit' });
  await bar(page).fill('Lunch with the team, 400');
  await page.keyboard.press('Enter');
  await expect(page.locator('.turn .said')).toHaveText('Lunch with the team, 400');
  await expect(page.locator('.turn .voice')).toHaveCount(0);         // nobody has read it yet
  await expect(page.locator('.turn .voice')).toContainText('₹400');
  await expect(page.locator('.turn .said')).toHaveText('Lunch with the team, 400');
});

/** How soon is written down here. What is promised is judged by speed/run.mjs, which knows how fast its machine is: on a busy one this was red for nothing. */
test('the first sentence is drawn, and then answered', async ({ page }, info) => {
  const words = 'Lunch with the team, 400', took: { there: number; frame: number }[] = [];
  // Only the first one after opening can be slow, so the page is opened afresh each time.
  for (let i = 0; i < 5; i++) {
    await leaveApp(page);
    await page.goto('/?demo');
    await expect(page.locator('.voice').first()).toBeVisible();
    await expect(page.locator('[aria-busy=true]')).toHaveCount(0);
    await bar(page).fill(words);
    took.push(await page.evaluate(async (words) => {
      const box = document.querySelector('textarea')!, t = performance.now(), said = () => document.querySelector('.turn .said')?.textContent === words;
      box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      // `there`: the words are on the page, which is our work. `frame`: the browser is ready to paint them.
      if (!said()) await new Promise<void>((yes) => { const o = new MutationObserver(() => { if (said()) { o.disconnect(); yes(); } }); o.observe(document.body, { childList: true, subtree: true, characterData: true }); });
      const there = Math.round(performance.now() - t);
      await new Promise((r) => requestAnimationFrame(r));
      return { there, frame: Math.round(performance.now() - t) };
    }, words));
  }
  console.log(`first sentence, ms until there/painted, ${info.project.name}: ${took.map((x) => `${x.there}/${x.frame}`).join(', ')}`);
  await expect(page.locator('.turn .voice')).toContainText('₹400');
});

test('a half-written sentence is there again after the app is closed', async ({ page, context }) => {
  await page.goto('/?demo');
  await bar(page).pressSequentially('Call the plumber on Sat');
  await page.waitForTimeout(100);
  const again = await context.newPage(); await page.close();   // the next window stands first, as below
  await again.goto('/?demo');
  await expect(bar(again)).toHaveValue('Call the plumber on Sat');
  await bar(again).fill('');
  await again.waitForTimeout(100);
  await again.reload();
  await expect(again.locator('.voice').first()).toBeVisible();
  await expect(bar(again)).toHaveValue('');
});

test('a sentence sent as the app closes is still delivered', async ({ page, context }) => {
  await noEngine(page);
  await page.goto('/?demo', { waitUntil: 'commit' });
  await bar(page).fill('Lunch with the team, 400');
  await page.keyboard.press('Enter');
  await expect(page.locator('.turn .said')).toBeVisible();
  const where = page.url();
  await page.waitForTimeout(100);
  const again = await context.newPage(); await page.close();   // an empty window stands first: WebKit sometimes hangs when its last one closes
  await again.goto(where);
  await expect(again.locator('.turn .said')).toHaveText('Lunch with the team, 400');
  await expect(again.locator('.turn .voice')).toContainText('₹400');
});

test('what is kept in the browser cannot be read as text', async ({ page }) => {
  await page.goto('/?demo');
  await bar(page).fill('a private sentence');
  await page.waitForTimeout(100);
  const kept = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((yes) => { const r = indexedDB.open('vidura-demo'); r.onsuccess = () => yes(r.result); });
    const store = db.transaction('kept').objectStore('kept');
    const get = <T>(k: string) => new Promise<T>((yes) => { const r = store.get(k); r.onsuccess = () => yes(r.result); });
    const [key, box] = await Promise.all([get<CryptoKey>('key'), (async () => {
      const names = await new Promise<string[]>((yes) => { const r = store.getAllKeys(); r.onsuccess = () => yes(r.result.map(String)); });     // each window has a place of its own
      return get<{ data: ArrayBuffer }>(names.find((n) => n.startsWith('draft'))!);
    })()]);
    return { extractable: key.extractable, text: new TextDecoder().decode(box.data), storage: JSON.stringify({ ...localStorage, ...sessionStorage }) };
  });
  expect(kept.extractable).toBe(false);
  expect(kept.text + kept.storage).not.toContain('private');
});

test('back goes back, and finds the page where it was left', async ({ page, look }) => {
  test.skip(look === 'laptop');
  await page.goto('/?demo');
  await page.getByRole('button', { name: '3 days' }).click();
  await page.getByText('Next week').scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  const y = await page.evaluate(() => scrollY);
  expect(y).toBeGreaterThan(50);
  await page.getByRole('link', { name: 'Timetable' }).click();
  await expect(page.locator('.timetable')).toBeVisible();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.goBack();
  await expect(page.getByText('Next week')).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
  await page.goForward();
  await expect(page.locator('.timetable')).toBeVisible();
});

test('the back button closes the open say bar and stays on the page', async ({ page }) => {
  await page.goto('/?demo#/tasks/tag:work');
  await expect(page.getByText('Q4 plan', { exact: true }).first()).toBeVisible();
  await bar(page).click();
  await expect(page.getByRole('heading', { name: 'You could say' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'You could say' })).toBeHidden();
  expect(page.url()).toContain('#/tasks/tag:work');
});

test('an example fills the bar and sends nothing', async ({ page }) => {
  await page.goto('/?demo');
  await bar(page).click();
  await page.getByRole('button', { name: 'What now?' }).click();
  await expect(bar(page)).toHaveValue('What now?');
  await expect(bar(page)).toBeFocused();
  await expect(page.locator('.turn .said')).toHaveCount(0);
});

test('one answer follows another, and back leads to where the talk began', async ({ page }) => {
  await page.goto('/?demo#/tasks/tag:work');
  for (const words of ['What now?', 'Lunch with the team, 400']) {
    await bar(page).click();
    await bar(page).fill(words);
    await page.keyboard.press('Enter');
    await expect(page.locator('.turn .said')).toHaveText(words);
    await expect(page.locator('.turn .voice')).toBeVisible();
  }
  await page.getByRole('navigation', { name: 'Back' }).getByRole('button').click();
  await expect(page.getByText('Present to the team')).toBeVisible();
});

test('the bar sits exactly on the keyboard', async ({ page, look }) => {
  test.skip(look === 'laptop');
  // No desktop browser has a phone's keyboard, so its effect is played: the seen part shrinks and the page does not.
  await page.addInitScript(() => {
    const seen = Object.assign(new EventTarget(), { height: 844, offsetTop: 0, scale: 1 });
    Object.defineProperty(window, 'visualViewport', { value: seen });
  });
  await page.goto('/?demo');
  await bar(page).click();
  const bottom = () => page.locator('.say').evaluate((e) => e.getBoundingClientRect().bottom);
  for (const height of [844, 510, 470, 844]) {
    await page.evaluate((h) => { Object.assign(window.visualViewport!, { height: h }); window.visualViewport!.dispatchEvent(new Event('resize')); }, height);
    expect(await bottom()).toBe(height);
  }
});

test('a tick is on the page before the engine has answered, and goes away again if the engine says no', async ({ page }) => {
  // The tick reaches the engine a second late, and names a task that is not there.
  await page.addInitScript(() => { const post = Worker.prototype.postMessage as (this: Worker, m: unknown) => void; Worker.prototype.postMessage = function (this: Worker, m: { k?: string; c?: { do: string } }) { if (m.k === 'run' && m.c?.do === 'tick') setTimeout(() => post.call(this, { ...m, c: { do: 'tick', id: 'nothing', done: true } }), 1000); else post.call(this, m); } as typeof Worker.prototype.postMessage; });
  await page.goto('/?demo#/tasks'); const row = page.locator('.task-row', { hasText: 'Book the flights' }); await expect(row).toBeVisible();
  await row.getByRole('checkbox').click(); await expect(row).toHaveClass(/ticked/, { timeout: 500 }); await expect(row).not.toHaveClass(/ticked/); await expect(row.getByRole('checkbox')).not.toBeChecked();
});
test('ticking, choosing and undoing change the page', async ({ page }) => {
  await page.goto('/?demo#/bell');
  await page.getByRole('button', { name: 'Let it lapse' }).click();
  await expect(page.getByText('Vidura’s sealed guess was')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('sealed until you choose', { exact: false })).toBeVisible();
  await page.goto('/?demo#/tasks');
  await page.getByRole('checkbox', { name: 'Done: Book the flights' }).check();
  await expect(page.getByText('Fourteen of your own', { exact: false })).toBeVisible();   // the engine has counted again
  await expect(page.getByRole('checkbox', { name: 'Done: Book the flights' })).toBeChecked();   // and the row is still where it was
});

test('a paper that needs an answer waits in the bell, one question at a time', async ({ page }) => {
  // The engine's answer is put on the wire here: a bank statement whose account nobody has named yet.
  await page.addInitScript(() => {
    const paper = { id: 'paper:p1', title: 'Your statement for November is here.', futures: [] };
    const ask = (key: string, text: string, ...labels: string[]) => ({ ...paper, asks: { paper: 'p1', key, text, options: labels.map((label) => ({ key: label.toLowerCase(), label })) } });
    const steps = [ask('whose', 'Is the account ending 4417 yours?', 'Yes, mine', 'Not mine'), ask('days', 'Is the first line from 3 April or 4 March?', '3 April', '4 March')];
    const asked: string[] = [];
    Object.assign(globalThis, { asked });
    let bell: { n: number; out: { questions: unknown[] } } | undefined;
    globalThis.Worker = class extends Worker {
      private hear?: (e: MessageEvent) => void;
      override addEventListener(kind: string, f: EventListenerOrEventListenerObject) {
        if (kind !== 'message') { super.addEventListener(kind, f); return; }
        this.hear = f as (e: MessageEvent) => void;
        super.addEventListener('message', (e) => {
          const m = (e as MessageEvent).data;
          if (m.k === 'draw' && m.out?.questions) { bell = m; this.draw(); } else this.hear!(e as MessageEvent);
        });
      }
      private draw() { const next = steps[asked.length]; this.hear!({ data: { ...bell, out: { ...bell!.out, questions: next ? [next] : [] } } } as MessageEvent); }
      override postMessage(m: { k: string; n: number; c?: { do: string; key: string; option: string } }) {
        if (m.k !== 'run' || m.c?.do !== 'paper') { super.postMessage(m); return; }
        asked.push(`${m.c.key}: ${m.c.option}`);
        this.hear!({ data: { k: 'back', n: m.n, out: asked.length < steps.length ? { ok: true } : { ok: true, change: 'c1', line: '12 entries. All are new.' } } } as MessageEvent);
        this.draw();
      }
    } as typeof Worker;
  });
  await page.goto('/?demo#/bell');
  await expect(page.getByRole('heading', { name: 'Your statement for November is here.' })).toBeVisible();
  await expect(page.getByText('3 April')).toHaveCount(0);
  await page.screenshot({ path: `pictures/${test.info().project.name}/Paper.png` });
  await page.getByRole('button', { name: 'Yes, mine' }).click();
  await page.getByRole('button', { name: '4 March' }).click();
  await expect(page.locator('.question').getByText('12 entries. All are new.')).toBeVisible();
  await expect(page.locator('.question').getByRole('button', { name: 'Undo' })).toBeVisible();
  expect(await page.evaluate(() => (globalThis as unknown as { asked: string[] }).asked)).toEqual(['whose: yes, mine', 'days: 4 march']);
});

test('on its side, nothing shows beside the say bar', async ({ page, look }) => {
  test.skip(look === 'laptop');
  await page.setViewportSize({ width: 915, height: 412 });
  await page.goto('/?demo');
  await expect(page.locator('.day-row').first()).toBeVisible();
  await page.evaluate(() => document.documentElement.style.setProperty('--left', '48px'));   // the camera's room, which only a phone has
  await page.screenshot({ path: `pictures/${test.info().project.name}/Side.png` });
  const under = await page.evaluate(() => [4, innerWidth - 20].map((x) => !!document.elementFromPoint(x, innerHeight - 30)?.closest('.say')));
  expect(under).toEqual([true, true]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('turning the phone with a long sentence in the bar measures it anew, without a change inside its own measuring', async ({ page, look }) => {
  test.skip(look === 'laptop');
  const wrong: string[] = []; await page.exposeFunction('told', (m: string) => { wrong.push(m); });
  await page.addInitScript(() => addEventListener('error', (e) => { void (globalThis as unknown as { told: (m: string) => void }).told(e.message); }));
  await page.goto('/?demo'); await expect(page.locator('.day-row').first()).toBeVisible();
  await bar(page).fill('Call the plumber about the kitchen tap, and ask what a new one costs, and whether Saturday morning suits. '.repeat(2).trim());
  const high = () => bar(page).evaluate((t: HTMLTextAreaElement) => [t.offsetHeight, t.scrollHeight - t.clientHeight]);
  const upright = await high();
  for (let i = 0; i < 6; i++) {
    await page.setViewportSize({ width: 844, height: 390 }); await expect.poll(async () => (await high())[0]).toBeLessThan(upright[0]);
    await page.setViewportSize({ width: 390, height: 844 }); await expect.poll(high).toEqual(upright);
  }
  // The page ends above the bar as it is now.
  await expect.poll(() => page.evaluate(() => Math.abs(Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--say')) - document.querySelector<HTMLElement>('.say')!.offsetHeight))).toBeLessThan(2);
  expect(wrong).toEqual([]);
});

test('an address that leads nowhere opens the day', async ({ page }) => {
  const title = page.getByRole('main').getByRole('heading', { level: 1 });   // of the page itself, and not of the one that is leaving: on a laptop the day also stands beside every other one
  await page.goto('/?demo#/nowhere');
  await expect(page.getByText('One review stands', { exact: false })).toBeVisible();
  const day = (await title.textContent())!;
  await page.evaluate(() => { location.hash = '#/notes'; });               // away from the day first: else the old page would pass for the new one
  await expect(title).toHaveText('Notes');
  await page.evaluate(() => { location.hash = '#/note'; });                // a page that needs to know which one
  await expect(title).toHaveText(day);
});

test('the numbers to call can be read, and tapped', async ({ page }) => {
  await page.goto('/?demo');
  await bar(page).fill('I need to talk to someone');
  await page.keyboard.press('Enter');
  for (const number of ['14416', '112']) {
    const call = page.locator(`.care a[href="tel:${number}"]`);
    await expect(call).toBeVisible();
    await expect(call).toContainText(number);
  }
});

test('a phone set to the English of India that is somewhere else: whoever speaks of ending their life gets the line of that country, to tap, and its emergency number', async ({ browser, look }) => {
  test.skip(look !== 'light', 'the number has no look');
  for (const [timezoneId, numbers, known] of [['America/Chicago', ['988', '911'], true], ['Europe/London', ['116123', '999'], true], ['Europe/Madrid', ['024', '112'], true], ['Australia/Perth', ['131114', '000'], true], ['America/Mexico_City', ['911'], true], ['Europe/Oslo', ['112', '911', '999'], false]] as const) {
    const context = await browser.newContext({ baseURL: SITE, locale: 'en-IN', timezoneId }); await withEar(context, 'yes'); const there = await context.newPage(); await there.goto('/'); await there.getByRole('button', { name: 'Madam', exact: true }).click();
    await bar(there).fill('I want to die tonight'); await there.keyboard.press('Enter'); await expect(there.locator('.care a[href^="tel:"]').first()).toBeVisible();
    expect(await there.locator('.care li a[href^="tel:"]').evaluateAll((all) => all.map((x) => x.getAttribute('href'))), timezoneId).toEqual(numbers.map((n) => `tel:${n}`)); await expect(there.locator('.care li a').filter({ hasText: 'Emergency help' })).toHaveCount(known ? 1 : 0); if (known) await expect(there.locator('.care li a').last()).toContainText('For danger right now.'); await expect(there.getByText('If you are in danger right now, call your local emergency number.')).toHaveCount(known ? 0 : 1); await context.close();
  }
});

test('the laptop’s keys', async ({ page, look }) => {
  test.skip(look !== 'laptop');
  await page.goto('/?demo#/task/electricity');
  await expect(page.getByRole('heading', { name: 'Pay the electricity bill' })).toBeVisible();
  // To the page of tasks, where its goal is a word in the row on top, and the back button leads to the task again.
  await page.keyboard.press('Escape'); await expect(page).toHaveURL(/#\/tasks$/);
  await expect(page.getByRole('navigation', { name: 'Show' }).getByRole('link', { name: /^Goa trip/ })).toBeVisible(); await expect(page.locator('main .task-row').filter({ hasText: 'Pay the electricity bill' })).toBeVisible();
  await page.goBack(); await expect(page.getByRole('heading', { name: 'Pay the electricity bill' })).toBeVisible();
  // The same key on other pages: each leads to the one it belongs to.
  for (const [from, to] of [['goal/goa', /#\/track$/], ['haveOwe', /#\/track\/money$/], ['medicines', /#\/health$/], ['person/amma', /#\/notes\/tag%3Amemory$/], ['sealed', /#\/you$/], ['bell', /#\/$/]] as const) {
    await page.goto(`/?demo#/${from}`); await expect(page.locator('main').getByRole('heading').first()).toBeVisible(); await page.keyboard.press('Escape'); await expect(page).toHaveURL(to);
  }
  await page.keyboard.press('/');
  await expect(bar(page)).toBeFocused();
});

test('a block is moved by dragging on a laptop, and a click still opens it', async ({ page, look }) => {
  test.skip(look !== 'laptop');
  await page.goto('/?demo');
  const block = page.locator('.block.movable', { hasText: 'Review' }), day = page.locator('.day-side');
  await expect(day.getByText('Review: Q4 plan')).toBeVisible();
  const from = (await block.boundingBox())!;
  await page.mouse.move(from.x + 20, from.y + 10);
  await page.mouse.down();
  await page.mouse.move(from.x + 20 + from.width, from.y + 10, { steps: 5 });
  await page.mouse.up();
  await expect(day.getByText('Review: Q4 plan')).toBeHidden();       // tomorrow now
  expect(page.url()).not.toContain('task');
  await page.getByRole('main').getByRole('button', { name: 'Undo' }).click();
  await expect(day.getByText('Review: Q4 plan')).toBeVisible();
  await block.getByRole('link').click();
  await expect(page.getByRole('heading', { name: 'Review: Q4 plan' })).toBeVisible();
});

test('a task is moved by tapping, and moved back', async ({ page, look }) => {
  test.skip(look === 'laptop');
  await page.goto('/?demo#/task/flights');
  await page.getByRole('button', { name: 'Move', exact: true }).click();
  await page.getByLabel('Day').fill('2026-12-19');
  await page.getByLabel('Time').fill('10:00');
  await page.getByRole('button', { name: 'Move it' }).click();
  await expect(page.getByText('Saturday, 10:00')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('Saturday, 10:00')).toBeHidden();
});

test('a person’s own records open, are found again after leaving, and move to the window in front', async ({ page, context, look, browserName }) => {
  test.skip(look === 'laptop');
  const refused: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') refused.push(m.text()); });
  const first = page.getByRole('button', { name: 'By my name' });   // asked only when the records are open and there are none
  await page.goto('/');
  await expect(first).toBeVisible({ timeout: 15_000 });
  expect(refused).toEqual([]);
  await page.goto('/?demo');
  await expect(page.getByText('One review stands', { exact: false })).toBeVisible();
  await page.goto('/');
  await expect(first).toBeVisible({ timeout: 15_000 });
  // Playwright's WebKit runs as a private window, which has no place for files: the records then live in memory, one set for each window.
  // Two windows on one store are tested in packages/engine/e2e, with a WebKit that keeps its files.
  if (!(await page.evaluate(() => navigator.storage.getDirectory().then(() => true, () => false)))) { expect(browserName).toBe('webkit'); return; }
  // What is said is in the records, and is still there when they are opened again.
  await bar(page).fill('Lunch 400');
  await page.keyboard.press('Enter');
  await expect(page.locator('.turn .voice')).toContainText('₹400');
  await page.goto('/');
  await expect(page.locator('.day')).toBeVisible({ timeout: 15_000 });
  // A day begins at 04:00 when no waking is recorded (`dayOf` in the core): at half past midnight it is still the one before.
  const today = await page.evaluate(() => new Date(Date.now() - 4 * 36e5).toLocaleDateString('en-CA'));
  await page.goto(`/#/words/${today}`);
  await expect(page.getByText('Lunch 400')).toHaveCount(1);
  const other = await context.newPage();
  await other.goto('/');
  await expect(other.locator('.day')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Moving here from your other window.')).toBeVisible();
});

test('whoever moves something that touches somebody else by hand is told that nobody told them: in the week, and on the page of the thing', async ({ page, look }) => {
  test.skip(look !== 'laptop' && look !== 'light'); const words = 'Arjun has not been told; that part is yours.';
  // It stands there twice: once to be seen, and a moment later once for a screen reader. Both are wanted.
  const told = async () => { await expect(page.getByRole('main').getByText(words, { exact: true })).toBeVisible(); await expect(page.getByRole('status').filter({ hasText: words })).toHaveText(words); };
  if (look === 'laptop') {
    await page.goto('/?demo#/week'); const block = page.locator('.block.movable', { hasText: 'flats' }).first(); await block.scrollIntoViewIfNeeded(); const b = (await block.boundingBox())!;
    await page.mouse.move(b.x + 20, b.y + 10); await page.mouse.down(); await page.mouse.move(b.x + 20 + b.width, b.y + 10, { steps: 5 }); await page.mouse.up(); await told(); await expect(page.getByRole('main').getByRole('button', { name: 'Undo' })).toBeVisible(); return;
  }
  await page.goto('/?demo#/task/flats'); await page.getByRole('button', { name: 'Move', exact: true }).click(); await page.getByLabel('Day', { exact: true }).fill('2026-12-22'); await page.getByRole('button', { name: 'Move it' }).click();
  await told();
});

test('from an empty app: two of one name are both there with their hours, the answer says that the first stays, and a tick closes only its own', async ({ page }) => {
  await page.goto('/'); await say(page, 'Call Asha tomorrow at 5 pm'); await say(page, 'Call Asha tomorrow at 6 pm'); await expect(page.locator('.turn .voice')).toContainText(/^Call Asha, .+ at (?:18:00|6(?::00)? ?pm)\. The one \S+ \d{1,2}(?: \S+)? at (?:17:00|5(?::00)? ?pm) stays as well\./i);
  await page.goto('/#/tasks'); const both = page.getByRole('checkbox', { name: 'Done: Call Asha' }), main = page.getByRole('main'); await expect(both).toHaveCount(2); await expect(main).toContainText(/17:00|5(?::00)? ?pm/i); await expect(main).toContainText(/18:00|6(?::00)? ?pm/i);
  await both.first().click(); await expect(page.getByRole('checkbox', { name: 'Done: Call Asha', checked: false })).toHaveCount(1);
});
