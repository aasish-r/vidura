// "How long will it take?" beside an answer, and the page of tasks by tags (docs/decisions/233, 234). Each begins on an empty app.
import { expect, type Page, test } from './errors.ts';
import { say } from './screens.ts';

const card = (page: Page) => page.locator('.takes'), task = (page: Page, name: string) => page.getByRole('main').locator('.task-row', { hasText: name });
/** The very first answer asks nothing, so something is said before. */
const begin = async (page: Page) => { await page.goto('/'); await say(page, 'Buy a stamp'); await expect(card(page)).toHaveCount(0); };

test('a new task is on the list at once, its length is asked beside the answer, and a tap or a figure of their own answers it', async ({ page }, info) => {
  await begin(page); await say(page, 'Fix the shelf'); await expect(card(page)).toContainText('How long will it take?'); await page.screenshot({ path: `pictures/${info.project.name}/TakesAsk.png` });
  for (const b of await card(page).getByRole('button').all()) expect((await b.boundingBox())!.height, 'a finger finds it').toBeGreaterThanOrEqual(44); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await card(page).getByRole('button', { name: '30m', exact: true }).click(); await expect(card(page)).toContainText('Noted: 30m.'); await expect(card(page).getByRole('button', { name: 'Skip' })).toHaveCount(0);
  await card(page).getByRole('button', { name: 'Undo' }).click(); await expect(card(page)).toContainText('How long will it take?'); await card(page).getByLabel('Other, in minutes').fill('50'); await card(page).getByRole('button', { name: 'Set' }).click(); await expect(card(page)).toContainText('Noted: 50m.');
  await page.goto('/#/tasks'); await task(page, 'Fix the shelf').getByRole('link').click(); await expect(page.getByRole('main')).toContainText('50 min');
});
test('skipped it is gone, also after a reload, and leaving it alone keeps nobody from going on', async ({ page }) => {
  await begin(page); await say(page, 'Fix the shelf'); const at = page.url(); await card(page).getByRole('button', { name: 'Skip' }).click(); await expect(card(page)).toContainText('Skipped.'); await page.goto('/#/tasks'); await expect(task(page, 'Fix the shelf')).toBeVisible(); await page.goto(at); await page.reload(); await expect(page.locator('.turn .voice')).toBeVisible(); await expect(card(page)).toHaveCount(0);
  await say(page, 'Mend the gate'); await expect(card(page)).toBeVisible(); await say(page, 'Oil the door'); await expect(card(page)).toContainText('Oil the door'); await page.goto('/#/tasks'); for (const x of ['Mend the gate', 'Oil the door']) await expect(task(page, x)).toBeVisible();
});
test('a plan leaves out what has no length, asks about it, and places it with the answer', async ({ page }) => {
  await begin(page); await say(page, 'Fix the shelf'); await expect(card(page)).toBeVisible(); await say(page, 'Plan my week'); await expect(page.locator('.turn .voice')).toContainText('2 have no length yet, so I left them out.'); await expect(card(page)).toContainText('How long will it take?'); await card(page).getByRole('button', { name: '15m', exact: true }).click(); await expect(card(page).locator('.takes-did')).toContainText(/Noted: 15m\. .*\d\d:\d\d|No gap/); await expect(card(page)).toContainText('How long will it take?');
});
test('Work is put on a task by a tap on its page, and the list under Work has it', async ({ page }) => {
  await begin(page); await page.goto('/#/tasks'); await task(page, 'Buy a stamp').getByRole('link').click(); await page.locator('.tags .add').click(); await page.locator('.could-tag').getByRole('button', { name: 'Work', exact: true }).click(); await expect(page.locator('.tags').getByRole('button', { name: 'Work', exact: true, pressed: true })).toBeVisible();
  await page.goto('/#/tasks'); await expect(task(page, 'Buy a stamp')).toHaveCount(0); await page.getByRole('navigation', { name: 'Show' }).getByRole('link', { name: /^Work/ }).click(); await expect(task(page, 'Buy a stamp')).toBeVisible();
});
test('the page by tags is switched off, and where it is tried it opens on everything, with each tag beside it', async ({ page }, info) => {
  await begin(page); const show = page.getByRole('navigation', { name: 'Show' }); await page.goto('/#/tasks'); await expect(show.getByRole('link', { name: /^Personal/ })).toBeVisible(); await expect(show.getByRole('link', { name: /^All/ })).toHaveCount(0);
  await task(page, 'Buy a stamp').getByRole('link').click(); await page.locator('.tags .add').click(); await page.getByLabel('Add a tag').or(page.locator('.new-tag input')).last().fill('Post office'); await page.keyboard.press('Enter'); await expect(page.locator('.tags').getByRole('button', { name: 'Post office', pressed: true })).toBeVisible();
  await page.evaluate(() => { localStorage.setItem('tags', 'try'); }); await page.goto('/#/tasks'); await page.reload(); for (const x of [/^All 1/, /^Work 0/, /^Post office 1/]) await expect(show.getByRole('link', { name: x })).toBeVisible(); await expect(task(page, 'Buy a stamp')).toBeVisible(); await page.screenshot({ path: `pictures/${info.project.name}/TasksByTag.png` });
  await show.getByRole('link', { name: /^Post office/ }).click(); await expect(page.locator('.line .voice')).toContainText('One under Post office'); await expect(task(page, 'Buy a stamp')).toBeVisible();
});
