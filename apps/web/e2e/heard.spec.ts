// Words from the keyboard's own microphone. They come in pieces, are taken back and said again, and sometimes come after the sentence has gone.
// Android: a keyboard writes through InputConnection. `setComposingText` replaces what is underlined, `finishComposingText` lets it stand, and its Send is an
//   Enter. Chromium's test door does exactly that, so these are the browser's own events. https://developer.android.com/reference/android/view/inputmethod/InputConnection
// Apple: dictation sends `beforeinput` and `input` and no composition (https://bugs.webkit.org/show_bug.cgi?id=261764). Words are written, and written over.
//   The events are the browser's own here too, but the order of a real iPhone is not written down anywhere, so a real one still has to be tried.
import { expect, type Page, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look !== 'light' && look !== 'laptop', 'behaviour does not change with the look'));

const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' });
const send = (page: Page) => page.getByRole('button', { name: 'Send', exact: true });
const said = (page: Page) => page.locator('.turn .said');
async function open(page: Page) {
  await page.goto('/?demo');
  await expect(page.locator('.voice').first()).toBeVisible();
  await bar(page).click();
}

interface Keyboard { hears(...soFar: string[]): Promise<void>; pause(): Promise<void>; enter(): Promise<void>; correct(from: string, to: string): Promise<void> }
async function android(page: Page): Promise<Keyboard> {
  const door = await page.context().newCDPSession(page), key = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 };
  const under = (text: string, more = {}) => door.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length, ...more });
  return {
    async hears(...soFar) { for (const s of soFar) await under(s); },
    pause: async () => { const now = await page.evaluate(() => { const b = document.querySelector('textarea')!; return b.value.slice(b.value.lastIndexOf('\n') + 1); }); await door.send('Input.insertText', { text: now }); },
    async enter() { await door.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...key }); await door.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key }); },
    async correct(from, to) { const at = (await bar(page).inputValue()).lastIndexOf(from); await under(to, { replacementStart: at, replacementEnd: at + from.length }); await door.send('Input.insertText', { text: to }); },
  };
}
async function apple(page: Page): Promise<Keyboard> {
  // What was heard since the last pause is taken out and written again, in one piece, as an edit of the browser's own.
  let from = await page.evaluate(() => document.querySelector('textarea')!.value.length);
  const over = (start: number, end: number, text: string) => page.evaluate(([a, b, t]) => { const e = document.querySelector('textarea')!; e.focus(); e.setSelectionRange(a, Math.min(b, e.value.length)); document.execCommand('insertText', false, t); }, [start, end, text] as const);
  return {
    async hears(...soFar) { for (const s of soFar) { if ((await bar(page).inputValue()).length < from) from = 0; await over(from, 1e6, s); } },
    async pause() { from = (await bar(page).inputValue()).length; },
    enter: () => page.keyboard.press('Enter'),
    async correct(a, b) { const at = (await bar(page).inputValue()).lastIndexOf(a); await over(at, at + a.length, b); },
  };
}

for (const [name, make] of [['Android', android], ['Apple', apple]] as const) {
  test.describe(`${name}'s keyboard`, () => {
    // Android's keyboard only ever writes into Chromium. Apple's is tried in both.
    test.beforeEach(({ browserName }) => test.skip(name === 'Android' && browserName !== 'chromium'));

    test('words that come in pieces and are heard anew stand there once', async ({ page }) => {
      await open(page); const k = await make(page);
      await k.hears('pay', 'paid', 'paid 60', 'paid 600', 'paid 600 four dinner', 'Paid 600 for dinner');
      await expect(bar(page)).toHaveValue('Paid 600 for dinner');
      await send(page).click();
      await expect(said(page)).toHaveText('Paid 600 for dinner');
      await expect(bar(page)).toHaveValue('');
    });

    test('Enter on the keyboard sends, also while the last word is still underlined', async ({ page }) => {
      await open(page); const k = await make(page);
      await k.hears('lunch', 'Lunch with the team, 400');
      await k.enter();
      await expect(said(page)).toHaveText('Lunch with the team, 400');
      await expect(bar(page)).toHaveValue('');
    });

    test('after a long pause the next words stand behind the first, and nothing is sent', async ({ page }) => {
      await open(page); const k = await make(page);
      await k.hears('Lunch', 'Lunch 240');
      await k.pause();
      await page.waitForTimeout(2500);
      await expect(said(page)).toHaveCount(0);
      if (name === 'Android') await k.hears(' and', ' and auto 80'); else await k.hears(' And', ' And auto 80 ');
      await expect(bar(page)).toHaveValue(/^Lunch 240 and auto 80 ?$/i);
      await send(page).click();
      await expect(said(page)).toHaveText(/^Lunch 240 and auto 80$/i);
    });

    test('a word further back that is put right later is changed in its place', async ({ page }) => {
      await open(page); const k = await make(page);
      await k.hears('Call Aysha tomorrow'); await k.pause();
      await k.correct('Aysha', 'Asha');
      await expect(bar(page)).toHaveValue('Call Asha tomorrow');
      await send(page).click();
      await expect(said(page)).toHaveText('Call Asha tomorrow');
    });

    test('the same words, handed over once more after the send, are not left to be sent twice', async ({ page }) => {
      await open(page); const k = await make(page);
      await k.hears('Paid 600 for dinner');
      await send(page).click();
      await bar(page).focus();
      await k.hears('paid 600 for dinner.'); await k.pause();
      await expect(bar(page)).toHaveValue('');
      await expect(said(page)).toHaveText('Paid 600 for dinner');
    });

    test('the end of the sentence, when it comes after the send, stays in the bar by itself', async ({ page }) => {
      await open(page); const k = await make(page);
      await k.hears('Paid 600 for dinner');
      await k.enter();
      await bar(page).focus();
      await k.hears('Paid 600 for dinner with', 'Paid 600 for dinner with Divya'); await k.pause();
      await expect(bar(page)).toHaveValue('with Divya');
    });

    test('a figure that was cut short by the send is shown whole', async ({ page }) => {
      await open(page); const k = await make(page);
      await k.hears('Lunch 40');
      await send(page).click();
      await bar(page).focus();
      await k.hears('Lunch 400'); await k.pause();
      await page.waitForTimeout(1200);
      await expect(bar(page)).toHaveValue('Lunch 400');               // 40 was sent. Whoever looks sees that it was 400
    });

    test('the same thing said again a little later is a second one', async ({ page }) => {
      await open(page); const k = await make(page);
      await k.hears('Chai 20');
      await send(page).click();
      await page.waitForTimeout(2500);
      await bar(page).click();
      await k.hears('Chai 20'); await k.pause();                      // in one piece, as a keyboard hands over what it heard before. Word by word it could not be taken for that
      await page.waitForTimeout(1200);
      await expect(bar(page)).toHaveValue('Chai 20');
    });

    test('the same thing said again a little later is a second one, also when it is handed over whole', async ({ page }) => {
      // In pieces, as above, the first piece alone says that something new is being said. Whole, only the time that has passed does.
      await open(page); const k = await make(page);
      await k.hears('Chai 20');
      await send(page).click();
      await page.waitForTimeout(2500);
      await bar(page).click();
      await k.hears('Chai 20'); await k.pause();
      await page.waitForTimeout(1200);
      await expect(bar(page)).toHaveValue('Chai 20');
    });

    test('words in Devanagari and in Telugu letters, mixed with English, arrive as they are', async ({ page }) => {
      await open(page); const k = await make(page);
      const words = 'कल dentist 4 बजे, రేపు అమ్మకు call చేయాలి';
      await k.hears('कल', 'कल dentist', 'कल dentist 4 बजे', words);
      await expect(bar(page)).toHaveValue(words);
      await send(page).click();
      await expect(said(page)).toHaveText(words);
    });
  });
}

test('whoever sends the same sentence again means it, however quickly', async ({ page }) => {
  await open(page); await bar(page).fill('Chai 20'); await page.keyboard.press('Enter'); await expect(said(page)).toHaveText('Chai 20'); const first = page.url();
  await bar(page).fill('Chai 20'); await bar(page).press('Enter');
  await expect(page).not.toHaveURL(first); await expect(said(page)).toHaveText('Chai 20'); await expect(bar(page)).toHaveValue('');
});

test('what is typed again at once, letter by letter, is kept', async ({ page }) => {
  await open(page);
  await bar(page).pressSequentially('ok'); await page.keyboard.press('Enter');
  await bar(page).focus();
  await bar(page).pressSequentially('ok');
  await page.waitForTimeout(1200);
  await expect(bar(page)).toHaveValue('ok');
});

// An iPhone's own keyboard, seen in the simulator: "Send" made a new line, because its Enter said that Shift was held.
const touch = (page: Page, yes: boolean) => page.addInitScript((yes) => { const real = matchMedia.bind(window); window.matchMedia = (q) => q === '(pointer: coarse)' ? real(yes ? 'all' : 'not all') : real(q); }, yes);
test('the Send of a phone’s keyboard sends, whatever it says about Shift', async ({ page }) => {
  await touch(page, true); await open(page); await bar(page).fill('Chai 20'); await bar(page).press('Shift+Enter'); await expect(said(page)).toHaveText('Chai 20');
});
test('a phone’s keyboard that only says "new line", and names no key, sends too', async ({ page }) => {
  await touch(page, true); await open(page); await bar(page).fill('Chai 20');
  expect(await bar(page).evaluate((e) => e.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertLineBreak', bubbles: true, cancelable: true }))), 'and no line is made').toBe(false); await expect(said(page)).toHaveText('Chai 20');
});
test('with a mouse there are real keys, and a real Shift makes a new line', async ({ page }) => {
  await touch(page, false); await open(page); await bar(page).fill('Chai 20'); await bar(page).press('End');
  await page.keyboard.press('Shift+Enter'); await page.keyboard.type('and milk 30'); await expect(bar(page)).toHaveValue('Chai 20\nand milk 30'); await expect(said(page)).toHaveCount(0);
});

test('the Enter that accepts a word in a list of words does not send', async ({ page }) => {
  await open(page);
  await bar(page).fill('kal');
  await bar(page).evaluate((e) => e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, isComposing: true, bubbles: true, cancelable: true })));
  await expect(bar(page)).toHaveValue('kal');
  await expect(said(page)).toHaveCount(0);
});

// ---- our own microphone cannot hear here ----

/** A device with its keyboard on the glass, or a computer. `sound`: what the browser says when it is asked for hearing on the device; undefined: it has no such call, as on every iPhone. */
const device = (page: Page, glass: boolean, more: { sound?: string; userAgent?: string; language?: string } = {}) => page.addInitScript(({ glass, sound, userAgent, language }) => {
  const real = matchMedia.bind(globalThis); globalThis.matchMedia = (q) => (q === '(pointer: coarse)' ? { matches: glass, addEventListener() {} } as unknown as MediaQueryList : real(q));
  Object.defineProperty(globalThis, 'SpeechRecognition', { configurable: true, value: sound ? class { static available = async () => sound; } : undefined });
  if (userAgent) Object.defineProperty(navigator, 'userAgent', { get: () => userAgent }); if (language) Object.defineProperty(navigator, 'language', { get: () => language });
}, { glass, ...more });
const MAY = 'I cannot hear you here. Your keyboard may, if it has a microphone.', MAKER = 'Its maker then decides where your voice goes, not Vidura.', LEFT = 'I cannot hear on this device yet. Typing works the same.';
/** Taps the microphone and says where the caret is before the tap is over. An iPhone opens its keyboard for nothing later. */
const tapped = (page: Page) => page.getByRole('button', { name: 'Speak', exact: true }).evaluate((b: HTMLElement) => { b.click(); return document.activeElement?.tagName; });
const day = async (page: Page) => { await page.goto('/?demo'); await expect(page.locator('.day-row').first()).toBeVisible(); };

test('where our microphone cannot hear, the tap itself puts the caret in the bar, and whose the other microphone is, is said once', async ({ page }) => {
  await device(page, true); await day(page);
  expect(await tapped(page)).toBe('TEXTAREA');
  await expect(page.locator('.say .trouble')).toContainText(MAY); await expect(page.locator('.say .trouble')).toContainText(MAKER);
  await expect(page.locator('[aria-live]').first()).toHaveText(`${MAY} ${MAKER}`); await expect(bar(page)).toBeFocused();
  await expect(page.locator('.say.open'), 'nothing lies over what was just said').toHaveCount(0);
  await page.screenshot({ path: `pictures/${test.info().project.name}/CannotHear.png` });
  await page.keyboard.type('Lunch 400'); await expect(bar(page)).toHaveValue('Lunch 400'); await expect(page.locator('.say .trouble')).toHaveCount(0);
  await page.keyboard.press('Enter'); await expect(said(page)).toHaveText('Lunch 400'); await expect(page.locator('.turn .voice')).toBeVisible();
  await tapped(page); await expect(page.locator('.say .trouble')).toHaveText(MAY); await expect(page.locator('.say .trouble')).not.toContainText(MAKER);
});

test('whose the other microphone is, is not said again after the app was closed', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'this WebKit is a private window and keeps nothing');
  await device(page, true); await day(page); await tapped(page); await expect(page.locator('.say .trouble')).toContainText(MAKER); await page.waitForTimeout(200);
  await day(page); await page.reload(); await expect(page.locator('.day-row').first()).toBeVisible(); await page.waitForTimeout(200); await tapped(page); await expect(page.locator('.say .trouble')).toHaveText(MAY);
});

test('a browser that finds out only when it is asked puts the caret there then, and in the tap itself from the next time on', async ({ page }) => {
  await device(page, true, { sound: 'unavailable' }); await day(page);
  await tapped(page); await expect(bar(page)).toBeFocused(); await expect(page.locator('.say .trouble')).toContainText(MAY);
  await bar(page).evaluate((b: HTMLElement) => b.blur()); expect(await tapped(page)).toBe('TEXTAREA');
});

test('on a computer nothing changes, and a language that no keyboard of an iPhone is known to hear is sent to none', async ({ page, context }) => {
  await device(page, false); await day(page); await tapped(page); await expect(page.locator('.say .trouble')).toHaveText(LEFT); await expect(bar(page)).not.toBeFocused();
  const phone = await context.newPage(); await device(phone, true, { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Version/18.7 Mobile/15E148 Safari/604.1', language: 'te-IN' });
  await day(phone); expect(await tapped(phone)).toBe('TEXTAREA'); await expect(phone.locator('.say .trouble')).toHaveText('I cannot hear you here. Typing works in either script.');
});

test('somebody who said no to our microphone is not shown another', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(globalThis, 'SpeechRecognition', { configurable: true, value: class { static available = async () => 'available'; onerror?: (e: object) => void; onend?: () => void; start() { setTimeout(() => { this.onerror?.({ error: 'not-allowed' }); this.onend?.(); }, 20); } stop() {} } }); });
  await day(page); await tapped(page); await expect(page.locator('.say .trouble')).toHaveText('I cannot hear you without the microphone. Typing works the same.'); await expect(bar(page)).not.toBeFocused();
});
