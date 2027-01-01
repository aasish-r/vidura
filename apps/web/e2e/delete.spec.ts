// Deleting a task or a note (docs/decisions/243), from an empty app: where it stands and on its own page, at once and with Undo, by finger, by mouse and by keyboard.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { grow } from './screens.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' }), main = (page: Page) => page.locator('main'), button = (page: Page, name: string) => main(page).getByRole('button', { name, exact: true });
const tell = async (page: Page, words: string) => { await bar(page).fill(words); await page.keyboard.press('Enter'); };
const to = async (page: Page, hash: string) => { await page.evaluate((h) => { location.hash = h; }, hash); };
const picture = (page: Page, name: string) => page.screenshot({ path: `pictures/${test.info().project.name}/${name}.png` });
const TASK = 'Someone should ask the landlord about the heating', NAME = /landlord/i;
/** An empty app in which one task was said. */
const begun = async (page: Page, look: Look) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look); await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, TASK); await button(page, 'Yes, you may').click(); await expect(page.locator('ul.arriving > li').first()).toBeVisible();
};
const good = async (page: Page) => { expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing beside the page').toBe(true); expect((await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]); };
const row = (page: Page) => main(page).locator('.task-row').filter({ hasText: NAME });

test('on the page of tasks: deleted where it stands, undone in the same place, deleted again, and gone when the app is opened anew', async ({ page, look }) => {
  await begun(page, look); await to(page, '#/tasks'); await expect(row(page)).toHaveCount(1); await good(page); const del = main(page).getByRole('button', { name: /^Delete: .*landlord/i });
  // It is there to be seen, with nothing pointed at, drawn aside or pressed before, and as large as a finger.
  await expect(del).toBeInViewport({ ratio: 1 }); await expect(del).toHaveCSS('opacity', '1'); const box = (await del.boundingBox())!; expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44); await picture(page, 'TaskRowDelete'); await del.click();
  const line = main(page).locator('.gone .undone'); await expect(line).toHaveText(/^Deleted: .*landlord about the heating\.$/i); await expect(line).toBeFocused(); await expect(row(page)).toHaveCount(0); await good(page); await picture(page, 'TaskRowDeleted');
  await button(page, 'Undo').click(); await expect(row(page)).toHaveCount(1); await expect(row(page).getByRole('link')).toBeFocused();
  // By keyboard alone.
  await page.keyboard.press('Tab'); await expect(del).toBeFocused(); await page.keyboard.press('Enter'); await expect(line).toBeVisible(); await expect(row(page)).toHaveCount(0);
  await to(page, '#/notes'); await expect(page.locator('main .gone')).toHaveCount(0); await to(page, '#/tasks'); await expect(main(page)).toBeVisible(); await expect(row(page)).toHaveCount(0);
});

test('on its own page, reached from the day: the line stands where the task stood, and Undo brings the page back', async ({ page, look }) => {
  await begun(page, look); await to(page, '#/tasks'); await row(page).getByRole('link').click(); await expect(button(page, 'Delete')).toBeVisible(); await good(page); await picture(page, 'TaskDelete');
  await button(page, 'Delete').click(); const line = page.getByRole('heading', { name: /^Deleted: .*landlord about the heating\.$/i }); await expect(line).toBeFocused(); await good(page); await picture(page, 'TaskDeleted');
  await button(page, 'Undo').click(); await expect(page.locator('main .title h1')).toHaveText(NAME); await expect(button(page, 'Delete')).toBeVisible();
});

test('a note: from the list and from its page, with nothing asked before it', async ({ page, look }) => {
  await begun(page, look); await to(page, '#/notes'); await tell(page, 'The gate code changed'); await expect(page.locator('.turn .voice')).toHaveText('Noted.'); await to(page, '#/notes');
  const note = main(page).locator('.note-row').filter({ hasText: 'gate code' }), del = main(page).getByRole('button', { name: /^Delete: .*gate code/i }); await expect(note).toHaveCount(1); await expect(del).toBeInViewport({ ratio: 1 }); await good(page); await picture(page, 'NoteRowDelete'); await del.click(); await expect(note).toHaveCount(0); await expect(main(page).locator('.gone')).toContainText('Deleted: The gate code changed.'); await good(page);
  await button(page, 'Undo').click(); await expect(note).toHaveCount(1); await note.getByRole('link').click(); await expect(button(page, 'Delete')).toBeVisible(); await expect(button(page, 'Forget it')).toHaveCount(0); await button(page, 'Delete').click();
  await expect(page.getByRole('heading', { name: 'Deleted: The gate code changed.' })).toBeFocused(); await to(page, '#/notes'); await expect(note).toHaveCount(0);
});

test('said in the say bar: the note is gone with nothing asked, the line says for how long, and Undo brings it back', async ({ page, look }) => {
  await begun(page, look); await to(page, '#/notes'); await tell(page, 'The gate code changed'); await expect(page.locator('.turn .voice')).toHaveText('Noted.'); await to(page, '#/today'); await tell(page, 'Delete the note about the gate code');
  const line = page.locator('.turn .voice'); await expect(line).toHaveText('Deleted: The gate code changed. After thirty days it is gone for good.'); await expect(button(page, 'Forget it')).toHaveCount(0); await expect(button(page, 'Undo')).toBeVisible(); await good(page); await picture(page, 'NoteSaidDelete');
  const note = main(page).locator('.note-row').filter({ hasText: 'gate code' }), here = await page.evaluate(() => location.hash); await to(page, '#/notes'); await expect(page.getByPlaceholder('Write or say a note')).toBeVisible(); await expect(note).toHaveCount(0); await to(page, here); await button(page, 'Undo').click(); await to(page, '#/notes'); await expect(note).toHaveCount(1);
});

test('something that repeats asks once which, in the place itself, from the day and from the week', async ({ page, look }) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look); await page.goto('/?demo#/tasks'); await expect(main(page).locator('.task-row').first()).toBeVisible();
  await page.goto('/?demo#/week/2026-12-17'); const turn = main(page).locator('a[href*="%40"][href*="#/task/"]'); await expect(turn.first()).toBeAttached(); await page.goto(`/?demo${await turn.first().getAttribute('href')}`);
  await button(page, 'Delete').click(); const which = page.getByRole('group', { name: 'It repeats. Which shall go?' }); await expect(which).toBeFocused(); await good(page); await picture(page, 'TaskWhich'); await button(page, 'Keep it').click(); await expect(button(page, 'Delete')).toBeFocused();
  await button(page, 'Delete').click(); await which.getByRole('button', { name: /^Only / }).click(); await expect(page.getByRole('heading', { name: /, only .*The others stay\.$/ })).toBeFocused(); await button(page, 'Undo').click(); await button(page, 'Delete').click(); await button(page, 'All of them').click(); await expect(page.getByRole('heading', { name: /all of them/ })).toBeFocused();
});

test('under another tag, and in another place, nothing is said of it any more: what repeats stands there as ever', async ({ page, look }) => {
  test.skip(look !== 'light' && look !== 'laptop', 'the same in every look'); await page.goto('/?demo#/tasks'); const del = main(page).getByRole('button', { name: 'Delete: Groceries', exact: true }), row = main(page).locator('.task-row').filter({ hasText: 'Groceries' }); await expect(row).toHaveCount(1); await del.focus(); await page.keyboard.press('Enter');
  await main(page).getByRole('button', { name: /^Only / }).click(); await expect(main(page).locator('.gone')).toContainText('The others stay.'); await to(page, '#/tasks/tag:work'); await expect(main(page).locator('.gone')).toHaveCount(0); await to(page, '#/tasks'); await expect(row).toHaveCount(1); await expect(main(page).locator('.gone')).toHaveCount(0);
});
test('on the day: the same bin at the end of the row, the line where it stood, Undo, and one question for what repeats', async ({ page, look }) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look); await page.goto('/?demo'); const day = page.locator('.day').first(), del = day.getByRole('button', { name: 'Delete: Pay the electricity bill', exact: true }), bill = day.locator('.day-row').filter({ hasText: 'Pay the electricity bill' });
  await expect(del).toBeVisible(); await del.scrollIntoViewIfNeeded(); await expect(del).toBeInViewport({ ratio: 1 }); const box = (await del.boundingBox())!; expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); await picture(page, 'DayRowDelete');
  // The ring beside it is a target of its own.
  const ring = (await bill.locator('.ring input').boundingBox())!; expect(ring.x + ring.width).toBeLessThanOrEqual(box.x + 1);
  await del.click(); const line = day.locator('.gone .undone'); await expect(line).toHaveText('Deleted: Pay the electricity bill.'); await expect(line).toBeFocused(); await expect(bill).toHaveCount(0); await day.getByRole('button', { name: 'Undo', exact: true }).click(); await expect(bill).toHaveCount(1);
  // What is over, and the frame of the day, have none.
  for (const name of ['Run', 'Dinner', 'Wind down']) await expect(day.getByRole('button', { name: `Delete: ${name}`, exact: true })).toHaveCount(0);
  const call = day.getByRole('button', { name: 'Delete: Call Amma', exact: true }); if (await call.count()) { await call.click(); await expect(day.locator('.gone').or(day.getByRole('group', { name: 'It repeats. Which shall go?' })).first()).toBeVisible(); }
});
test('the bin beside a medicine asks whether it only stops or was a mistake, says that the history goes, and stopping it has its Undo', async ({ page, look }) => {
  test.skip(look !== 'light' && look !== 'laptop', 'the same words in every look'); await page.goto('/?demo#/tasks'); const bin = main(page).locator('.about-dose .row-del').first(); await expect(bin).toBeVisible(); const name = (await bin.getAttribute('aria-label'))!.replace('Delete: ', ''); await bin.click();
  const ask = page.getByRole('group', { name: 'Stop it, or was it written down by mistake?' }); await expect(ask.getByRole('button')).toHaveText(['Stop it and keep its history', 'Delete it and its history', 'Keep it']); await ask.getByRole('button', { name: 'Stop it and keep its history' }).click();
  await expect(main(page).locator('.gone .undone')).toHaveText(`${name} is off. It does not ring any more.`); await main(page).getByRole('button', { name: 'Undo', exact: true }).click(); await expect(main(page).getByRole('button', { name: `Delete: ${name}`, exact: true })).toHaveCount(1);
});
