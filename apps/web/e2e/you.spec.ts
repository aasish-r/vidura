// The promises of Notes and You, and of the page about privacy, tested in a real browser.
import { readFile } from 'node:fs/promises';
import { test as base, expect, type Page } from '@playwright/test';
import type { Look } from './playwright.config.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look !== 'light', 'behaviour does not change with the look'));
const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' });
const tell = async (page: Page, words: string) => { await bar(page).fill(words); await page.keyboard.press('Enter'); };

test('what is written on Notes is a note, and it can be changed and forgotten', async ({ page }) => {
  await page.goto('/?demo#/notes');
  await expect(page.getByRole('link', { name: 'Goa: places Asha mentioned', exact: false })).toBeVisible();
  await tell(page, 'Paint the balcony door green');
  await expect(page.locator('.turn .voice')).toHaveText('Kept as a note.');
  await page.getByRole('link', { name: 'Notes', exact: true }).click();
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
  await page.locator('a.used').click();
  const row = page.locator('.used-row').filter({ hasText: 'I never regret an evening with Asha.' });
  await row.getByRole('button').first().click();
  await row.getByRole('button', { name: 'Right, but not for this' }).click();
  await expect(page.getByText('You said: not for this')).toBeVisible();
  await expect(row).toHaveCount(0);
});

test('"What can you do?" puts a sentence in the bar and never sends it', async ({ page }) => {
  await page.goto('/?demo');
  await tell(page, 'What can you do?');
  const first = page.locator('.could button').first(), words = await first.textContent();
  await first.click();
  await expect(bar(page)).toHaveValue(words!);
  await expect(page.locator('.turn .said')).toHaveText('What can you do?');
});

test('"Give me everything" saves a page a person can read and a file for programs, both made here', async ({ page }) => {
  await page.goto('/?demo#/you');
  const asked: string[] = [];
  await page.getByRole('button', { name: 'Give me everything', exact: false }).click();
  page.on('request', (r) => { if (!r.url().startsWith('blob:')) asked.push(r.url()); });
  const save = async (name: string) => { const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name }).click()]); return { name: d.suggestedFilename(), text: await readFile(await d.path(), 'utf8') }; };
  const read = await save('Save the page to read'), data = await save('Save the file for programs');
  expect(read.name).toMatch(/^vidura-.*\.html$/);
  expect(read.text).toContain('Goa: places Asha mentioned');
  expect(read.text).not.toContain('<script');
  expect(data.name).toMatch(/^vidura-.*\.json$/);
  expect((JSON.parse(data.text) as { records: unknown[] }).records.length).toBeGreaterThan(100);
  expect(asked, 'nothing was sent anywhere').toEqual([]);
});

/** Where these words can be read by somebody who picks up the device: every file and every store of this address. */
const holding = (page: Page, words: string) => page.evaluate(async (words) => {
  const out: string[] = [];
  const walk = async (dir: FileSystemDirectoryHandle) => {
    for await (const h of (dir as unknown as { values(): AsyncIterable<FileSystemHandle> }).values()) {
      if (h.kind === 'directory') await walk(h as FileSystemDirectoryHandle);
      else if ((await (await (h as FileSystemFileHandle).getFile()).text()).includes(words)) out.push(h.name);
    }
  };
  await walk(await navigator.storage.getDirectory());
  for (const s of [localStorage, sessionStorage]) for (let i = 0; i < s.length; i++) if (s.getItem(s.key(i)!)!.includes(words)) out.push(s.key(i)!);
  return out;
}, words);

test('"Forget everything" does nothing until its own button is pressed, and then nothing is left on the device', async ({ page }) => {
  await page.goto('/#/tasks');
  await tell(page, 'Buy a ladder by Friday');
  await expect(page.locator('.turn .voice')).toBeVisible();
  await page.goto('/#/you');
  await page.getByRole('button', { name: 'Forget everything', exact: false }).click();
  await expect(page.getByRole('button', { name: 'Keep it all' })).toBeVisible();
  await page.getByRole('button', { name: 'Keep it all' }).click();
  expect(await holding(page, 'ladder'), 'or finding nothing afterwards would prove nothing').not.toEqual([]);
  await tell(page, 'Forget everything');
  await page.getByRole('button', { name: 'Forget everything' }).click();
  await expect(page.getByRole('button', { name: 'Begin again' })).toBeVisible();
  await expect(bar(page)).toHaveCount(0);
  expect(await holding(page, 'ladder')).toEqual([]);
  await page.getByRole('button', { name: 'Begin again' }).click();
  await expect(page.getByText('Nothing yet.', { exact: false })).toBeVisible();
  await expect(page.getByText('ladder')).toHaveCount(0);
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

test('You leads to the privacy page, and it leads back', async ({ page }) => {
  await page.goto('/?demo#/you');
  await page.getByRole('link', { name: 'Privacy, in plain words' }).click();
  await expect(page.getByRole('heading', { name: 'Privacy, in plain words' })).toBeVisible();
  await page.getByRole('link', { name: 'Vidura', exact: true }).click();
  await expect(bar(page)).toBeVisible();
});
