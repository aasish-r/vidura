// "How long will it take?" beside an answer, and the page of tasks by tags (docs/decisions/233, 234). Each begins on an empty app.
import { playedClock } from './clock.ts';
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
  await begin(page); await page.goto('/#/tasks'); await task(page, 'Buy a stamp').getByRole('link').click(); await page.locator('.tags .add').click(); await page.locator('.could-tag').getByRole('button', { name: 'Work', exact: true }).click(); await expect(page.locator('.tags').getByRole('link', { name: 'Work', exact: true })).toBeVisible();
  await page.goto('/#/tasks'); await expect(task(page, 'Buy a stamp').locator('.row-tags')).toHaveText('Work'); await page.getByRole('navigation', { name: 'Show' }).getByRole('link', { name: /^Work/ }).click(); await expect(task(page, 'Buy a stamp')).toBeVisible();
});

// ---- The page of tasks by tags (docs/decisions/233)
const show = (page: Page, name: RegExp) => page.getByRole('navigation', { name: 'Show' }).getByRole('link', { name }), tasks = async (page: Page, at = '') => { await page.goto(`/#/tasks${at}`); await expect(show(page, /^All/)).toBeVisible(); };
const chip = (page: Page, name: string) => page.locator('.tags').getByRole('link', { name, exact: true });
const tag = async (page: Page, ...names: string[]) => { for (const n of names) { await page.getByRole('button', { name: 'Add a tag' }).click(); await page.getByRole('textbox', { name: 'A tag, in your own words' }).fill(n); await page.keyboard.press('Enter'); await expect(chip(page, n)).toBeVisible(); } };
const off = async (page: Page, name: string) => { await page.getByRole('button', { name: 'Add a tag' }).click(); await page.getByRole('button', { name: `Take off: ${name}` }).click(); await page.getByRole('button', { name: 'Close', exact: true }).click(); await expect(chip(page, name)).toHaveCount(0); };
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'nothing is wider than the screen').toBeLessThanOrEqual(0);
const picture = async (page: Page, project: string, name: string) => { await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `pictures/${project}/${name}.png` }); };

test('the page of tasks opens on everything, a tag gets its own list, and Work and Personal are gone', async ({ page }, info) => {
  await begin(page); await say(page, 'Oil the door'); await tasks(page); await expect(page.getByRole('navigation', { name: 'Show' }).getByRole('link')).toHaveText([/^All 2$/, /^Work 0$/, /^Shared/]); await expect(page.locator('.row-tags')).toHaveCount(0);
  await task(page, 'Buy a stamp').getByRole('link').click(); await tag(page, 'Post office'); await tasks(page); await expect(show(page, /^Post office 1/)).toBeVisible(); await expect(task(page, 'Buy a stamp').locator('.row-tags')).toHaveText('Post office'); await expect(task(page, 'Oil the door')).toBeVisible(); await fits(page); await picture(page, info.project.name, 'TagsAll');
  await show(page, /^Post office/).click(); await expect(show(page, /^Post office/)).toHaveAttribute('aria-current', 'page'); await expect(page.locator('.line .voice')).toContainText('One under Post office'); await expect(task(page, 'Buy a stamp')).toBeVisible(); await expect(task(page, 'Oil the door')).toHaveCount(0); await expect(page.locator('.row-tags'), 'the list says it already').toHaveCount(0);
  await show(page, /^Work/).click(); await expect(page.getByText('Nothing waiting here.')).toBeVisible(); await show(page, /^All/).click(); await expect(page.locator('main .task-row')).toHaveCount(2);
});
test('a tag is changed for another word and taken off again', async ({ page }) => {
  await begin(page); await tasks(page); await task(page, 'Buy a stamp').getByRole('link').click(); await tag(page, 'Post', 'Letters'); await off(page, 'Post');
  await tasks(page); await expect(show(page, /^Letters 1/)).toBeVisible(); await expect(show(page, /^Post/)).toHaveCount(0); await task(page, 'Buy a stamp').getByRole('link').click(); await off(page, 'Letters'); await tasks(page); await expect(show(page, /^Letters/)).toHaveCount(0); await expect(page.locator('.row-tags')).toHaveCount(0);
});
test('the last task under a tag is ticked: the page stays on that tag, and the tick taken off brings the task back', async ({ page }) => {
  await begin(page); await say(page, 'Oil the door'); await tasks(page); await task(page, 'Buy a stamp').getByRole('link').click(); await tag(page, 'Garden'); await tasks(page, '/tag:garden'); const ring = page.getByRole('main').getByRole('checkbox', { name: 'Done: Buy a stamp' }); await ring.check();
  await expect(show(page, /^Garden 0/)).toHaveAttribute('aria-current', 'page'); await expect(ring).toBeChecked(); await expect(task(page, 'Oil the door')).toHaveCount(0); await ring.uncheck(); await expect(show(page, /^Garden 1/)).toBeVisible(); await expect(ring).not.toBeChecked();
});
test('a long tag and many tags fit: the row is pushed aside on a phone, what is open is in sight, and a finger finds each', async ({ page }, info) => {
  const laptop = info.project.name.endsWith('laptop');
  const long = 'Everything for the house by the old river'.slice(0, 40), many = ['Garden', 'Amma', 'Post office', 'Bank', 'Letters', 'Kitchen', 'Travel']; await begin(page); await say(page, 'Oil the door'); await tasks(page); await task(page, 'Buy a stamp').getByRole('link').click(); await tag(page, long, ...many);
  await tasks(page); await task(page, 'Oil the door').getByRole('link').click(); await tag(page, 'Work'); await tasks(page); await fits(page); await expect(page.getByRole('navigation', { name: 'Show' }).getByRole('link')).toHaveCount(11); await picture(page, info.project.name, 'TagsMany');
  const own = task(page, 'Buy a stamp').locator('.row-tags > span'); await expect(own).toHaveCount(laptop ? 8 : 2); if (!laptop) await expect(own.last()).toHaveText('+7'); await expect(task(page, 'Buy a stamp').locator('.name')).toBeInViewport({ ratio: 1 });
  const last = page.getByRole('navigation', { name: 'Show' }).getByRole('link').nth(-2), name = (await last.innerText()).split(/\s/)[0]; await last.click(); await expect(show(page, new RegExp(`^${name}`))).toHaveAttribute('aria-current', 'page'); await page.reload(); await expect(show(page, new RegExp(`^${name}`))).toBeInViewport({ ratio: 1 }); await expect(task(page, 'Buy a stamp')).toBeVisible();
  for (const a of await page.getByRole('navigation', { name: 'Show' }).getByRole('link').all()) expect((await a.boundingBox())!.height).toBeGreaterThanOrEqual(laptop ? 40 : 48); await picture(page, info.project.name, 'TagsLast');
});
test('only what has the tag Work is planned into the hours of work', async ({ page }) => {
  await playedClock(page, '2026-12-21T08:00'); await begin(page); await say(page, 'I work Monday to Friday, 9 to 5'); for (const x of ['Write the report', 'Oil the door']) { await say(page, x); await card(page).getByRole('button', { name: '2h', exact: true }).click(); await expect(card(page).locator('.takes-did')).toBeVisible(); }
  await tasks(page); await task(page, 'Write the report').getByRole('link').click(); await tag(page, 'Work'); await say(page, 'Plan my week'); await expect(page.locator('.turn .voice')).toBeVisible();
  const at = async (name: string) => { await tasks(page); await task(page, name).getByRole('link').click(); const planned = page.locator('main .facts div', { hasText: 'Planned' }); await expect(page.locator('main h1')).toHaveText(name); await expect(planned).toContainText(/\d\d:\d\d/); return /(\d\d):\d\d/.exec(await planned.innerText())![1]; };
  const work = Number(await at('Write the report')), oil = Number(await at('Oil the door')); expect(work, 'the report lies in the hours of work').toBeGreaterThanOrEqual(9); expect(work).toBeLessThan(17); expect(oil < 9 || oil >= 17, `the door is oiled at ${oil}, outside them`).toBe(true);
});
