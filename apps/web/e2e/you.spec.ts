// The promises of Notes and You, and of the page about privacy, tested in a real browser.
import { readFile } from 'node:fs/promises';
import { test as base, expect, type Page, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { SITE } from './port.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look !== 'light', 'behaviour does not change with the look'));
const usual = test.extend(usualWindow);
const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' });
const tell = async (page: Page, words: string) => { await bar(page).fill(words); await page.keyboard.press('Enter'); };

test('what is written on Notes is a note, and it can be changed and forgotten', async ({ page }) => {
  await page.goto('/?demo#/notes');
  await expect(page.getByRole('link', { name: 'Goa: places Asha mentioned', exact: false })).toBeVisible();
  await tell(page, 'Paint the balcony door green');
  await expect(page.locator('.turn .voice')).toHaveText('Kept as a note.');
  await page.goBack();
  await expect(page.getByRole('link', { name: 'Paint the balcony door green', exact: false })).toBeVisible();
  await page.getByRole('link', { name: 'Amma\'s rasam', exact: false }).click();
  await expect(page.getByRole('heading', { name: 'Amma\'s rasam' })).toBeVisible();
  await page.getByRole('button', { name: 'Change it' }).click();
  await page.getByRole('textbox', { name: 'The note' }).fill('Amma\'s rasam\n\nThree tomatoes, not two.');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Three tomatoes, not two.')).toBeVisible();
  // Forgetting asks once, and staying costs nothing.
  await page.getByRole('button', { name: 'Forget it' }).click();
  await page.getByRole('button', { name: 'Keep it' }).click();
  await expect(page.getByText('Three tomatoes, not two.')).toBeVisible();
  await page.getByRole('button', { name: 'Forget it' }).click();
  await page.getByRole('group').getByRole('button', { name: 'Forget it' }).click();
  await expect(page.getByRole('link', { name: 'Goa: places Asha mentioned', exact: false })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Amma\'s rasam', exact: false })).toHaveCount(0);
});

test('a note is hung on something else by its tag', async ({ page }) => {
  await page.goto('/?demo#/note/places');
  await expect(page.locator('.link-card')).toContainText('Goa trip');
  await page.getByRole('button', { name: 'Goa trip', pressed: true }).click();
  await expect(page.locator('.link-card')).toHaveCount(0);
  await page.getByRole('button', { name: 'Hang it on something else' }).click();
  await page.getByRole('button', { name: 'Goa trip', pressed: false }).click();
  await expect(page.locator('.link-card')).toContainText('Goa trip');
});

test('a file handed over on a note stands on that note', async ({ page }) => {
  await page.goto('/?demo#/note/rasam');
  await expect(page.getByRole('heading', { name: 'Amma\'s rasam' })).toBeVisible();
  const [choose] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Hand over a statement or a picture' }).click()]);
  await choose.setFiles({ name: 'the pot.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') });
  await expect(page.locator('.file-chip')).toHaveText('the pot.png');
  await expect(page.getByText('Kept with this note.').first()).toBeVisible();
});

test('a wrong line is corrected on its page, and the old one stays as what was before', async ({ page }) => {
  await page.goto('/?demo#/fact/garden');
  await page.getByRole('button', { name: 'Correct it' }).click();
  await page.getByRole('textbox', { name: 'The line' }).fill('She gardens on the terrace.');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { name: 'She gardens on the terrace.' })).toBeVisible();
  await expect(page.getByText('“She gardens in pots on her balcony.”', { exact: false })).toBeVisible();
});

test('a line that was used can be left out of the next answer', async ({ page }) => {
  await page.goto('/?demo');
  await tell(page, 'Asha wants to see a film tonight. Should I say yes?');
  await page.getByRole('link', { name: 'What I used' }).click();
  const row = page.locator('.used-row').filter({ hasText: 'I never regret an evening with Asha.' });
  await row.getByRole('button').first().click();
  await row.getByRole('button', { name: 'Right, but not for this' }).click();
  await expect(page.getByText('You said: not for this')).toBeVisible();
  await expect(row).toHaveCount(0);
});

test('"What can you do?" puts a sentence in the bar and never sends it', async ({ page }) => {
  await page.goto('/?demo');
  await tell(page, 'What can you do?');
  const first = page.locator('.could button').first(), words = await first.textContent(), where = () => page.evaluate(() => location.href), here = await where();
  await first.click(); expect(await where(), 'the page of before stays drawn while the next one comes, so the address is asked').toBe(here);
  await expect(bar(page)).toHaveValue(words!);
  await expect(page.locator('.turn .said')).toHaveText('What can you do?');
});

/** The locked key of the records in this browser, which lies beside the file they are in. Without it the file is noise, whoever finds what is left of it. */
const lockedKey = (page: Page) => page.evaluate(() => new Promise<string>((yes, no) => {
  const o = indexedDB.open('vidura');
  o.onupgradeneeded = () => no(new Error('this window keeps no records'));
  o.onerror = () => no(o.error);
  o.onsuccess = () => { const r = o.result.transaction('beside').objectStore('beside').get('key'); r.onsuccess = () => { o.result.close(); yes([...new Uint8Array((r.result as { box?: ArrayBuffer } | undefined)?.box ?? new ArrayBuffer(0))].join()); }; };
}));
usual('"Forget everything" does nothing until its own button is pressed, and then nothing is left on the device', async ({ page }) => {
  await page.goto('/#/tasks');
  await tell(page, 'Buy a ladder by Friday');
  await expect(page.locator('.turn .voice')).toBeVisible();
  await page.goto('/#/you');
  await page.getByRole('button', { name: 'Forget everything', exact: false }).click();
  await expect(page.getByRole('button', { name: 'Keep it all' })).toBeVisible();
  await page.getByRole('button', { name: 'Keep it all' }).click();
  const key = await lockedKey(page);
  expect(key).not.toBe('');
  await tell(page, 'Forget everything');
  // Twice on the same place asks once more, and takes nothing. The yes stands in a box of its own.
  await page.getByRole('button', { name: 'Forget everything' }).dblclick(); const box = page.getByRole('group', { name: /nobody can bring it back/ }); await expect(box).toBeFocused(); expect(await lockedKey(page)).toBe(key);
  await box.getByRole('button', { name: 'Keep it' }).click(); await expect(box).toHaveCount(0); expect(await lockedKey(page)).toBe(key);
  await page.getByRole('button', { name: 'Forget everything' }).click(); await page.getByRole('button', { name: 'Yes, forget it all' }).click();
  await expect(page.getByRole('button', { name: 'Begin again' })).toBeVisible();
  await expect(bar(page)).toHaveCount(0);
  expect(await lockedKey(page), 'the key is gone, so nobody can open what the disk still holds').not.toBe(key);
  expect(await page.evaluate(() => sessionStorage.length + localStorage.length)).toBe(0);
  await page.getByRole('button', { name: 'Begin again' }).click();
  await expect(page.locator('.first')).toBeVisible();                              // the first minute, as for anyone who is new
  await expect(page.getByText('ladder')).toHaveCount(0);
});

for (const how of ['refuses to open or to delete', 'holds on to'] as const) usual(`"Forget everything" goes on to its end when the browser ${how} what was being typed, and says so`, async ({ page }) => {
  if (how === 'holds on to') await page.addInitScript(() => { const o = indexedDB.open('vidura-page', 1); o.onupgradeneeded = () => { o.result.createObjectStore('kept'); }; Object.assign(globalThis, { o }); });      // a window that does not let go
  else await page.addInitScript(() => { for (const what of ['open', 'deleteDatabase'] as const) { const real = IDBFactory.prototype[what]; IDBFactory.prototype[what] = function (this: IDBFactory, name: string, ...more: []) { if (name === 'vidura-page') throw new DOMException('no', 'UnknownError'); return real.call(this, name, ...more); }; } });
  await page.goto('/#/tasks'); await tell(page, 'Buy a ladder by Friday'); await expect(page.locator('.turn .voice')).toBeVisible();
  await page.evaluate(() => { sessionStorage.setItem('scrolls', '[]'); });
  await tell(page, 'Forget everything'); await page.getByRole('button', { name: 'Forget everything' }).click(); await page.getByRole('button', { name: 'Yes, forget it all' }).click();
  await expect(page.getByRole('button', { name: 'Begin again' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Some words you were typing may still be in this browser.', { exact: false })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
});
test('a way out that breaks off says so, and can be pressed again', async ({ page }) => {
  await page.goto('/?demo'); await tell(page, 'Forget everything'); await page.getByRole('main').getByRole('button', { name: 'Forget everything' }).click(); const yes = page.getByRole('button', { name: 'Yes, forget it all' });
  // It breaks off as soon as the engine has been asked: before that nothing would have begun, and a moment later the answer may be there on a fast machine.
  await yes.evaluate((b: HTMLElement) => {
    const wire = Worker.prototype, post = wire.postMessage; wire.postMessage = function (this: Worker, ...a: unknown[]) { wire.postMessage = post; (post as (...x: unknown[]) => void).apply(this, a); queueMicrotask(() => { dispatchEvent(new Event('pagehide')); dispatchEvent(new Event('pageshow')); }); };
    b.click();
  });
  await expect(page.getByText('That did not finish. Try again.').first()).toBeVisible(); // The engine is a new one and was not asked the first time, so it asks again before anything goes.
  await yes.click(); await expect(page.locator('.leaving .second')).toHaveText(/Shall I\?$/); await yes.click(); await expect(page.getByText(/^Gone from this device now/).first()).toBeVisible();
});
test('whoever asks for everything as a file hears that it is not possible yet, and no button stands under it', async ({ page }) => {
  await page.goto('/?demo'); await tell(page, 'Give me everything'); await expect(page.locator('.turn .voice')).toHaveText('I cannot give you everything as a file yet. Your records stay where they are, and “Forget everything” takes them away.'); await expect(page.locator('.leaving')).toHaveCount(0); await expect(page.getByRole('button', { name: /^Save/ })).toHaveCount(0);
  await page.goto('/?demo#/you'); await expect(page.getByRole('main').getByText('Forget everything')).toBeVisible(); await expect(page.getByRole('main').getByText('Give me everything')).toHaveCount(0);
});
usual('"Forget everything" says that all is gone when it is gone, and not before', async ({ page }) => {
  await page.goto('/#/tasks');
  await tell(page, 'Buy a ladder by Friday');
  await expect(page.locator('.turn .voice')).toBeVisible();
  const key = await lockedKey(page);
  // Asked first: the page makes the lock ready then, and that reads from the same place.
  await tell(page, 'Forget everything'); await page.getByRole('button', { name: 'Forget everything' }).click(); await expect(page.getByRole('button', { name: 'Yes, forget it all' })).toBeVisible(); await page.waitForTimeout(1000);
  // The place where the key lies is held for a while, as a slow disk would hold it.
  await page.evaluate(() => new Promise<void>((held, no) => {
    const o = indexedDB.open('vidura'), w = window as unknown as { letGo?: boolean };
    o.onerror = () => no(o.error);
    o.onsuccess = () => {
      const s = o.result.transaction('beside', 'readwrite').objectStore('beside');
      const again = () => { if (w.letGo) { o.result.close(); return; } s.get('key').onsuccess = () => { held(); again(); }; };
      again();
    };
  }));
  await page.getByRole('button', { name: 'Yes, forget it all' }).click();
  await page.waitForTimeout(1000);
  await expect(page.getByRole('button', { name: 'Begin again' }), 'the key is still there').toHaveCount(0);
  // Now the key may go, and the page's own drawer is held.
  await page.evaluate(async () => {
    const w = window as unknown as { letGo?: boolean; shut?: () => void };
    const all = (await indexedDB.databases()).map((d) => d.name!).filter((n) => n !== 'vidura');
    const open = await Promise.all(all.map((n) => new Promise<IDBDatabase>((yes, no) => { const o = indexedDB.open(n); o.onsuccess = () => yes(o.result); o.onerror = () => no(o.error); })));
    if (!open.length) throw new Error('there is no drawer to hold');
    w.shut = () => { for (const d of open) d.close(); };
    w.letGo = true;
  });
  await expect.poll(() => lockedKey(page), 'the key goes').not.toBe(key);
  await page.waitForTimeout(1000);
  await expect(page.getByRole('button', { name: 'Begin again' }), 'the words in the drawer are still there').toHaveCount(0);
  await page.evaluate(() => (window as unknown as { shut: () => void }).shut());
  await expect(page.getByRole('button', { name: 'Begin again' })).toBeVisible();
});

usual('"Forget everything" in one window: every other one lets go, says the same, and all begin again', async ({ page, context }) => {
  await page.goto('/#/tasks'); await tell(page, 'Buy a ladder by Friday'); await expect(page.locator('.turn .voice')).toBeVisible();
  const others = [await context.newPage(), await context.newPage()];
  for (const p of others) { await p.goto('/#/tasks'); await expect(p.getByText('ladder', { exact: false }).first()).toBeVisible(); await bar(p).fill('half a sentence'); }
  await page.bringToFront(); await page.evaluate(() => { dispatchEvent(new Event('focus')); });
  // Of three windows one that has waited longer may get the records first, and is then asked in turn. For that moment the bar is gone: letters and an Enter reach nothing.
  // So the words are typed until they stand in the bar, and Enter is pressed until they are answered. Once they stood there they are never typed again: a sentence that is lost is a fault.
  const ask = page.getByRole('button', { name: 'Forget everything' }), words = 'Forget everything';
  await expect(async () => { await bar(page).fill(words); await expect(bar(page)).toHaveValue(words, { timeout: 1000 }); }).toPass();
  await expect(async () => { if (!await ask.isVisible() && await bar(page).inputValue() === words) await bar(page).press('Enter'); await expect(ask).toBeVisible({ timeout: 2000 }); }).toPass();
  await ask.click(); await page.getByRole('button', { name: 'Yes, forget it all' }).click(); await page.getByRole('button', { name: 'Yes, forget it all' }).click();
  for (const p of [page, ...others]) {
    await expect(p.getByRole('heading', { name: 'Gone from this device now.' })).toBeVisible(); await expect(p.getByText('Some words you were typing', { exact: false })).toHaveCount(0);
    await expect(p.locator('body')).not.toContainText(/ladder|half a sentence/); expect(await p.evaluate(() => sessionStorage.length)).toBe(0);
  }
  expect(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name))).not.toContain('vidura-page');
  await page.getByRole('button', { name: 'Begin again' }).click(); await expect(page.locator('.beginning')).toBeVisible();
  for (const p of others) await p.close(); await page.reload(); await expect(page.locator('.beginning')).toBeVisible(); await expect(bar(page)).toHaveValue('');
});

usual('records that no key opens are left alone: the page says so, and offers the locked copy or to forget them, which asks first', async ({ page }) => {
  await page.goto('/#/tasks'); await tell(page, 'Buy a ladder by Friday'); await expect(page.locator('.turn .voice')).toBeVisible();
  await page.goto('/privacy');
  await page.evaluate(() => new Promise<void>((yes, no) => { const o = indexedDB.open('vidura'); o.onerror = () => no(o.error); o.onsuccess = () => { const t = o.result.transaction('beside', 'readwrite'); t.objectStore('beside').delete('key'); t.oncomplete = () => { o.result.close(); yes(); }; }; }));
  await page.goto('/#/tasks');
  await expect(page.getByRole('heading', { name: 'Your records are here, and I cannot open them. I have changed nothing.' })).toBeVisible();
  await page.getByRole('button', { name: 'Open them from your locked copy' }).click(); await expect(page.getByRole('heading', { name: 'I have used Vidura before' })).toBeVisible();
  await page.goBack(); await page.getByRole('button', { name: 'Forget it' }).click(); await expect(page.getByText('nobody can bring them back', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Keep it' }).click(); await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  await page.getByRole('button', { name: 'Forget it' }).click(); await page.getByRole('group').getByRole('button', { name: 'Forget it' }).click();
  await expect(page.getByRole('heading', { name: 'Gone from this device now.' })).toBeVisible(); await page.getByRole('button', { name: 'Begin again' }).click(); await expect(page.locator('.beginning')).toBeVisible();
});

usual('records that a mistake of ours keeps shut are never offered to be forgotten', async ({ page }) => {
  await page.goto('/#/tasks'); await tell(page, 'Buy a ladder by Friday'); await expect(page.locator('.turn .voice')).toBeVisible();
  // The line may stand in the engine's own file or in one it shares: it is broken wherever it is.
  let broken = 0; await page.route(/assets\/[\w-]+\.js$/, async (r) => { const got = await r.fetch(), was = await got.text(), now = was.replace('SELECT v FROM kept', 'SELECT nothing FROM kept'); if (now !== was) broken++; await r.fulfill({ response: got, headers: { ...got.headers(), 'cache-control': 'no-store' }, body: now }); });
  await page.reload(); await expect(page.getByRole('heading', { name: 'Your records are here, and I cannot open them. I have changed nothing.' })).toBeVisible(); expect(broken).toBeGreaterThan(0);
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible(); await expect(page.getByRole('button')).toHaveCount(1);
  await page.unrouteAll(); await page.getByRole('button', { name: 'Try again' }).click(); await expect(page.getByText('ladder', { exact: false }).first()).toBeVisible();
});

test('Night shows her words when something was said, and leads to them', async ({ page }) => {
  await page.goto('/?demo=2026-12-18T07:10#/night/2026-12-17');
  await page.getByRole('link', { name: 'Your words', exact: false }).click();
  await expect(page.getByText('Good film. Tired, but glad I went.')).toBeVisible();
});

test.describe('without any script', () => {
  test.use({ javaScriptEnabled: false });
  test('the privacy page can be read, names the known gap, and claims nothing we cannot keep', async ({ page }) => {
    await page.goto('/privacy');
    await expect(page.getByRole('heading', { name: 'Privacy, in plain words' })).toBeVisible();
    await expect(page.getByText('An unusual name, or one that is also an ordinary word, of somebody who is not saved', { exact: false })).toBeVisible();
    await expect(page.getByText('18 and over', { exact: false })).toBeVisible();
    const html = await (await page.request.get('/privacy')).text();
    expect(html).not.toMatch(/<script|never leaves|anonymous|style=/i);
    await page.goto('/');
    await page.getByRole('link', { name: 'What it does with your words' }).click();
    await expect(page.getByRole('heading', { name: 'Privacy, in plain words' })).toBeVisible();
  });
});

test('the page that says early version: one tap from You once the first page is switched on, and until then no page leads to it; without any script, and it leads back', async ({ page }) => {
  const link = page.getByRole('link', { name: 'An early version: what it cannot do yet, and the terms' }); await page.goto('/?demo#/you'); await expect(page.getByRole('link', { name: 'Privacy, in plain words' })).toBeVisible(); await expect(link).toHaveCount(0);
  await page.evaluate(() => { localStorage.setItem('first-page', 'try'); }); await page.reload(); await link.click(); await expect(page.getByRole('heading', { name: 'This is an early version' })).toBeVisible(); await expect(page.getByRole('heading', { name: 'The terms' })).toBeVisible(); await page.getByRole('link', { name: 'Vidura', exact: true }).click(); await expect(page.locator('main')).toBeVisible();
});
test('tell us what went wrong: one tap under an answer, the button in sight', async ({ page }) => {
  await page.goto('/?demo=counted'); await tell(page, 'Call the bank tomorrow at 5 pm'); await page.getByRole('button', { name: 'Tell us what went wrong' }).click(); const form = page.locator('.went-wrong form'), box = form.locator('textarea');
  await expect(box).toBeFocused(); const show = form.getByRole('button', { name: 'Show me what goes' }), bar = page.locator('.say'), low = async (x: typeof box) => { const b = (await x.boundingBox())!; return b.y + b.height; }; expect(await low(show), 'not under the bar').toBeLessThanOrEqual((await bar.boundingBox())!.y);
  await page.keyboard.type('It put the bank on Friday. Tell Kiran.'); await show.click(); await expect(form.getByText(/^This is all that goes/)).toBeVisible(); await expect(box).toHaveValue('It put the bank on Friday. Tell [a name].');
  await form.getByRole('button', { name: 'Send it' }).click(); await expect(page.locator('.went-wrong').getByText('Sent. I cannot tell you if or when something comes of it.')).toBeVisible();
  await tell(page, 'I want to end my life'); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible(); await expect(page.getByRole('button', { name: 'Tell us what went wrong' })).toHaveCount(0);
});
test('You leads to the privacy page, and it leads back', async ({ page }) => {
  await page.goto('/?demo#/you');
  await page.getByRole('link', { name: 'Privacy, in plain words' }).click();
  await expect(page.getByRole('heading', { name: 'Privacy, in plain words' })).toBeVisible();
  await page.getByRole('link', { name: 'Vidura', exact: true }).click();
  await expect(bar(page)).toBeVisible();
});

test('may this device answer: both answers stand beside each other, and a no ends the question', async ({ page }) => {
  await page.goto('/?demo=ask'); const card = page.getByRole('region', { name: /^May this device answer/ }), yes = card.getByRole('button', { name: 'Yes, it may' }), no = card.getByRole('button', { name: 'No, it may not' });
  const [a, b] = [await yes.boundingBox(), await no.boundingBox()]; expect(Math.abs(a!.width - b!.width)).toBeLessThan(2); expect(a!.height).toBe(b!.height); expect(await yes.getAttribute('class')).toBe(await no.getAttribute('class'));
  await no.click(); await expect(page.locator('main').getByText('Then nothing goes.')).toBeVisible(); await expect(card).toHaveCount(0);
  await page.evaluate(() => { location.hash = '#/leaves'; }); await expect(page.getByText('Nothing goes. You said no.')).toBeVisible(); await page.evaluate(() => { location.hash = '#/'; }); await expect(page.getByRole('heading', { name: 'Now, 13:00' })).toBeVisible(); await expect(card).toHaveCount(0);
});
test('the answer that goes next is seen, and can be held back', async ({ page }) => {
  await page.goto('/?demo=counted#/leaves'); const next = page.locator('section').filter({ has: page.getByRole('heading', { name: 'What goes next' }) }); await expect(next.getByText(/^It goes on /)).toBeVisible();
  await next.getByRole('button', { name: 'Hold it back' }).click(); await expect(next).toHaveCount(0); await page.getByText('Read the questions').click(); await expect(page.getByRole('heading', { name: 'About your life' })).toBeVisible();
});
test('a line to the makers: the words are shown with names and numbers out, can be changed, and only then go', async ({ page }) => {
  await page.goto('/?demo=counted#/leaves'); const form = page.locator('.makers form'), box = form.locator('textarea');
  await box.fill('Kiran and I want one list. Call 98450 12345'); await form.getByRole('button', { name: 'Show me what goes' }).click(); await expect(form.getByText(/^This is all that goes/)).toBeVisible(); await expect(box).not.toHaveValue(/Kiran|98450/);
  await box.fill('One shopping list for two people'); await form.getByRole('button', { name: 'Send it' }).click(); await expect(form.getByText(/^Sent\./)).toBeVisible(); await expect(box).toHaveValue('');
  await box.fill('My insulin should ring twice'); await form.getByRole('button', { name: 'Show me what goes' }).click(); await expect(form.getByText(/medicine/)).toBeVisible(); await expect(box).toHaveValue('My insulin should ring twice');
});

test('after something Vidura cannot do yet: the wish is offered once, its words can be changed, and they go by a tap', async ({ page }) => {
  await page.goto('/?demo=counted'); await tell(page, 'Share my shopping list with Kiran'); const card = page.getByRole('region', { name: 'Shall I tell the people who make Vidura?' });
  const [a, b] = [await card.getByRole('button', { name: 'Show me the words' }).boundingBox(), await card.getByRole('button', { name: 'No', exact: true }).boundingBox()]; expect(Math.abs(a!.width - b!.width)).toBeLessThan(2);
  await card.getByRole('button', { name: 'Show me the words' }).click(); const box = page.locator('form.tell textarea'); await expect(box).toHaveValue(/shopping list/); await expect(box).not.toHaveValue(/Kiran/);
  await box.fill('Share a list with somebody'); await page.getByRole('button', { name: 'Send it' }).click(); await expect(page.locator('main').getByText(/^Sent\./).first()).toBeVisible(); await expect(card).toHaveCount(0);
  await tell(page, 'Share my reading list with Kiran'); await expect(page.locator('.turn .voice')).toBeVisible(); await expect(card).toHaveCount(0);
});
