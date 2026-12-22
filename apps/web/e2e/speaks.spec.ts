// The languages somebody speaks to Vidura: what the phone says it can hear, and what the person chose. The phone is played.
import { expect, type Page, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { playShell } from './wire.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look === 'zoomed' || look === 'narrow', 'the pictures of all pages are taken there'));

/** A phone set to English that has English and could fetch Hindi and Telugu. Tamil it does not know. */
async function phone(page: Page, mine: string[] = [], could = ['hi-IN', 'te-IN']) {
  await playShell(page);
  await page.addInitScript(({ mine, could }) => {
    const c = (globalThis as unknown as { Capacitor: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }).Capacitor, before = c.nativePromise, has = { here: ['en-IN'], could, mine };
    c.nativePromise = async (p, m, o) => {
      if (p !== 'Speech') return before(p, m, o);
      if (m === 'languages') return structuredClone(has);
      if (m === 'speaks') { has.mine = (o as { languages: string[] }).languages; return {}; }
      if (m === 'fetch') { has.here.push(...has.could.filter((x) => has.mine.includes(x))); has.could = has.could.filter((x) => !has.here.includes(x)); return { there: true }; }
      return before(p, m, o);
    };
  }, { mine, could });
}
const card = (page: Page) => page.locator('.speaks');

test('somebody says once that they speak Telugu, and it is fetched only when they ask', async ({ page }, info) => {
  await phone(page); await page.goto('/?demo#/reads');
  await expect(card(page).getByRole('listitem')).toHaveCount(1);
  await expect(card(page).getByRole('listitem')).toContainText('English');
  await card(page).getByRole('combobox', { name: 'Add a language' }).selectOption({ label: 'Telugu' });
  const telugu = card(page).getByRole('listitem').filter({ hasText: 'తెలుగు' });
  await expect(telugu).toContainText('Not on this phone yet');
  await card(page).scrollIntoViewIfNeeded();
  await page.screenshot({ path: `pictures/${info.project.name}/Speaks.png`, fullPage: true });
  await telugu.getByRole('button', { name: 'Fetch it' }).click();
  await expect(telugu).toContainText('Heard on this phone');
  await card(page).getByRole('button', { name: 'Leave out English' }).click();
  await expect(card(page).getByRole('listitem')).toHaveCount(1);
  await expect(card(page).getByRole('button', { name: /Leave out/ })).toHaveCount(0);   // one always stays
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('a language the phone cannot hear is said to be one, and is not offered', async ({ page }) => {
  await phone(page, ['ta-IN', 'en-IN']); await page.goto('/?demo#/reads');
  await expect(card(page).getByRole('listitem').filter({ hasText: 'Tamil' })).toContainText('This phone cannot hear it. Your keyboard may, and typing works.');
  await expect(card(page).getByRole('option', { name: 'Tamil' })).toHaveCount(0);
});

test('on a phone like the Pixel 7, whoever speaks Telugu reads before the list that it is not heard, and what does work', async ({ page }, info) => {
  await phone(page, [], ['hi-IN', 'fr-FR', 'de-DE']); await page.goto('/?demo#/reads');
  const says = card(page).getByText('This phone cannot hear Telugu, Tamil, Kannada, Malayalam, Marathi, Bangla, Gujarati, or Punjabi. The microphone on your keyboard may. Its maker then decides where your voice goes, not Vidura. Typing works in either script.'), list = card(page).getByRole('combobox');
  await expect(says).toBeVisible(); await expect(card(page).getByRole('option', { name: 'Telugu' })).toHaveCount(0); await expect(card(page).getByRole('option', { name: 'Hindi' })).toHaveCount(1);
  expect((await says.boundingBox())!.y).toBeLessThan((await list.boundingBox())!.y);
  await card(page).scrollIntoViewIfNeeded(); await page.screenshot({ path: `pictures/${info.project.name}/SpeaksPixel.png`, fullPage: true });
});

test('elsewhere no language of India is named', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'languages', { get: () => ['pt-BR'] }));
  await phone(page, ['pt-BR'], ['pt-BR', 'es-ES']); await page.goto('/?demo#/reads');
  await expect(card(page)).toContainText('This phone cannot hear a language that is not in the list. The microphone on your keyboard may.'); await expect(card(page)).not.toContainText('Telugu');
});

test('a browser, which cannot say what it hears, asks for nothing', async ({ page }) => {
  await page.goto('/?demo#/reads');
  await expect(page.getByRole('link', { name: /What leaves/ })).toBeVisible();
  await expect(card(page)).toHaveCount(0);
});
