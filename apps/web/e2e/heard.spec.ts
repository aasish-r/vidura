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
      await k.hears('Chai', 'Chai 20'); await k.pause();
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

test('what is typed again at once, letter by letter, is kept', async ({ page }) => {
  await open(page);
  await bar(page).pressSequentially('ok'); await page.keyboard.press('Enter');
  await bar(page).focus();
  await bar(page).pressSequentially('ok');
  await page.waitForTimeout(1200);
  await expect(bar(page)).toHaveValue('ok');
});

test('the Enter that accepts a word in a list of words does not send', async ({ page }) => {
  await open(page);
  await bar(page).fill('kal');
  await bar(page).evaluate((e) => e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, isComposing: true, bubbles: true, cancelable: true })));
  await expect(bar(page)).toHaveValue('kal');
  await expect(said(page)).toHaveCount(0);
});
