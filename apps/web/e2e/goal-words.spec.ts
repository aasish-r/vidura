// Goals are words on the page of tasks, and the page is one list (docs/decisions/273). Each begins on an empty app.
import AxeBuilder from '@axe-core/playwright';
import { playedClock } from './clock.ts';
import { expect, type Page, test } from './errors.ts';
import { say } from './screens.ts';

const main = (page: Page) => page.getByRole('main'), task = (page: Page, name: string) => main(page).locator('.task-row', { hasText: name }), nav = (page: Page) => page.getByRole('navigation', { name: 'Show' }), word = (page: Page, name: RegExp) => nav(page).getByRole('link', { name });
const begin = async (page: Page) => { await playedClock(page, '2027-01-04T11:00'); await page.goto('/'); await say(page, 'Remind me to buy a stamp'); };
/** A goal is said, its page is opened from Track, and what is said there belongs to it. */
const goal = async (page: Page, name: string, ...tasks: string[]) => { await say(page, `Save 5000 a month for ${name}`); await page.goto('/#/track'); await main(page).getByRole('link', { name: new RegExp(name, 'i') }).first().click(); await expect(page).toHaveURL(/#\/goal\//); const at = new URL(page.url()).hash; for (const t of tasks) { await page.goto(`/${at}`); await expect(main(page).locator('h1')).toContainText(new RegExp(name, 'i')); await say(page, `Remind me to ${t}`); } return at.split('/')[2]; };
const good = async (page: Page) => { expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'nothing is wider than the screen').toBeLessThanOrEqual(0); expect((await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]); };
const names = (page: Page) => main(page).locator('.task-row .name').allInnerTexts();

test('a goal is said, two tasks are added to it, and its word shows only them, leads to its page and keeps them through a new name', async ({ page }, info) => {
  await begin(page); const id = await goal(page, 'Goa trip', 'book the flights by Friday', 'ask for leave by Thursday'); await page.goto('/#/tasks'); await expect(nav(page).getByRole('link')).toHaveText([/^All 3$/, /^Work 0$/, /^Goa trip 2$/, /^Shared/]);
  await expect(main(page).locator('section')).toHaveCount(1); await expect(main(page).getByRole('heading', { level: 2 })).toHaveText(['Later']); expect(await names(page)).toEqual(['Ask for leave', 'Book the flights', 'Buy a stamp']); await expect(task(page, 'Ask for leave').locator('.row-tags')).toHaveText('Goa trip'); await expect(task(page, 'Buy a stamp').locator('.row-tags')).toHaveCount(0); await good(page);
  await word(page, /^Goa trip/).click(); await expect(page).toHaveURL(new RegExp(`#/tasks/${id}$`)); await expect(word(page, /^Goa trip/)).toHaveAttribute('aria-current', 'page'); await expect(main(page).locator('.task-row')).toHaveCount(2); await expect(main(page).locator('.row-tags')).toHaveCount(0); await expect(main(page).locator('.line')).toContainText('Two under Goa trip'); await good(page);
  await say(page, 'Remind me to choose a place to stay'); await page.goto(`/#/tasks/${id}`); await expect(main(page).locator('.task-row')).toHaveCount(3); await page.reload(); await expect(main(page).locator('.task-row')).toHaveCount(3);
  // Ticked in place, and the word counts at once. Undo is the same ring.
  const ring = main(page).getByRole('checkbox', { name: 'Done: Ask for leave' }); await ring.check(); await expect(word(page, /^Goa trip 2/)).toBeVisible(); await expect(ring).toBeChecked(); expect((await names(page))[0]).toBe('Ask for leave'); await ring.uncheck(); await expect(word(page, /^Goa trip 3/)).toBeVisible();
  const open = main(page).getByRole('link', { name: 'Open the goal' }); expect((await open.boundingBox())!.height).toBeGreaterThanOrEqual(info.project.name.endsWith('laptop') ? 40 : 44); await open.click(); await expect(page).toHaveURL(new RegExp(`#/goal/${id}$`)); await page.goBack(); await expect(word(page, /^Goa trip/)).toHaveAttribute('aria-current', 'page');
  // By keyboard alone: from All to the word and into its list.
  await page.goto('/#/tasks'); await expect(main(page).locator('.task-row')).toHaveCount(4); await word(page, /^Goa trip/).focus(); await page.keyboard.press('Enter'); await expect(main(page).locator('.task-row')).toHaveCount(3);
});

test('many goals on a phone: an arrow says that the row goes on and pushes it, each word can be reached, and a laptop shows them all', async ({ page }, info) => {
  const laptop = info.project.name.endsWith('laptop'); await begin(page); const all = ['Goa trip', 'New kitchen', 'Running club', 'Learning Tamil', 'Music lessons']; for (const g of all) await goal(page, g, `think about ${g.toLowerCase()}`); await page.goto('/#/tasks'); await expect(nav(page).getByRole('link')).toHaveCount(8); const left = page.locator('.chips-more.to-left'), right = page.locator('.chips-more.to-right'), last = nav(page).getByRole('link').last();
  if (laptop) { await expect(page.locator('.chips-more')).toHaveCount(0); for (const a of await nav(page).getByRole('link').all()) await expect(a).toBeInViewport({ ratio: 1 }); await good(page); return; }
  await expect(right).toBeVisible(); await expect(left).toHaveCount(0); await good(page); for (let i = 0; i < 6 && await right.count(); i++) { const was = await nav(page).evaluate((n) => n.scrollLeft); await right.click(); await expect.poll(() => nav(page).evaluate((n) => n.scrollLeft)).toBeGreaterThan(was); await page.waitForTimeout(200); } await expect(right).toHaveCount(0); await expect(left).toBeVisible(); await expect(last).toBeInViewport({ ratio: 1 });
  for (const g of all) { await word(page, new RegExp(`^${g}`)).click(); await expect(word(page, new RegExp(`^${g}`))).toHaveAttribute('aria-current', 'page'); await expect(word(page, new RegExp(`^${g}`))).toBeInViewport({ ratio: 1 }); await expect(main(page).locator('.task-row')).toHaveCount(1); }
});

test('with a long list nothing stands below the field, or can be tapped there, at the top, in the middle and at the end', async ({ page }) => {
  test.setTimeout(90_000); await begin(page); for (let i = 1; i <= 21; i++) await say(page, `Remind me to sort box ${i}`); await page.goto('/#/tasks'); await expect(main(page).locator('.task-row')).toHaveCount(22);
  for (const part of [0, 0.5, 1]) {
    await page.evaluate((p) => { scrollTo(0, p * (document.scrollingElement!.scrollHeight - innerHeight)); }, part); await page.waitForTimeout(150);
    const under = await page.evaluate(() => { const box = document.querySelector('.say textarea')!.getBoundingClientRect(), hits: string[] = []; for (let y = Math.ceil(box.top); y < innerHeight; y += 6) for (let x = 4; x < innerWidth; x += 24) { const e = document.elementFromPoint(x, y)?.closest('main .task-row'); if (e) hits.push(`${x},${y} ${e.textContent}`); } return hits; }); expect(under, `at ${part}`).toEqual([]);
  }
  const last = main(page).locator('.task-row').last(), row = (await last.boundingBox())!, field = (await page.locator('.say textarea').boundingBox())!; expect(row.y + row.height, 'the last one stands clear above the field').toBeLessThanOrEqual(field.y); await last.getByRole('checkbox').check(); await expect(last).toHaveClass(/ticked/);
});
