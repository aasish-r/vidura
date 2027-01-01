// What the page reviewer tried to break, from outside: words, Undo, opening, and people who use the app differently.
import { test as base, expect, type Page, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
const usual = test.extend(usualWindow);
const on = (look: Look, which: Look) => test.skip(look !== which, 'about another size');
const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' });
const filled = (page: Page) => expect(page.locator('[aria-busy=true]')).toHaveCount(0, { timeout: 15_000 });
const open = async (page: Page, at = '') => { await page.goto(`/?demo${at}`); await expect(page.locator('main .page-in > :nth-child(2)').first()).toBeVisible(); await filled(page); };
const goes = async (page: Page, hash: string) => {
  await page.evaluate((h) => new Promise<void>((yes) => { addEventListener('popstate', () => requestAnimationFrame(() => requestAnimationFrame(() => yes())), { once: true }); location.hash = h; }), hash);
  await filled(page);
};
const tell = async (page: Page, words: string) => { await bar(page).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible(); };
const begun = async (page: Page) => { await page.goto('/'); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await tell(page, 'Buy a ladder by Friday'); };
const drawer = 300;                                                  // more than the drawer needs to put a sentence away

// ---- Words, in two windows

/** The new window has the records now, and the one behind it says so instead of showing its bar. */
const handedOver = (page: Page) => expect(page.getByText('Moving here from your other window.')).toBeVisible({ timeout: 15_000 });
/** Somebody looks at this window again, so it asks for them back. */
const front = async (page: Page) => { await page.bringToFront(); await page.evaluate(() => { dispatchEvent(new Event('focus')); }); await expect(bar(page)).toBeVisible({ timeout: 15_000 }); };

usual('half a sentence in one window outlives a sentence sent from another', async ({ page, context, look }) => {
  on(look, 'light');
  await begun(page);
  const other = await context.newPage(); await other.goto('/#/notes'); await expect(bar(other)).toBeVisible(); await handedOver(page);
  await front(page); await bar(page).fill('Ring the plumber about the'); await page.waitForTimeout(drawer);
  await front(other); await bar(other).fill('Buy milk'); await other.keyboard.press('Enter'); await expect(other.locator('.turn .said')).toHaveText('Buy milk'); await other.waitForTimeout(drawer);
  await front(page); await page.reload(); await expect(bar(page)).toBeVisible(); await page.waitForTimeout(drawer);
  await expect(bar(page)).toHaveValue('Ring the plumber about the');
});

usual('two half sentences in two windows are both there after the app was closed', async ({ page, context, look }) => {
  on(look, 'light');
  await begun(page);
  const other = await context.newPage(); await other.goto('/#/notes'); await expect(bar(other)).toBeVisible(); await handedOver(page);
  await front(page); await bar(page).fill('Ring the plumber'); await page.waitForTimeout(drawer); await front(other); await bar(other).fill('Ask Amma'); await other.waitForTimeout(drawer);
  const third = await context.newPage(); await page.close(); await other.close();
  await third.goto('/'); await expect(bar(third)).toHaveValue(/Ask Amma/); await expect(bar(third)).toHaveValue(/Ring the plumber/);
});

// ---- Words, while something is being saved

/** The engine takes a moment for one kind of command, as on a slow phone. */
const slowly = (page: Page, what: string, ms: number) => page.addInitScript(([what, ms]) => {
  globalThis.Worker = class extends Worker {
    override postMessage(m: { k: string; c?: { do: string } }) { if (m.k === 'run' && m.c?.do === what) setTimeout(() => super.postMessage(m), ms as number); else super.postMessage(m); }
  } as typeof Worker;
}, [what, ms] as const);
test('letters typed into a note while Save is at work are not thrown away', async ({ page, look }) => {
  on(look, 'light');
  await slowly(page, 'write', 400);
  await open(page, '#/note/rasam');
  await page.getByRole('button', { name: 'Change it' }).click();
  const note = page.getByRole('textbox', { name: 'The note' }); await page.keyboard.type(' Salt.');
  await page.getByRole('button', { name: 'Save', exact: true }).click(); await note.focus(); await page.keyboard.press('Control+End'); await page.keyboard.type(' Pepper.');
  await page.waitForTimeout(900);
  // Wherever they are, in the form or in the note, the person can see them.
  const seen = `${await page.locator('main').innerText()} ${await note.count() ? await note.inputValue() : ''}`;
  expect(seen).toContain('Salt.'); expect(seen).toContain('Pepper.');
});

// ---- Undo

for (const way of ['stays', 'goes back to an older answer'] as const) test(`Ctrl+Z takes back the newest change when somebody ${way}`, async ({ page, look }) => {
  on(look, 'laptop');
  await open(page); await tell(page, 'Lunch 400'); await expect(page.locator('.turn .voice')).toContainText('₹400');
  await goes(page, '#/tasks');
  const row = page.locator('main .task-row').filter({ has: page.locator('input:not(:checked)') }).first(), id = await row.locator('a').getAttribute('href');
  await row.locator('input').check(); await page.waitForTimeout(200);
  if (way !== 'stays') { await page.goBack(); await expect(page.locator('.turn .said')).toHaveText('Lunch 400'); await page.waitForTimeout(300); }
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  await page.keyboard.press('Control+z'); await page.waitForTimeout(400);
  await goes(page, '#/entries'); const lunch = await page.locator('main .entry', { hasText: 'Lunch' }).filter({ hasText: '400' }).count();
  await goes(page, '#/tasks'); const open_ = await page.locator(`main .task-row a[href="${id}"]`).count();
  expect({ lunch: lunch > 0, open: open_ > 0 }, 'the lunch stands and the tick is taken back').toEqual({ lunch: true, open: true });
});

test('the Undo of a block that was dragged is gone when another week is opened', async ({ page, look }) => {
  on(look, 'laptop');
  await open(page);
  // The other week was looked at before, so it is there at once. One that has to be fetched first would take the Undo away by itself, and prove nothing.
  // From one day to another: from the day as it is now the whole page is opened anew, and the Undo goes with it.
  await goes(page, '#/day/2026-12-18'); await expect(page.locator('main h1')).toContainText('14'); await goes(page, '#/day/2026-12-29'); await expect(page.locator('main h1')).not.toContainText('14'); await page.goBack(); await expect(page.locator('main h1')).toContainText('14');
  const box = (await page.locator('.block.movable', { hasText: 'Review' }).boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 10); await page.mouse.down(); await page.mouse.move(box.x + 20 + box.width, box.y + 10, { steps: 5 }); await page.mouse.up();
  await expect(page.locator('main').getByRole('button', { name: 'Undo' })).toBeVisible();
  await goes(page, '#/day/2026-12-29'); await expect(page.locator('main h1')).not.toContainText('14');
  await expect(page.locator('main').getByRole('button', { name: 'Undo' })).toHaveCount(0);
});

/** Opens everything on a page that opens in place, then goes to a second page of the same kind. It has to look as if it had been opened first. */
const KINDS: [string, string, string][] = [
  ['task', '#/task/flights', '#/task/electricity'], ['note', '#/note/places', '#/note/rasam'], ['memory', '#/note/garden', '#/note/address'], ['line', '#/line/deep', '#/line/fund'], ['goal', '#/goal/goa', '#/goal/home'],
  ['device', '#/device/laptop', '#/device/phone'], ['person', '#/person/amma', '#/person/asha'], ['memories', '#/notes/tag:memory', '#/notes/tag:work'], ['day', '#/day/2026-12-17', '#/day/2026-12-18'], ['week', '#/week/2026-12-17', '#/week/2026-12-24'], ['words', '#/words/2026-12-17', '#/words/2026-12-16'],
  ['entries', '#/entries', '#/entries/-/2026-11'], ['track', '#/track/body', '#/track/money'], ['tasks', '#/tasks/tag:work', '#/tasks'],
];
const shape = (page: Page) => page.locator('main').evaluate((m) => [...m.querySelectorAll('button, input, textarea, form, fieldset, details, h1, h2, .refused, .undone, .ways')].map((e) => `${e.tagName} ${e.getAttribute('aria-expanded') ?? ''}${(e as HTMLDetailsElement).open ? 'open' : ''} ${(e as HTMLInputElement).value ?? ''} ${(e.textContent ?? '').slice(0, 60)}`));
for (const [kind, a, b] of KINDS) test(`nothing opened on one page of a kind stands on the next: ${kind}`, async ({ page, context }) => {
  const fresh = await context.newPage(); await open(fresh, a); await goes(fresh, b); await fresh.waitForTimeout(200); const want = await shape(fresh); await fresh.close();
  await open(page, b); await goes(page, a);
  const skip = /^(Done|Delete|Send|Speak|Yes|Forget)|lost|Copy|Not now$/;        // What is deleted is gone on the next page as well, as what is done; that its line stays behind is in delete.spec.ts. "Not now" on the page of this device goes back, as "Not lost" does on another's
  for (let i = 0; i < 12; i++) {
    const all = page.locator('main button:visible:not(.back-bar button), main summary');
    if (i >= await all.count()) break;
    const one = all.nth(i), words = `${await one.getAttribute('aria-label') ?? ''}${await one.innerText()}`;
    if (skip.test(words) && words !== 'Forget it') continue;
    const at = page.url(); await one.click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(80);
    // Not with "back": the week before and the week after stand in the place of this one, and "back" would leave Vidura.
    if (page.url() !== at) await goes(page, a);
  }
  await goes(page, b); await page.waitForTimeout(200);
  expect(await shape(page)).toEqual(want);
});
