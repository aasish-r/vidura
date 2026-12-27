// A file somebody handed over: opened with one tap, saved with another, and never run (#127). Between two browsers it is tried in world.spec.ts.
import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { expect, type Page, test as base, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }], ...usualWindow } as never);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFElEQVR4nGP8z8DAwMDAxMDAwMAAAA0DAQGvZt8wAAAAAElFTkSuQmCC', 'base64');
/** Handed over on Notes by the button in the bar. A picture becomes a note with the picture in it. */
async function hand(page: Page, name: string, mimeType: string, buffer: Buffer) {
  await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).click(); const window = page.waitForEvent('filechooser'); await page.locator('.clip').click(); await (await window).setFiles([{ name, mimeType, buffer }]);
}
async function kept(page: Page, name: string, mimeType: string, buffer: Buffer) {
  await page.goto('/'); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await expect(page.getByRole('textbox', { name: 'Tell Vidura, or ask' })).toBeVisible(); await page.evaluate(() => { location.hash = '#/notes'; }); await expect(page).toHaveURL(/#\/notes$/);
  await hand(page, name, mimeType, buffer); await page.locator('.note-row').getByRole('link').first().or(page.locator('main a', { hasText: name.replace(/\..*/, '') })).first().click(); const chip = page.locator('.file-open', { hasText: name }); await expect(chip).toBeVisible(); return chip;
}
test('a picture is opened on the page and shut again, saved as it was, and says that it is on this device only', async ({ page, look }) => {
  test.skip(look === 'laptop'); await page.addInitScript(() => { try { localStorage.setItem('files', 'try'); } catch { /* the empty page before ours */ } }); const chip = await kept(page, 'ladder.png', 'image/png', PNG); await expect(chip).toContainText('On this device only, until you have an account'); const open = chip.getByRole('button', { name: /^ladder\.png/ }); await open.click(); const img = chip.getByRole('img', { name: 'ladder.png' });
  await expect(img).toBeVisible(); expect(await img.evaluate((x: HTMLImageElement) => x.naturalWidth)).toBe(2); await open.click(); await expect(img).toHaveCount(0);
  const down = page.waitForEvent('download'); await chip.getByRole('button', { name: 'Save: ladder.png' }).click(); const got = await down; expect(got.suggestedFilename()).toBe('ladder.png'); expect(readFileSync(await got.path()).equals(PNG)).toBe(true); await expect(chip).toContainText('Saved with your downloads.');
  for (const b of await chip.getByRole('button').all()) { const box = (await b.boundingBox())!; expect(box.height).toBeGreaterThanOrEqual(44); } expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('a drawing that could hold a program is saved and never opened', async ({ page, look, context }) => {
  // The switch for files in the cloud is off here, as for everybody (191): nothing is said of where it lies.
  test.skip(look !== 'light'); const bad = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>document.title="run"</script></svg>'), chip = await kept(page, 'drawing.svg', 'image/svg+xml', bad), before = context.pages().length, down = page.waitForEvent('download'); await chip.getByRole('button', { name: /^drawing\.svg/ }).click();
  await expect(chip).not.toContainText(/device|cloud/); expect((await down).suggestedFilename()).toBe('drawing.svg'); expect(context.pages().length, 'no tab is opened for it').toBe(before); await expect(chip.getByRole('img')).toHaveCount(0);
});
