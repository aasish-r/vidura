// Somebody's first language is not heard on this phone, and another one of theirs is. Nobody listens before they say what they want. The phone is played, by the rule of `plan` in Speech.kt.
import { expect, type Page, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { playShell } from './wire.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look !== 'light' && look !== 'large' && look !== 'laptop', 'behaviour does not change with the rest'));
type Ears = { asked: string[][] };
/** The Pixel 7: English is there, Hindi can be fetched, and no Telugu. What was chosen stays over a reload, as on the phone. `asked`: what it was to listen for, each time it did. */
async function phone(page: Page, own: string[]) {
  await playShell(page);
  await page.addInitScript((own) => {
    type C = { nativePromise(p: string, m: string, o?: object): Promise<unknown>; nativeCallback(p: string, m: string, o: object, b: (d: object) => void): string };
    const c = (globalThis as unknown as { Capacitor: C }).Capacitor, promise = c.nativePromise, call = c.nativeCallback, here = ['en-IN'], could = ['hi-IN', 'fr-FR'], asked: string[][] = []; Object.assign(globalThis, { asked });
    const mine = () => { const s = localStorage.getItem('speaks'); return s ? s.split(',') : own; }, base = (t: string) => t.split('-')[0], has = (list: string[], t: string) => list.some((x) => base(x) === base(t));
    c.nativePromise = async (p, m, o) => { if (p === 'Speech' && m === 'languages') return { here, could, mine: mine() }; if (p === 'Speech' && m === 'speaks') { localStorage.setItem('speaks', (o as { languages: string[] }).languages.join()); return {}; } return promise(p, m, o); };
    c.nativeCallback = (p, m, o, b) => {
      if (m !== 'listen') return call(p, m, o, b);
      const all = mine(), possible = all.filter((t) => has([...here, ...could], t)), why = !possible.length ? 'none' : !has([...here, ...could], all[0]) ? 'other' : possible.some((t) => !has(here, t)) ? 'fetch' : '';
      if (why) { setTimeout(() => b({ ended: why }), 5); return '1'; } asked.push(possible); return call(p, m, o, b);
    };
  }, own);
}
const listened = (page: Page) => page.evaluate(() => (globalThis as unknown as Ears).asked);
const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' }), button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }), line = (page: Page) => page.locator('.say .trouble');
const day = async (page: Page) => { await page.goto('/?demo'); await expect(page.locator('.voice').first()).toBeVisible(); };

test('Telugu first and English second: it says so, listens for English when that is chosen, and does not ask again', async ({ page }, info) => {
  await phone(page, ['te-IN', 'en-IN']); await day(page); await button(page, 'Speak').click();
  await expect(line(page)).toContainText('This phone cannot hear Telugu.'); await expect(button(page, 'Use the keyboard')).toBeVisible();
  await expect(page.locator('[aria-live]').first()).toHaveText('This phone cannot hear Telugu. Listen for English. Use the keyboard.');
  expect(await listened(page), 'nobody listens before the answer').toEqual([]);
  await page.screenshot({ path: `pictures/${info.project.name}/OtherEar.png` });
  await button(page, 'Listen for English').click(); await expect(button(page, 'Stop listening')).toBeVisible(); await expect(line(page)).toHaveCount(0);
  expect(await listened(page)).toEqual([['en-IN']]);
  await day(page); await button(page, 'Speak').click(); await expect(button(page, 'Stop listening')).toBeVisible(); expect(await listened(page)).toEqual([['en-IN']]);
  await page.goto('/?demo#/reads'); await expect(page.locator('.speaks').getByRole('listitem')).toHaveCount(1); await expect(page.locator('.speaks').getByRole('listitem')).toContainText('English');
});

test('"Use the keyboard" puts the caret into the bar, and from then on the tap itself does', async ({ page, browserName }) => {
  await phone(page, ['te-IN', 'en-IN']); await day(page); await button(page, 'Speak').click(); await button(page, 'Use the keyboard').click();
  await expect(bar(page)).toBeFocused(); await page.keyboard.type('రేపు'); await expect(bar(page)).toHaveValue('రేపు'); await bar(page).fill('');
  await bar(page).evaluate((b: HTMLElement) => b.blur()); await button(page, 'Speak').click(); await expect(button(page, 'Listen for English')).toHaveCount(0); await expect(line(page)).not.toContainText('Telugu');
  if (browserName === 'webkit') return;                            // this WebKit is a private window and keeps nothing
  await page.waitForTimeout(200); await day(page); await button(page, 'Speak').click(); await expect(line(page)).toBeVisible(); await expect(button(page, 'Listen for English')).toHaveCount(0); expect(await listened(page)).toEqual([]);
});

test('English first and Telugu second: it listens for English, and nothing is asked', async ({ page }) => {
  await phone(page, ['en-IN', 'te-IN']); await day(page); await button(page, 'Speak').click();
  await expect(button(page, 'Stop listening')).toBeVisible(); await expect(line(page)).toHaveCount(0); expect(await listened(page)).toEqual([['en-IN']]);
});

test('Telugu alone: only the keyboard is offered', async ({ page }) => {
  await phone(page, ['te-IN']); await day(page); await button(page, 'Speak').click();
  await expect(line(page)).toBeVisible(); await expect(page.getByRole('button', { name: /Listen for/ })).toHaveCount(0); expect(await listened(page)).toEqual([]);
});

test('it is the same outside India, and all that can be heard is named', async ({ page }) => {
  await phone(page, ['is-IS', 'en-US', 'fr-FR']); await day(page); await button(page, 'Speak').click();
  await expect(line(page)).toContainText('This phone cannot hear Icelandic.'); await button(page, 'Listen for English and French').click();
  await expect(button(page, 'Fetch it'), 'French is not there yet, so it is fetched only after a yes').toBeVisible(); expect(await listened(page)).toEqual([]);
});

test('the tile leads to the same line, and does not listen either', async ({ page }) => {
  await phone(page, ['te-IN', 'en-IN']); await page.goto('/'); await expect(page.getByRole('button', { name: 'By my name' })).toBeVisible({ timeout: 15_000 });   // their own records: the example takes nothing from the phone
  await page.evaluate(() => (globalThis as unknown as { shell: { tile(): void } }).shell.tile());
  await expect(line(page)).toContainText('This phone cannot hear Telugu.'); expect(await listened(page)).toEqual([]);
});
