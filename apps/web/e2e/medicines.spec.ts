// Every medicine on one page under Body, from an empty app: one's own first, now and earlier, and each other person behind a tap. Only the clock is played.
import { playedClock } from './clock.ts';
import { expect, type Page, test } from './errors.ts';
import { medicinesOpen } from './opens.ts';

const picture = async (page: Page, project: string, name: string) => { await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `pictures/${project}/${name}.png`, fullPage: true }); };
const tell = async (page: Page, words: string) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('main')).toContainText(words); await expect(page.locator('.turn .voice, main h1').first()).toBeVisible(); };

test('from the health record to every medicine, to somebody else’s by their name, and "I took it" for one that is taken when needed', async ({ page }, info) => {
  await medicinesOpen(page); const to = await playedClock(page, '2026-12-20T07:00'), main = page.locator('main'); await page.goto('/'); await page.getByRole('button', { name: 'Madam' }).click(); await tell(page, 'Zorvex 20 mg at 8 am every day'); await to('2026-12-20T07:01'); /* so it is the first on the AI's list */ for (const x of ['Dolmar only when it hurts', "Amma's Telvana 80 mg at 9 pm every day", 'I took Pantorin from March to May 2025, the doctor said it has done its work']) await tell(page, x);
  await to('2026-12-28T10:00'); await page.reload(); await tell(page, 'Zorvex is 40 mg from now on, at 8 and at 20');
  await page.goto('/#/health'); await main.getByRole('link', { name: /^Medicines/ }).click(); await expect(page.getByRole('heading', { name: 'Medicines', exact: true })).toBeVisible();
  const now = main.locator('section', { has: page.getByRole('heading', { name: 'Now' }) }), before = main.locator('section', { has: page.getByRole('heading', { name: 'Earlier' }) }); await expect(now.locator('.med')).toHaveCount(2); await expect(now.locator('.med').first()).toContainText(/Zorvex.*40 mg.*Every day at 08:00 and 20:00.*since 28 Dec 2026.*20 mg, every day at 08:00, 20 Dec to 27 Dec 2026/); await expect(before).toContainText(/Pantorin.*Mar to May 2025.*“The doctor said it has done its work”/); await expect(main).not.toContainText('Telvana');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); await picture(page, info.project.name, 'MedicinesAll');
  await main.getByRole('link', { name: /^Amma/ }).click(); await expect(page.getByRole('heading', { name: "Amma's medicines" })).toBeVisible(); await expect(main).toContainText('Telvana'); await expect(main).not.toContainText('Zorvex'); await picture(page, info.project.name, 'MedicinesAmma'); await page.goBack();
  await main.getByRole('link', { name: /^Dolmar/ }).click(); const took = page.getByRole('button', { name: 'I took it' }); expect((await took.boundingBox())!.height).toBeGreaterThanOrEqual(info.project.name.endsWith('laptop') ? 36 : 44); await took.click(); await expect(main).toContainText('10:0'); await picture(page, info.project.name, 'MedicineNeeded'); await page.getByRole('button', { name: /^Undo/ }).click(); await expect(main).not.toContainText('10:0');
});
test('where a page cannot ring it says so under the question for the hour, before one is given', async ({ page }) => {
  await medicinesOpen(page); await playedClock(page, '2026-12-28T10:00'); await page.goto('/'); await page.getByRole('button', { name: 'Madam' }).click(); await tell(page, 'Calvita on Sundays'); await expect(page.locator('main')).toContainText('At what time shall Calvita ring?'); await expect(page.locator('main')).toContainText(/(?:This page cannot ring|Notifications are off, so nothing can ring)\. Please keep your usual alarm\./);
});
