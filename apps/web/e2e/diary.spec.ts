// Notes holds only notes, a line for the diary is one of them, and what Vidura could not use can be said once more from "All you said". Walked as a person does it, on an empty app.
import { expect, type Page, test } from './errors.ts';
import { emptyDay, say } from './screens.ts';

const ROUGH = 'Today was rough, but dinner with Amma helped', KAL = 'Kal bijli ka bill bharna hai', main = (page: Page) => page.getByRole('main'), link = (page: Page, name: string | RegExp) => main(page).getByRole('link', { name }), button = (page: Page, name: string | RegExp) => main(page).getByRole('button', { name });
const top = async (page: Page, word: string) => page.getByRole('navigation').getByRole('link', { name: word, exact: true }).first().click();
const picture = async (page: Page, project: string, name: string) => { await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `pictures/${project}/${name}.png` }); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'nothing runs out of the page').toBeLessThanOrEqual(0); };

test('a line for the diary is a note: it is there, is changed, is deleted, and comes back', async ({ page }, info) => {
  const shot = (name: string) => picture(page, info.project.name, name);
  await page.goto('/'); await emptyDay(page); await say(page, ROUGH); await expect(page.locator('main .turn .voice')).toHaveText('Kept.'); await expect(link(page, new RegExp(ROUGH))).toContainText('in Notes'); await shot('DiarySaid');
  await page.goto('/#/notes'); await expect(link(page, new RegExp(ROUGH))).toHaveCount(1); await expect(main(page).getByText('Your words')).toHaveCount(0); await expect(page.getByRole('link', { name: 'Diary', exact: true })).toBeVisible(); await shot('DiaryNotes');
  await page.getByRole('link', { name: 'Diary', exact: true }).click(); await link(page, new RegExp(ROUGH)).click(); await expect(page.getByRole('heading', { name: ROUGH })).toBeVisible(); await expect(page.locator('main .tags').getByRole('link', { name: /^Diary/ })).toBeVisible(); await shot('DiaryNote');
  await button(page, 'Change it').click(); await main(page).getByRole('textbox').first().fill(`${ROUGH} a lot`); await button(page, 'Save').click(); await expect(page.getByRole('heading', { name: `${ROUGH} a lot` })).toBeVisible();
  await button(page, /^Delete/).click(); await expect(page.getByRole('heading', { name: /^Deleted: / })).toBeVisible(); await button(page, 'Undo').click(); await expect(page.getByRole('heading', { name: `${ROUGH} a lot` })).toBeVisible();
});
test('what Vidura could not use has "Try again" under "All you said", on the same day, and is said as if it were said now', async ({ page }, info) => {
  await page.goto('/'); await emptyDay(page); await say(page, ROUGH); await say(page, KAL); await expect(page.locator('main .turn .voice')).toContainText('I work in English for now.'); await page.goto('/#/notes'); await expect(link(page, new RegExp(KAL))).toHaveCount(0);
  await page.goto('/#/today'); await page.getByRole('link', { name: 'All you said' }).click(); await expect(button(page, /^Try again/)).toHaveCount(1); const again = button(page, `Try again: ${KAL}`); await expect(again).toBeVisible(); expect((await again.boundingBox())!.height).toBeGreaterThanOrEqual(44); await picture(page, info.project.name, 'AllYouSaid');
  await again.click(); await expect(page.locator('main .said')).toHaveText(KAL); await expect(page.locator('main .turn .voice')).toContainText('I work in English for now.');
  await page.goto('/#/today'); await page.getByRole('link', { name: 'All you said' }).click(); await expect(main(page).getByText(KAL)).toHaveCount(2); await expect(button(page, /^Try again/), 'the old one is over, and the new one can be tried').toHaveCount(1);
});
test('"Read my diary of last week" shows the note', async ({ page }) => {
  await page.goto('/'); await emptyDay(page); await say(page, ROUGH); await say(page, 'Read my diary of last week'); await expect(link(page, new RegExp(ROUGH))).toHaveCount(1);
});
