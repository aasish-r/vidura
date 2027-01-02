// Two sentences that were switched on, on 1 January 2027, each from an empty app to its effect and back: hours for this week alone (docs/decisions/257), and a medicine that was typed in by mistake (docs/decisions/255). Only the clock and the AI are played.
import { playedClock } from './clock.ts';
import { expect, type Page, test } from './errors.ts';

const main = (page: Page) => page.locator('main'), voice = (page: Page) => page.locator('.turn .voice').first(), picture = (page: Page, project: string, name: string) => page.screenshot({ path: `pictures/${project}/${name}.png`, fullPage: true });
const tell = async (page: Page, words: string) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(main(page)).toContainText(words); };
const begin = async (page: Page) => { await playedClock(page, '2026-12-28T08:00'); await page.goto('/'); await page.getByRole('button', { name: 'Madam' }).click(); }, here = (page: Page) => page.evaluate(() => location.hash), to = (page: Page, hash: string) => page.evaluate((h) => { location.hash = h; }, hash);

test('"This week I work until 7" is on the page of this week, the next one and the usual hours stay, and Undo takes it back', async ({ page }, info) => {
  await begin(page); await tell(page, 'I work Monday to Friday, 9 to 5'); await expect(voice(page)).toContainText('09:00 to 17:00'); await tell(page, 'This week I work until 7');
  await expect(voice(page)).toHaveText('This week until 19:00. From Monday as before.'); const answer = await here(page); await picture(page, info.project.name, 'HoursThisWeek');
  const week = async (day: string, has: string, not: string) => { await to(page, `#/week/${day}`); await expect(main(page)).toContainText(has); await expect(main(page)).not.toContainText(not); };
  await week('2026-12-28', '19:00', '17:00'); await picture(page, info.project.name, 'WeekLonger'); await week('2027-01-04', '17:00', '19:00');
  await to(page, answer); await main(page).getByRole('button', { name: 'Undo', exact: true }).first().click(); await week('2026-12-28', '17:00', '19:00'); await week('2027-01-04', '17:00', '19:00');
});
test('"From February I work 10 to 6, and on Friday until 1" leaves the weeks until then alone, gives Friday its own hours, and Undo takes it back', async ({ page }, info) => {
  await begin(page); await tell(page, 'I work Monday to Friday, 9 to 5'); await expect(voice(page)).toContainText('09:00 to 17:00'); await tell(page, 'From February I work 10 to 6, and on Friday until 1');
  await expect(voice(page)).toHaveText('Work, Monday to Thursday, 10:00 to 18:00, and Friday, 10:00 to 13:00, from Mon 1 Feb. Until then as before.'); const answer = await here(page); await picture(page, info.project.name, 'HoursLater');
  const week = async (day: string, has: string[], not: string) => { await to(page, `#/week/${day}`); for (const x of has) await expect(main(page)).toContainText(x); await expect(main(page)).not.toContainText(not); };
  await week('2026-12-28', ['17:00'], '18:00'); await week('2027-02-01', ['18:00', '13:00'], '17:00'); await picture(page, info.project.name, 'WeekLater');
  await to(page, answer); await main(page).getByRole('button', { name: 'Undo', exact: true }).first().click(); await week('2027-02-01', ['17:00'], '18:00');
});
test('a tablet typed in by mistake is asked about before it goes, kept when they say so, and Undo brings it back; one that is not taken any more is a stop, with nothing asked', async ({ page }, info) => {
  const row = main(page).locator('.task-row', { hasText: 'Thyronorm' }), button = (name: string) => main(page).getByRole('button', { name, exact: true }), rows = async (n: number) => { await to(page, '#/tasks'); await expect(page.getByRole('navigation').first()).toBeVisible(); await expect(row).toHaveCount(n); };
  await begin(page); await tell(page, 'Thyronorm at 8 pm every day'); await expect(main(page)).toContainText('20:00'); await rows(1);
  await tell(page, 'Delete Thyronorm, I typed that in by mistake'); await expect(main(page)).toContainText('stop it, or was it written down by mistake?'); const asked = await here(page); await picture(page, info.project.name, 'TypedWrongly'); await rows(1);
  await to(page, asked); await button('Delete it and its history').click(); await expect(button('Undo')).toBeVisible(); const gone = await here(page); await rows(0); await to(page, gone); await button('Undo').click(); await rows(1);
  await tell(page, 'I don\'t take Thyronorm any more'); await expect(main(page)).not.toContainText('by mistake?'); await expect(voice(page)).toContainText(/does not ring|is off/); await rows(0);
});
