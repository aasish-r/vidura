// What repeats, on the page of tasks: one row, its next time, and a tick for the one turn that the row names. It begins on an empty app. Only the clock is played.
import { playedClock } from './clock.ts';
import { expect, type Page, test } from './errors.ts';
import { medicinesOpen } from './opens.ts';

const row = (page: Page, name: string) => page.getByRole('main').locator('.task-row', { hasText: name }), picture = async (page: Page, project: string, name: string) => { await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `pictures/${project}/${name}.png`, fullPage: true }); };
const tell = async (page: Page, words: string) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('main')).toContainText(words); await expect(page.locator('.turn .voice, .arriving, main h1').first()).toBeVisible(); };

test('a medicine and a task that repeat stand below the tasks, and a tick marks the turn of today, with Undo beside the next time', async ({ page }, info) => {
  await medicinesOpen(page); const to = await playedClock(page, '2026-12-28T18:00'); await page.goto('/'); await page.getByRole('button', { name: 'Madam' }).click(); for (const x of ['Buy a stamp', 'Oil the door']) await tell(page, x);
  await tell(page, 'Metformin at 8 pm every day'); await tell(page, 'Water the plants every day at 7 am');
  await page.goto('/#/tasks'); await expect(page.locator('main .task-row')).toHaveCount(4); await expect(row(page, 'Metformin')).toContainText('today 20:00'); await expect(row(page, 'Metformin').getByRole('checkbox'), 'before its hour nobody marks it by a slip').toHaveCount(0); for (const i of [0, 1]) await expect(page.locator('main .task-row').nth(i), 'the tasks stand above').toContainText(/stamp|door/); await picture(page, info.project.name, 'ComesAgain');
  await to('2026-12-28T20:05'); await page.reload(); const box = page.getByRole('checkbox', { name: 'Taken: Metformin, today 20:00' }); await expect(box).toBeVisible(); expect((await box.boundingBox())!.height, 'a finger finds it').toBeGreaterThanOrEqual(info.project.name.endsWith('laptop') ? 38 : 44); await picture(page, info.project.name, 'ComesAgainDue');
  await box.check({ force: true }); await expect(row(page, 'Metformin')).toContainText('tomorrow 20:00'); await expect(box).toHaveCount(0); await expect(page.locator('main .task-row').nth(2), 'it stays where it was under the finger').toContainText('Metformin'); const undo = page.getByRole('button', { name: 'Undo: Metformin' }); await expect(undo).toBeFocused(); await picture(page, info.project.name, 'ComesAgainTaken'); await undo.click(); await expect(box).toBeVisible(); await expect(undo).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Show' }).getByRole('link', { name: /^Medicine 1/ }).click(); await expect(page.locator('main .task-row')).toHaveCount(1); await expect(row(page, 'Metformin')).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); await picture(page, info.project.name, 'ComesAgainTag');
});
