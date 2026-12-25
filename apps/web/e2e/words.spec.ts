// Words are what a person trusts us with, and every press has an answer. Tested in a real browser.
import { test as base, expect, type Page, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { playShell, type Shell, wire } from './wire.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look !== 'light', 'behaviour does not change with the look'));
const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' });
const tell = async (page: Page, words: string) => { await bar(page).fill(words); await page.keyboard.press('Enter'); };
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** The one hidden line that a screen reader is told. */
const told = (page: Page) => page.locator('[aria-live]').first();
const shell = (page: Page, what: (s: Shell) => unknown) => page.evaluate(`(${what.toString()})(globalThis.shell)`);
const picture = (page: Page, name: string) => page.screenshot({ path: `pictures/${test.info().project.name}/${name}.png` });
/** Vidura on a phone, with records of its own that have begun. */
async function onPhone(page: Page) {
  const went = await wire(page); await playShell(page);
  await page.goto('/'); await button(page, 'Madam').click({ timeout: 15_000 }); await tell(page, 'Lunch 400'); await expect(page.locator('.turn .voice')).toContainText('₹400');
  await page.goto('/#/tasks'); await expect(bar(page)).toBeVisible();
  return went;
}

// ---- the say bar ----

test('words spoken, shared and tapped go under half a sentence, and the last words that were heard are sent with it, once', async ({ page }) => {
  const went = await onPhone(page);
  await bar(page).fill('Call the plumber');
  await shell(page, (s) => s.tile()); await expect(button(page, 'Stop listening')).toBeVisible();
  await expect.poll(() => shell(page, (s) => s.hear('on Saturday'))).toBe(true);
  await expect(bar(page)).toHaveValue('Call the plumber\non Saturday');
  await shell(page, (s) => s.share('s1', 'Flat 4B, second floor')); await expect(bar(page)).toHaveValue('Call the plumber\non Saturday\nFlat 4B, second floor');
  await expect(button(page, 'Send')).toBeVisible();                       // something else was put there, so it listens no more
  await shell(page, (s) => s.tile()); await expect(button(page, 'Stop listening')).toBeVisible();
  await expect.poll(() => shell(page, (s) => s.hear('ring'))).toBe(true); await shell(page, (s) => { s.last = 'twice'; });
  await bar(page).press('Enter');
  const whole = 'Call the plumber\non Saturday\nFlat 4B, second floor\nring twice';
  await expect(page.locator('.turn .said')).toHaveText(whole); await expect(bar(page)).toHaveValue('');
  await page.waitForTimeout(1200); await expect(bar(page)).toHaveValue('');   // nor does anything heard come back into the empty bar
  expect([...went.said.values()]).toEqual(['Lunch 400', whole]);
});

test('on the phone "Give me everything" goes where the person says, and what did not get there is said', async ({ page, browserName }) => {
  await onPhone(page); await tell(page, 'Give me everything'); const save = button(page, 'Save the page to read'), says = page.locator('.leaving .second');
  // Its own lock first. Closed, no sheet opens and nothing is saved. This WebKit is a private window: it has no place for keys, and nothing to ask.
  if (browserName !== 'webkit') { await shell(page, (s) => { s.own = 'no'; }); await save.click(); await expect(page.getByText('This needs your lock.').first()).toBeVisible(); expect(await shell(page, (s) => [Object.keys(s.saved).length, ...s.why])).toEqual([0, 'take']); await shell(page, (s) => { s.own = 'yes'; }); }
  await shell(page, (s) => { s.sheet = 'closed'; }); await save.click(); await page.waitForTimeout(300); await expect(says).toHaveCount(0); expect(await shell(page, (s) => Object.keys(s.saved))).toEqual([]);
  await shell(page, (s) => { s.sheet = 'full'; }); await save.click(); await expect(says).toHaveText('There is no room for it there. Nothing was saved.'); expect(await shell(page, (s) => Object.keys(s.saved))).toEqual([]);
  await shell(page, (s) => { s.sheet = 'saves'; }); await save.click(); await expect(says).toHaveText('Saved where you chose.');
  await button(page, 'Save the file for programs').click(); await expect.poll(() => shell(page, (s) => Object.keys(s.saved).length)).toBe(2);
  const all = await shell(page, (s) => s.saved) as Record<string, number>; expect(Object.keys(all).map((n) => n.split('.').pop()).sort()).toEqual(['html', 'json']); for (const n of Object.values(all)) expect(n).toBeGreaterThan(200);
});

test('a file that takes long says how far it is and can be stopped, and then nothing of it is there', async ({ page }) => {
  await onPhone(page); await tell(page, 'Give me everything'); const save = button(page, 'Save the page to read'), says = page.locator('.leaving .second');
  await shell(page, (s) => { s.sheet = 'slow'; }); await save.click(); await page.waitForTimeout(400); await expect(says, 'nothing for the first moment').toHaveCount(0);
  await expect(says).toHaveText('Saving. 0 of 1 MB.'); await expect(told(page)).toHaveText('Saving.'); await picture(page, 'Saving');
  await button(page, 'Stop').click(); await expect(says).toHaveText('Stopped. Nothing was saved.'); await expect(button(page, 'Stop')).toHaveCount(0); expect(await shell(page, (s) => Object.keys(s.saved))).toEqual([]);
  await shell(page, (s) => { s.sheet = 'saves'; }); await page.waitForTimeout(200); await save.click(); await expect(says).toHaveText('Saved where you chose.');
});

for (const says of ['added', 'no'] as const) test(`"Say it" is offered after the third sentence that was spoken, typed ones do not count, and the phone answers "${says}"`, async ({ page }) => {
  await onPhone(page); await page.evaluate((x) => { (globalThis as unknown as { shell: Shell }).shell.tileSays = x; }, says); const add = button(page, 'Add it');
  const speak = async (words: string) => { await shell(page, (s) => s.tile()); await expect.poll(() => page.evaluate((w) => (globalThis as unknown as { shell: Shell }).shell.hear(w), words)).toBe(true); await bar(page).press('Enter'); await expect(page.locator('.turn .said')).toHaveText(words); await expect(page.locator('.turn .voice')).toBeVisible(); };
  await tell(page, 'Buy tea'); await expect(page.locator('.turn .said')).toHaveText('Buy tea'); await tell(page, 'Buy rice'); await expect(page.locator('.turn .said')).toHaveText('Buy rice');
  await speak('Buy milk'); await speak('Buy bread'); await page.waitForTimeout(300); await expect(add).toHaveCount(0);
  await speak('Buy soap'); await expect(add).toBeVisible(); await picture(page, `Tile-${says}`); expect(await shell(page, (s) => s.tileAsked), 'the phone asks only after a yes to us').toBe(0);
  await add.click(); await expect(page.locator('.offer')).toHaveText(says === 'added' ? /^It is there\./ : /^Then not\./); expect(await shell(page, (s) => s.tileAsked)).toBe(1);
  await speak('Buy salt'); await page.waitForTimeout(300); await expect(add).toHaveCount(0);
});

for (const [says, line] of [['yes', 'Good. I will ring you.'], ['no', 'Then I will not ring. It waits in your day.']] as const) test(`leave to ring is asked under the first thing with an hour, and when the phone answers "${says}" that is what is said`, async ({ page }) => {
  await onPhone(page); await page.evaluate((x) => { (globalThis as unknown as { shell: Shell }).shell.ringSays = x; }, says);
  await tell(page, 'Remind me to take my BP tablet at 8 every night'); const offer = page.locator('.offer'); await expect(offer).toContainText('I need your phone'); await offer.getByRole('button', { name: 'Allow' }).click();
  await expect(offer).toHaveText(line);
});

test('typing while it listens is not written over by what is heard later', async ({ page }) => {
  await onPhone(page);
  await shell(page, (s) => s.tile()); await expect.poll(() => shell(page, (s) => s.hear('lunch with'))).toBe(true);
  await shell(page, (s) => { s.last = 'a shark'; });
  await bar(page).press('End'); await page.keyboard.type(' Asha'); await shell(page, (s) => s.late('lunch with a shark'));
  await page.waitForTimeout(150); await expect(bar(page)).toHaveValue('lunch with Asha');
});

/** Presses the bar in the same moment in which `when` has happened, sooner than the new page is painted, and types. */
const pressAfter = async (page: Page, when: 'popstate' | 'hashchange' | 'at once', how: string) => {
  await page.evaluate(([when, how]) => new Promise<void>((yes) => {
    const press = () => { document.querySelector<HTMLTextAreaElement>('.say textarea')!.focus(); requestAnimationFrame(() => setTimeout(yes, 100)); };
    if (when !== 'at once') addEventListener(when!, press, { once: true });
    if (how === 'scrim') document.querySelector<HTMLElement>('.scrim')!.click(); else location.hash = how!;
    if (when === 'at once') press();
  }), [when, how]);
  await page.keyboard.type('milk');
};
test('the bar that is pressed as the page changes keeps what is typed', async ({ page }) => {
  await page.goto('/?demo#/tasks'); await bar(page).click(); await expect(page.locator('.say.open')).toBeVisible();
  await pressAfter(page, 'hashchange', '#/notes');
  await expect(bar(page)).toHaveValue('milk'); await expect(bar(page)).toBeFocused(); await expect(page).toHaveURL(/notes$/);
});

test('the bar that is pressed as its sheet closes keeps what is typed, and Back still closes only the sheet', async ({ page }) => {
  await page.goto('/?demo#/tasks'); await page.evaluate(() => { location.hash = '#/notes'; }); await expect(page).toHaveURL(/notes$/);
  await bar(page).click(); await expect(page.locator('.say.open')).toBeVisible();
  await pressAfter(page, 'at once', 'scrim');
  await expect(bar(page)).toHaveValue('milk'); await expect(bar(page)).toBeFocused();
  await bar(page).fill(''); await expect(page.locator('.say.open')).toBeVisible();
  await page.goBack(); await expect(page.locator('.say.open')).toHaveCount(0); await expect(bar(page)).not.toBeFocused(); await expect(page).toHaveURL(/notes$/);
});

test('closing the sheet twice in a row leaves the page where it is', async ({ page }) => {
  await page.goto('/?demo#/tasks'); await page.evaluate(() => { location.hash = '#/notes'; }); await expect(page).toHaveURL(/notes$/);
  await bar(page).click(); await expect(page.locator('.say.open')).toBeVisible();
  await page.locator('.scrim').evaluate((s: HTMLElement) => { s.click(); s.click(); });
  await expect(page.locator('.say.open')).toHaveCount(0); await page.waitForTimeout(200); await expect(page).toHaveURL(/notes$/);
});

test('the next sentence that is begun while the last one still leaves keeps its bar', async ({ page }) => {
  const went = await onPhone(page);
  await shell(page, (s) => s.tile()); await expect.poll(() => shell(page, (s) => s.hear('Ring Amma'))).toBe(true);
  // Enter while it listens: the sentence goes once the last words are there, and its page comes then. The bar is pressed before that: both in one go, or on a quick machine it has left already.
  await bar(page).evaluate((t: HTMLTextAreaElement) => { t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); t.focus(); }); await expect(page).toHaveURL(/turn\//); await page.waitForTimeout(100);
  await page.keyboard.type('milk'); await expect(bar(page)).toHaveValue('milk'); expect([...went.said.values()]).toEqual(['Lunch 400', 'Ring Amma']);
  await bar(page).fill(''); await expect(page.locator('.say.open')).toBeVisible();
  await page.goBack(); await expect(page.locator('.say.open')).toHaveCount(0); await expect(page).toHaveURL(/turn\//);
});

test('an answer that opens a page leaves the bar to whoever writes in it', async ({ page }) => {
  await page.goto('/?demo#/tasks'); await expect(page.locator('.rows').first()).toBeVisible();
  await bar(page).fill('What do you know about me?');
  await bar(page).evaluate((t: HTMLTextAreaElement) => { t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); t.focus(); });
  await expect(page).toHaveURL(/known$/); await page.waitForTimeout(100);
  await page.keyboard.type('milk'); await expect(bar(page)).toHaveValue('milk');
  await bar(page).fill(''); await expect(page.locator('.say.open')).toBeVisible();
  await page.goBack(); await expect(page.locator('.say.open')).toHaveCount(0); await expect(page).toHaveURL(/known$/);
  await page.goBack(); await expect(page).toHaveURL(/tasks$/);
});

/** Always the same row of numbers for the same seed, so that a failure can be had again. */
const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
for (const seed of [1, 2, 3, 4, 5, 6]) {
  test(`whatever is done in whatever order, no word is gone that was not sent or taken out, and none is sent twice: ${seed}`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'this WebKit is a private window: its records are gone after a reload, and the first minute begins again');
    test.setTimeout(150_000);
    const went = await onPhone(page), roll = dice(seed), given = new Set<string>(), steps: string[] = []; let n = 0, gone = 0, heard = 0;
    const word = () => `w${++n}x`, one = <T>(of: readonly T[]) => of[Math.floor(roll() * of.length)];
    /** The app is closed only when the drawer has had its moment. A letter typed in the same instant is another matter. */
    const settled = async () => { await expect.poll(() => shell(page, (s) => s.waiting())).toBe(0); await page.waitForTimeout(150); };
    const often = ['type', 'type', 'type', 'speak', 'hear', 'hear', 'hear', 'hear', 'stop', 'share', 'example', 'example', 'send', 'send', 'takeOut', 'leave', 'leave', 'back', 'reload'] as const;
    const does: Record<(typeof often)[number], () => Promise<void>> = {
      async type() { const w = word(); await bar(page).focus(); await bar(page).evaluate((t: HTMLTextAreaElement) => t.setSelectionRange(t.value.length, t.value.length)); await page.keyboard.type(` ${w}`); given.add(w); },
      async speak() { await shell(page, (s) => s.tile()); await page.waitForTimeout(60); },
      async hear() { const w = word(); if (!await page.locator('.speak[aria-pressed=true]').count()) await does.speak(); if (await page.evaluate((w) => (globalThis as unknown as { shell: Shell }).shell.hear(w), w)) { given.add(w); heard++; } },
      async stop() { const b = button(page, 'Stop listening'); if (await b.isVisible()) await b.click({ timeout: 1000 }).catch(() => {}); },
      async share() { const w = word(); await page.evaluate((w) => (globalThis as unknown as { shell: Shell }).shell.share(w, `shared ${w}`), w); given.add(w); },
      async example() { await bar(page).focus(); const e = page.locator('.examples button, .sheet li button').first(); if (await e.isVisible()) await e.click({ timeout: 1000 }).catch(() => {}); },
      async send() { await bar(page).press('Enter'); },
      async takeOut() { const was = await bar(page).evaluate((t: HTMLTextAreaElement) => { const was = t.value; t.value = ''; t.dispatchEvent(new InputEvent('input', { bubbles: true })); return was; }); for (const w of was.match(/w\d+x/g) ?? []) given.delete(w); },
      async leave() { const to = one(['#/track', '#/notes', '#/tasks', '#/today', '#/you']); await page.evaluate((h) => { location.hash = h; }, to); gone++; },
      async back() { if (gone > 0) { gone--; await page.goBack(); } },
      async reload() { await settled(); await page.reload(); await expect(bar(page)).toBeVisible(); await page.waitForTimeout(roll() * 400); },
    };
    for (let i = 0; i < 45; i++) { const s = one(often); steps.push(s); await does[s](); if (roll() < 0.5) await page.waitForTimeout(roll() * 90); }
    await page.waitForTimeout(1300); await settled(); await page.reload(); await expect(bar(page)).toBeVisible();
    // Each word stands in exactly one place: in one sentence that was sent, or in the bar.
    const places = async () => { const all = [...went.said.values(), await bar(page).inputValue()]; return [...given].filter((w) => all.filter((x) => x.includes(w)).length !== 1).map((w) => `${w}: ${JSON.stringify(all.filter((x) => x.includes(w)))}`); };
    await expect.poll(places, { message: `lost or twice, after: ${steps.join(' ')}` }).toEqual([]);
    expect(given.size).toBeGreaterThan(5); expect(heard, 'and some of it was spoken').toBeGreaterThan(0);
  });
}

test('an example goes under half a sentence, and a sentence of a button’s own leaves the bar alone', async ({ page }) => {
  await page.goto('/?demo'); await tell(page, 'What can you do?');
  const tries = page.locator('.could button'); await expect(tries.first()).toBeVisible();
  await bar(page).fill('Ring Amma'); const first = (await tries.nth(0).innerText()).trim(), second = (await tries.nth(1).innerText()).trim();
  await tries.nth(0).click(); await expect(bar(page)).toHaveValue(`Ring Amma\n${first}`);
  await tries.nth(1).click(); await expect(bar(page)).toHaveValue(`Ring Amma\n${second}`);     // examples do not stack
  await bar(page).fill('Ring Amma about');
  await page.goto('/?demo#/you'); await expect(bar(page)).toHaveValue('Ring Amma about');
  await page.getByRole('main').getByText('Give me everything').click();
  await expect(page.locator('.turn .said')).toHaveText('Give me everything'); await expect(bar(page)).toHaveValue('Ring Amma about');
});

test('the caret stands after an example at once, and is not moved again under the hand', async ({ page }) => {
  await page.goto('/?demo'); await tell(page, 'What can you do?'); const tries = page.locator('.could button'); await expect(tries.first()).toBeVisible();
  const words = (await tries.first().innerText()).trim();
  await tries.first().click(); await page.keyboard.type(' too'); await expect(bar(page)).toHaveValue(`${words} too`);
  await bar(page).fill('');
  // Tapped, and all of it selected sooner than the next frame: what is typed then takes its place.
  await tries.first().evaluate((b: HTMLElement) => new Promise<void>((yes) => { b.click(); queueMicrotask(() => { document.querySelector<HTMLTextAreaElement>('.say textarea')!.select(); requestAnimationFrame(() => setTimeout(yes, 50)); }); }));
  await page.keyboard.type('milk'); await expect(bar(page)).toHaveValue('milk');
});

test('the Enter that accepts a word sends nothing', async ({ page }) => {
  await page.goto('/?demo'); await bar(page).fill('kal');
  // Safari's own order: the word is accepted first, and then Enter comes with the number 229. No test browser composes, so the key is played.
  const enter = (init: object) => bar(page).evaluate((t, init) => t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init })), init);
  expect(await enter({ keyCode: 229 }), 'and no new line comes of it').toBe(false); await enter({ isComposing: true });
  await expect(bar(page)).toHaveValue('kal'); await expect(page.locator('.turn')).toHaveCount(0);
  await enter({}); await expect(page.locator('.turn .said')).toHaveText('kal');
});

// ---- rewriting ----

const RASAM = '/?demo#/note/rasam', note = (page: Page) => page.getByRole('textbox', { name: 'The note' });
test('a note that is being rewritten is there after leaving and after the app was closed, and Leave it lets go of it', async ({ page, context }) => {
  await page.goto(RASAM); await button(page, 'Change it').click();
  await expect(note(page)).toBeFocused();
  const was = await note(page).inputValue(); await page.keyboard.type(' Three tomatoes.');
  await expect(note(page)).toHaveValue(`${was} Three tomatoes.`);          // the caret was at the end
  await picture(page, 'NoteChange');
  await page.evaluate(() => { location.hash = '#/notes'; }); await expect(page.getByRole('link', { name: 'Goa: places Asha mentioned', exact: false })).toBeVisible();
  await page.goBack(); await expect(note(page)).toHaveValue(`${was} Three tomatoes.`); await expect(note(page)).not.toBeFocused();
  await page.waitForTimeout(100);
  const again = await context.newPage(); await page.close(); await again.goto(RASAM);   // the next window stands first: WebKit sometimes hangs when its last one closes
  await expect(note(again)).toHaveValue(`${was} Three tomatoes.`);
  await button(again, 'Leave it').click(); await expect(button(again, 'Change it')).toBeFocused();
  await again.waitForTimeout(100); await again.reload(); await expect(button(again, 'Change it')).toBeVisible(); await expect(note(again)).toHaveCount(0);
  await button(again, 'Change it').click(); await expect(note(again)).toHaveValue(was);
});

test('a kept rewrite never saves over a newer note by itself, and goes when the note is forgotten', async ({ page, context }) => {
  await page.goto(RASAM); await button(page, 'Change it').click(); await page.keyboard.type(' Three tomatoes.'); await page.waitForTimeout(100); const newer = await context.newPage(); await page.close();
  // Another device has changed the note since.
  const went = await wire(newer, { views: { note: { title: 'Amma’s rasam', text: 'Tamarind first.', words: 'Amma’s rasam\n\nTamarind first.' } } }); await newer.goto(RASAM);
  await expect(note(newer)).toHaveValue(/Three tomatoes\.$/);
  await expect(newer.getByText('This was changed after you began.', { exact: false })).toBeVisible(); await expect(newer.getByText('Tamarind first.')).toBeVisible();
  await picture(newer, 'NoteNewer'); expect(went.ran).toEqual([]);
  await button(newer, 'Save').click(); await expect(note(newer)).toHaveCount(0); expect(went.ran).toEqual(['write']); await newer.waitForTimeout(100); await newer.close();
  // And here it was forgotten while a rewrite of it was kept.
  const more = await context.newPage(); await more.goto(RASAM); await button(more, 'Change it').click(); await more.keyboard.type(' Salt.'); await more.waitForTimeout(100); await more.close();
  const forgotten = await context.newPage(); await wire(forgotten, { views: { note: { title: '', words: '' } } }); await forgotten.goto('/?demo'); await expect(forgotten.locator('.voice').first()).toBeVisible(); await forgotten.waitForTimeout(500); await forgotten.close();
  const last = await context.newPage(); await last.goto(RASAM); await expect(button(last, 'Change it')).toBeVisible(); await expect(note(last)).toHaveCount(0);
});

test('Save without a change closes the form, and only spaces are not saved', async ({ page }) => {
  const went = await wire(page); await page.goto(RASAM); await button(page, 'Change it').click(); await button(page, 'Save').click();
  await expect(note(page)).toHaveCount(0); expect(went.ran).toEqual([]);
  await button(page, 'Change it').click(); await note(page).fill('  '); await button(page, 'Save').click();
  await expect(page.locator('form .refused')).toHaveText('There are no words to save.'); expect(went.ran).toEqual([]);
});

// ---- more windows than one ----

const usual = test.extend(usualWindow);
/** More than the drawer needs to put something away. */
const PUT_AWAY = 300;
usual('a window that is open keeps its half sentence to itself, and one that is loaded again has its own back', async ({ page, context }) => {
  await page.goto('/?demo'); await bar(page).fill('Ring the plumber'); await page.waitForTimeout(PUT_AWAY);
  const other = await context.newPage(); await other.goto('/?demo#/notes'); await expect(bar(other)).toBeVisible(); await other.waitForTimeout(800);
  await expect(bar(other)).toHaveValue(''); await bar(other).fill('Ask Amma'); await other.waitForTimeout(PUT_AWAY);
  for (let i = 0; i < 3; i++) { await other.reload(); await expect(bar(other)).toHaveValue('Ask Amma'); }
  await page.reload(); await expect(bar(page)).toHaveValue('Ring the plumber'); await page.waitForTimeout(800); await expect(bar(page)).toHaveValue('Ring the plumber');
  // The first is closed. The one that stays open is not disturbed in the middle of its own; the next that opens is given it.
  await page.close(); await other.waitForTimeout(PUT_AWAY); await expect(bar(other)).toHaveValue('Ask Amma');
  const third = await context.newPage(); await third.goto('/?demo'); await expect(bar(third)).toHaveValue('Ring the plumber');
});

usual('on the phone the page that comes in place of another waits for its words, however long that one takes to end', async ({ page, context }) => {
  // Android makes the screen anew, for a new text size. The new page may stand before the old one has ended. Here that takes longer than anybody would wait.
  await onPhone(page); await bar(page).fill('Ask Amma about the'); await page.waitForTimeout(300);
  const anew = await context.newPage(); await wire(anew); await playShell(anew); await anew.goto('/#/tasks'); await expect(bar(anew)).toBeVisible(); await anew.waitForTimeout(2500); await expect(bar(anew)).toHaveValue('');
  await anew.evaluate(() => { document.querySelector<HTMLTextAreaElement>('.say textarea')!.focus(); }); await bar(anew).fill('buy milk');
  await page.close(); await expect(bar(anew), 'the old words come above what was typed meanwhile').toHaveValue('Ask Amma about the\nbuy milk', { timeout: 5000 });
  await anew.reload(); await expect(bar(anew), 'and stand there once').toHaveValue('Ask Amma about the\nbuy milk', { timeout: 5000 });
});
for (const what of ['half a sentence', 'a sentence on its way'] as const) usual(`${what} that the page before writes late is taken over`, async ({ page, context }) => {
  // A slow phone: what the old page puts away arrives two seconds later, after the new page has looked. And its engine has no time to answer any more.
  await page.addInitScript(() => {
    const g = globalThis as unknown as { slow?: boolean }, real = crypto.subtle.encrypt.bind(crypto.subtle);
    crypto.subtle.encrypt = async (...a: Parameters<typeof real>) => { if (g.slow) await new Promise((go) => { setTimeout(go, 2000); }); return real(...a); };
    globalThis.Worker = class extends Worker { override postMessage(m: { k: string }) { if (!(g.slow && m.k === 'say')) super.postMessage(m); } } as typeof Worker;
  });
  await onPhone(page); await page.waitForTimeout(300); await page.evaluate(() => { Object.assign(globalThis, { slow: true }); });
  await bar(page).fill('Call Amma tomorrow'); if (what === 'a sentence on its way') await bar(page).press('Enter');
  const anew = await context.newPage(), went = await wire(anew); await playShell(anew); await anew.goto('/#/tasks'); await expect(bar(anew)).toBeVisible(); await anew.waitForTimeout(3500); await page.close();
  if (what === 'half a sentence') { await expect(bar(anew)).toHaveValue('Call Amma tomorrow', { timeout: 5000 }); return; }
  await expect.poll(() => [...went.said.values()]).toEqual(['Call Amma tomorrow']); await expect(bar(anew)).toHaveValue(''); await anew.goto('/#/tasks/personal'); await expect(anew.getByText('Call Amma', { exact: true })).toHaveCount(1);
});
for (const where of ['a browser', 'the phone'] as const) usual(`a start so slow that the browser answers late does not take a window that has ended for an open one, in ${where}`, async ({ page, context }) => {
  if (where === 'the phone') await onPhone(page); else await page.goto('/?demo#/tasks');
  await bar(page).fill('Ask Amma about the'); await page.waitForTimeout(300);
  const anew = await context.newPage(); if (where === 'the phone') { await wire(anew); await playShell(anew); }
  // Nobody holds the lock any more, and still the answer comes only after everybody has stopped waiting for it.
  await anew.addInitScript(() => { const real = LockManager.prototype.request as (...a: unknown[]) => Promise<unknown>; LockManager.prototype.request = async function (this: LockManager, ...a: unknown[]) { if (performance.now() < 1500 && /@/.test(String(a[0])) && a.length === 3) await new Promise((go) => { setTimeout(go, 1600); }); return real.apply(this, a); } as typeof LockManager.prototype.request; });
  await page.close(); await anew.goto(where === 'the phone' ? '/#/tasks' : '/?demo#/tasks'); await expect(bar(anew)).toBeVisible(); await expect(bar(anew)).toHaveValue('Ask Amma about the', { timeout: 8000 });
});
usual('a page that is loaded again waits for its own words when the old one ends late', async ({ page, context }) => {
  await page.goto('/?demo#/tasks'); await bar(page).fill('Ask Amma about the'); await page.waitForTimeout(300);
  // Another page stands in line for the old one's lock, gets it first, and gives it back after three seconds: the same as an old page that lingers.
  const other = await context.newPage(), id = await page.evaluate(() => sessionStorage.getItem('window')); await other.goto('/privacy');
  await other.evaluate((id) => { void navigator.locks.request(`vidura-demo@${id}`, () => new Promise((go) => { setTimeout(go, 3000); })); }, id); await page.reload();
  await expect(bar(page)).toBeVisible(); await expect(bar(page)).toHaveValue('Ask Amma about the', { timeout: 8000 });
});
usual('two rewrites of one note in two windows are both there after the app was closed, the newer one first', async ({ page, context }) => {
  await page.goto(RASAM); await button(page, 'Change it').click(); const was = await note(page).inputValue(); await page.keyboard.type(' Three tomatoes.'); await page.waitForTimeout(PUT_AWAY);
  const other = await context.newPage(); await other.goto(RASAM); await button(other, 'Change it').click(); await expect(note(other)).toHaveValue(was);
  await other.keyboard.type(' No garlic.'); await other.waitForTimeout(PUT_AWAY); const third = await context.newPage(); await page.close(); await other.close();
  await third.goto(RASAM); await expect(note(third)).toHaveValue(`${was} No garlic.`);
  await third.waitForTimeout(800); await third.reload(); await expect(note(third)).toHaveValue(`${was} No garlic.`);
  await button(third, 'Save').click(); await expect(note(third)).toHaveValue(`${was} Three tomatoes.`); await expect(note(third)).toBeFocused();
  await expect(third.getByText('This was changed after you began.', { exact: false })).toBeVisible(); await expect(third.locator('article.note-page')).toContainText('No garlic.');
  await button(third, 'Leave it').click(); await expect(note(third)).toHaveCount(0); await expect(button(third, 'Change it')).toBeFocused();
  await third.waitForTimeout(PUT_AWAY); await third.reload(); await expect(button(third, 'Change it')).toBeVisible(); await third.waitForTimeout(800); await expect(note(third)).toHaveCount(0);
});

/** The page dies after so many writes to its drawer, as if it had been loaded again just then: what was written before that stands, and nothing after it. `dies` says after how many, for the next time this tab is loaded; `writes` counts them. */
const mayDie = (page: Page) => page.addInitScript(() => {
  const g = globalThis as unknown as { writes: number }, real = IDBDatabase.prototype.transaction, most = Number(sessionStorage.getItem('dies') ?? 1e6); g.writes = 0;
  IDBDatabase.prototype.transaction = function (this: IDBDatabase, ...a: Parameters<typeof real>) { if (a[1] === 'readwrite') { if (g.writes >= most) throw new Error('the page is gone'); g.writes++; } return real.apply(this, a); };
});
for (const [what, at, field] of [['half a sentence', '/?demo', bar], ['a rewrite', RASAM, note]] as const) usual(`${what} that is taken over from a closed window is there once, wherever the page dies on the way`, async ({ page }) => {
  // One tab, loaded again and again: a new one would begin at about:blank, and see leaveApp for that.
  const again = async (dies?: number) => { await page.evaluate((n) => { if (n === undefined) sessionStorage.removeItem('dies'); else sessionStorage.setItem('dies', `${n}`); }, dies); await page.reload(); await expect(dies === undefined ? field(page) : bar(page)).toBeVisible(); };
  await mayDie(page); await page.goto(at); if (field === note) await button(page, 'Change it').click(); else await bar(page).focus();
  await page.keyboard.type(' Ask Amma'); const want = await field(page).inputValue(); await page.waitForTimeout(PUT_AWAY);
  let most = 0;
  for (let dies = 0; dies <= 4; dies++) {
    await again(dies); await page.waitForTimeout(PUT_AWAY); most = Math.max(most, await page.evaluate(() => (globalThis as unknown as { writes: number }).writes));
    await again(); await expect(field(page), `it died after ${dies} writes`).toHaveValue(want); await page.waitForTimeout(PUT_AWAY);
  }
  expect(most, 'and the move was really cut').toBeGreaterThan(0);
  // Nor does a second one wait behind the first.
  if (field === note) { await button(page, 'Leave it').click(); await expect(note(page)).toHaveCount(0); }
});

// ---- answers that can be seen ----

test('what is refused is said where it was pressed, and a note that was not written keeps its form', async ({ page }) => {
  await wire(page, { run: { always: { ok: false, line: 'The card holds twenty lines, and it is full. Take one off first.' }, write: { ok: false }, forget: { ok: false } }, views: { fact: { always: false } } });
  await page.goto('/?demo#/fact/garden'); await button(page, 'Put it on the card that goes with every answer').click();
  await expect(page.getByRole('main').getByText('The card holds twenty lines')).toBeVisible(); await expect(told(page)).toContainText('The card holds twenty lines'); await picture(page, 'FactRefused');
  await page.goto(RASAM); await button(page, 'Change it').click(); await page.keyboard.type(' Salt.'); await button(page, 'Save').click();
  await expect(page.locator('form .refused')).toHaveText('That did not work. Nothing was changed.'); await expect(note(page)).toHaveValue(/ Salt\.$/);
  await button(page, 'Leave it').click(); await button(page, 'Forget it').click(); await page.getByRole('group').getByRole('button', { name: 'Forget it' }).click();
  await expect(page.getByRole('group').getByText('That did not work. Nothing was changed.')).toBeVisible();
});

test('something is forgotten and the sentence it came from still stands: that is said in its place, and one button takes it as well', async ({ page }) => {
  const line = 'Forgotten. What you said on Monday also made “Buy a vase”, which stays. The sentence itself still stands among your words.', went = await wire(page, { run: { forget: { ok: true, line, too: { label: 'Forget that too', ids: ['one', 'two'] } } } });
  for (const at of ['/?demo#/fact/garden', RASAM]) {
    await page.goto('/?demo#/notes'); await page.goto(at); await button(page, 'Forget it').click(); await page.getByRole('group').getByRole('button', { name: 'Forget it' }).click(); went.ran.length = 0;
    await expect(page.getByRole('heading', { name: line })).toBeFocused(); await expect(button(page, 'Forget it')).toHaveCount(0); if (at !== RASAM) await picture(page, 'StillSaid');
    await button(page, 'Forget that too').click(); await expect(page.getByRole('heading', { name: line })).toHaveCount(0); expect(went.ran.filter((x) => x === 'forget')).toHaveLength(2);
  }
});

test('Not today stays on the page, says so, and can be undone', async ({ page }) => {
  await page.goto('/?demo#/task/review'); await button(page, 'Not today').click();
  await expect(page.getByText('It is off today.')).toBeVisible(); await expect(page).toHaveURL(/task\/review$/); await picture(page, 'NotToday');
  await button(page, 'Undo').click();
  await expect(page.getByText('Back as it was.')).toBeVisible(); await expect(page.getByText('Back as it was.')).toBeFocused();
  await expect(page.getByText('It is off today.')).toHaveCount(0); await expect(button(page, 'Undo')).toHaveCount(0); await expect(button(page, 'Not today')).toBeVisible();
});

test('an Undo that is refused says why, and stays', async ({ page }) => {
  await wire(page, { run: { undo: { ok: false, line: 'I can no longer undo that.' } } });
  await page.goto('/?demo#/task/review'); await button(page, 'Not today').click(); await button(page, 'Undo').click();
  await expect(page.getByRole('main').getByText('I can no longer undo that.')).toBeVisible(); await expect(button(page, 'Undo')).toBeVisible();
});

test('Ctrl+Z says on the page what it took back, until somebody goes on', async ({ page }) => {
  await page.setViewportSize({ width: 1360, height: 900 }); await page.goto('/?demo#/tasks/personal'); const first = page.locator('main .task-row').first(), name = (await first.locator('.name').innerText()).split('\n')[0];
  await first.locator('input').click(); await expect(first.locator('input')).toBeChecked();
  // The box is ticked before the change has its number, and until then there is nothing to take back. How long that takes is the machine's affair: with 100 ms a whole web run was red.
  await expect(async () => { await page.keyboard.press('Control+z'); await expect(page.locator('main .took-back')).toHaveText(`Back as it was: ${name}.`, { timeout: 500 }); }).toPass({ timeout: 5000 }); await expect(told(page)).toHaveText(`Back as it was: ${name}.`); await expect(first.locator('input')).not.toBeChecked();
  await picture(page, 'TookBack');
  await page.evaluate(() => { location.hash = '#/notes'; }); await expect(page.locator('.took-back')).toHaveCount(0);
});

test('a task is moved to 17:40', async ({ page }) => {
  await page.goto('/?demo#/task/flights'); await button(page, 'Move').click();
  await page.getByLabel('Day').fill('2026-12-19'); await page.getByLabel('Time').fill('17:40'); await button(page, 'Move it').click();
  await expect(page.getByText('Saturday, 17:40')).toBeVisible();
});

test('a question or a form that takes the place of its button gets the focus, and gives it back', async ({ page }) => {
  await page.goto(RASAM); await button(page, 'Forget it').click();
  await expect(page.getByRole('group').filter({ has: button(page, 'Keep it') })).toBeFocused();      // the question, and never the button that forgets
  await button(page, 'Keep it').click(); await expect(button(page, 'Forget it')).toBeFocused();
  await page.goto('/?demo#/fact/garden'); await button(page, 'Correct it').click(); await expect(page.getByRole('textbox', { name: 'The line' })).toBeFocused();
  await button(page, 'Leave it').click(); await expect(button(page, 'Correct it')).toBeFocused();
  await page.goto('/?demo#/task/flights'); await button(page, 'Move').click(); await expect(page.locator('.moving form')).toBeFocused();   // not the day: a phone would open its calendar
  await page.getByLabel('Day').fill('2026-12-19'); await button(page, 'Move it').click(); await expect(button(page, 'Move')).toBeFocused();
});

// ---- the keys ----

const PAPER = 'AAAA-BBBB-CCCC-DDDD-EEEE-FFFF-GGGG-HHHH';
test('a copy that did not happen is said, on the page and aloud', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { throw new DOMException('no', 'NotAllowedError'); } } }); });
  await wire(page, { views: { recovery: { can: true, state: 'none' } }, keys: { paper: { ok: true, paper: PAPER }, code: { ok: true, secret: 's', link: 'http://localhost:4173/link#s' }, link: 'never', no: { ok: true } } });
  await page.goto('/?demo#/recovery'); await button(page, 'Show my key').click(); await button(page, 'Copy it').click();
  await expect(page.getByRole('main').getByText('I could not copy it. Write it down.')).toBeVisible(); await expect(told(page)).toContainText('I could not copy it. Write it down.'); await expect(button(page, 'Copy it')).toBeVisible(); await picture(page, 'KeyNotCopied');
  await page.goto('/?demo#/link'); await button(page, 'Copy the link').click(); await expect(page.getByRole('main').getByText('I could not copy it. Use the code above.')).toBeVisible();
});

test('the six digits are said one by one', async ({ page }) => {
  await wire(page, { keys: { code: { ok: true, secret: 's', link: 'http://localhost:4173/link#s' }, link: { ok: true, side: 'old', digits: '482 913' }, no: { ok: true } } });
  await page.goto('/?demo#/link'); await expect(page.locator('[data-digits]')).toHaveText('482 913');
  await expect(told(page)).toContainText('Is your new device here, showing this number? 4 8 2 9 1 3');
});

test('a key that is refused is told at its field, until it is mended', async ({ page }) => {
  await wire(page, { keys: { enter: { ok: false, line: 'A letter or two are not right in that key.' } } });
  await page.goto('/?demo#/enter'); await button(page, 'Use my key on paper').click(); const field = page.getByLabel(/key on paper/); await expect(field).toBeFocused(); await field.fill('AAAA'); await button(page, 'Open').click();
  await expect(field).toBeFocused(); await expect(field).toHaveAttribute('aria-invalid', 'true'); await expect(field).toHaveAccessibleDescription('A letter or two are not right in that key.'); await picture(page, 'KeyRefused');
  await field.press('B'); await expect(field).not.toHaveAttribute('aria-invalid', 'true'); await expect(page.getByText('A letter or two are not right in that key.')).toHaveCount(0);
});

test('nothing on the page for coming in can be pressed before everything is in its place', async ({ page }) => {
  await wire(page, { keys: { ask: 'never' } }); await page.goto('/?demo#/enter');
  await expect(page.getByRole('heading', { name: 'I have used Vidura before' })).toBeVisible(); await page.waitForTimeout(300);
  await expect(page.locator('[aria-busy=true]')).toHaveCount(1); await expect(page.locator('.card').getByRole('button')).toHaveCount(0);
});

test('a key on paper that was never confirmed: its last eight letters are asked for where it is made, a wrong answer stands at the field, and a no is as near as a yes', async ({ page }) => {
  await wire(page, { views: { recovery: { can: true, state: 'none', eight: 'Type its last eight letters.' } }, keys: { have: { ok: false, line: 'Those are not its last eight letters.' }, haveNot: { ok: true, line: 'Then make a new one.' } } });
  await page.goto('/?demo#/recovery'); const field = page.getByLabel('The last eight letters'), yes = button(page, 'I have it'); await expect(page.getByText('Type its last eight letters.')).toBeVisible(); await expect(yes).toBeDisabled(); await field.fill('ABCD-EFGH'); await expect(yes).toBeEnabled();
  await picture(page, 'LastEight'); await yes.click(); await expect(page.getByText('Those are not its last eight letters.').first()).toBeVisible(); await expect(field).toBeFocused(); await button(page, 'I do not have it').click(); await expect(page.getByText('Then make a new one.').first()).toBeVisible();
});

test('closing Vidura on this device: the page names the device that is relied on, and closes nothing before that is answered', async ({ page }) => {
  await wire(page, { views: { device: { name: 'Phone', note: 'This one', thisOne: true, is: 'device', lost: [] } }, run: { leaveHere: { ok: false, still: 'x', line: 'Your records stay on Kiran’s laptop. Do you still have it? Nothing is closed yet.' } } });
  await page.goto('/?demo#/device/x'); await expect(button(page, 'Yes, close this one')).toHaveCount(0); await button(page, 'Close Vidura here').click(); await expect(page.locator('main').getByText('Your records stay on Kiran’s laptop.')).toBeVisible(); await expect(button(page, 'Yes, close this one')).toBeEnabled(); await expect(button(page, 'Close Vidura here')).toHaveCount(0); await expect(button(page, 'Not now')).toBeVisible(); await picture(page, 'CloseHere');
});
test('a device that knows the key on paper: shutting it out has two answers about the key, and none is taken for granted', async ({ page }) => {
  const went = await wire(page, { views: { device: { name: 'Pixel 9', note: 'Since today', thisOne: false, is: 'device', lost: [], key: 'Shall the key go too?' } }, keys: { remove: { ok: true, line: 'Shut out.' } } }); void went;
  await page.goto('/?demo#/device/x'); await expect(page.getByText('Shall the key go too?')).toBeVisible(); await expect(button(page, 'Shut it out')).toHaveCount(0); await expect(button(page, 'Only the device')).toBeVisible(); await picture(page, 'KeyToo'); await button(page, 'Shut out both').click(); await expect(page.getByText('Shut out.').first()).toBeVisible();
});
