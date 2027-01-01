// What the owner asked for on 31 December 2026, walked as a person does it: a notice taken off the bell, a task of a day that is over put on another one, and tags in any words.
import { expect, type Page, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { say } from './screens.ts';
import { playShell } from './wire.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });

const picture = (page: Page, project: string, name: string) => page.screenshot({ path: `pictures/${project}/${name}.png`, fullPage: true });
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'nothing runs out of the page').toBeLessThanOrEqual(0);
/** One that is on leads somewhere, so it is a link; one that could be put on is a button. */
const chip = (page: Page, name: string | RegExp, on: boolean) => (on ? page.locator('.tags').getByRole('link', { name }) : page.locator('.tags').getByRole('button', { name, pressed: false }));

test('a task is taken off the bell and stays a task, its Undo stands in its place, and a question can go as well', async ({ page }, info) => {
  await page.goto('/?demo#/bell'); const main = page.getByRole('main'), rows = main.locator('.bell-list .list-row'), all = main.getByRole('button', { name: /^Dismiss: / }); await expect(rows).toHaveCount(1); const before = await all.count(), name = (await rows.locator('.name').first().innerText()).split('\n')[0]; await picture(page, info.project.name, 'BellDismiss'); await fits(page);
  await rows.getByRole('button', { name: `Dismiss: ${name}` }).click(); await expect(rows).toHaveCount(0); await expect(main.getByText(`Off the list: ${name}`)).toBeVisible(); await picture(page, info.project.name, 'BellDismissed'); await fits(page);
  await page.goto('/?demo#/tasks'); await page.goto('/?demo#/bell'); await main.getByRole('button', { name: 'Undo' }).first().click(); await expect(rows).toHaveCount(1); await expect(main.getByText(/^Off the list/)).toHaveCount(0); await expect(all).toHaveCount(before); expect(before).toBe(2);
  await all.first().click(); await expect(all).toHaveCount(before - 1);
});

test('on a laptop a task from a day that is over, never ticked, is pulled to another day, and Undo puts it back', async ({ page, look }, info) => {
  test.skip(look !== 'laptop'); await page.goto('/?demo=2026-12-18T12:00'); const day = (d: string) => page.locator(`.day-column:has([data-day="${d}"])`), task = (d: string) => day(d).locator('.block', { hasText: 'Review: Q4 plan' });
  await expect(task('2026-12-17')).toHaveClass(/unmarked/); await expect(page.getByText(/Not placed yet/)).toHaveCount(0); await picture(page, info.project.name, 'WeekUnmarked'); const from = (await task('2026-12-17').boundingBox())!, to = (await day('2026-12-19').boundingBox())!;
  await page.mouse.move(from.x + 15, from.y + 10); await page.mouse.down(); await page.mouse.move(to.x + 15, from.y + 10, { steps: 6 }); await page.mouse.up(); await expect(task('2026-12-19')).toHaveCount(1); await expect(task('2026-12-17')).toHaveCount(0);
  await page.getByRole('main').getByRole('button', { name: 'Undo' }).click(); await expect(task('2026-12-17')).toHaveCount(1); await expect(task('2026-12-19')).toHaveCount(0);
});

test('from an empty app: a task gets tags in any words, a note is found under one of them, and the plus takes one off as well', async ({ page }, info) => {
  await page.goto('/'); await say(page, 'Remind me to water the plants'); await page.goto('/#/tasks'); await page.getByRole('link', { name: /Water the plants/ }).first().click(); const add = page.getByRole('button', { name: 'Add a tag' }), field = page.getByRole('textbox', { name: 'A tag, in your own words' });
  await add.click(); await expect(field).toBeFocused(); await picture(page, info.project.name, 'TaskTagField'); await fits(page); await field.fill('  #Balcony '); await page.keyboard.press('Enter'); await expect(chip(page, 'Balcony', true)).toBeVisible(); await expect(field).toHaveCount(0); await expect(add).toBeFocused();
  // What was used once is offered on the next one.
  await page.goto('/#/notes'); await say(page, 'Note: the blue pots leak'); await page.goto('/#/notes'); await page.getByRole('link', { name: /blue pots/ }).first().click(); await add.click(); await chip(page, 'Balcony', false).click(); await expect(chip(page, 'Balcony', true)).toBeVisible();
  await page.goto('/#/notes'); await page.getByRole('main').getByText('Balcony', { exact: true }).first().click(); await expect(page.getByRole('link', { name: /blue pots/ })).toBeVisible(); await picture(page, info.project.name, 'NotesTag'); await fits(page);
  await page.getByRole('link', { name: /blue pots/ }).first().click(); await add.click(); await page.getByRole('button', { name: 'Take off: Balcony' }).click(); await page.getByRole('button', { name: 'Close', exact: true }).click(); await expect(chip(page, 'Balcony', true)).toHaveCount(0);
});

test('a tag with the name of a goal puts the task under that goal, and says that it is one', async ({ page }, info) => {
  await page.goto('/?demo#/task/electricity'); await page.getByRole('button', { name: 'Add a tag' }).click(); await expect(chip(page, 'Goa trip goal', false)).toBeVisible(); await picture(page, info.project.name, 'TaskTags'); await fits(page);
  await page.getByRole('textbox', { name: 'A tag, in your own words' }).fill('goa trip'); await page.getByRole('button', { name: 'Add', exact: true }).click(); await expect(chip(page, 'Goa trip', true)).toBeVisible();
  const name = await page.locator('main h1').innerText(); await page.evaluate(() => { location.hash = '#/goal/goa'; }); await expect(page.getByRole('main').getByRole('link', { name: new RegExp(name.slice(0, 12)) }).first()).toBeVisible();
});

test('a photo shared to the phone app opens as a note, is drawn there by a tap, and is among the notes, once', async ({ page }, info) => {
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFElEQVR4nGP8z8DAwMDAxMDAwMAAAA0DAQGvZt8wAAAAAElFTkSuQmCC', size = Buffer.from(png, 'base64').length; await playShell(page);
  await page.addInitScript(({ png, size }) => {
    const c = (globalThis as unknown as { Capacitor: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }).Capacitor, was = c.nativePromise; c.nativePromise = async (p, m, o) => (p === 'Inbox' && m === 'bytes' ? { data: png, more: false } : was(p, m, o));
    if (!sessionStorage.getItem('shared')) { sessionStorage.setItem('shared', '1'); localStorage.setItem('inbox', JSON.stringify([JSON.stringify({ id: 'share:1', at: Date.now(), source: 'share', kind: 'file', body: { name: 'Fridge list.png', type: 'image/png', size } })])); }
  }, { png, size });
  await page.goto('/'); await expect(page.locator('main h1')).toHaveText('Fridge list'); await page.locator('.file-chip .file-name').click(); const img = page.locator('.file-open img'); await expect(img).toBeVisible(); expect(await img.evaluate((x: HTMLImageElement) => x.naturalWidth)).toBe(2); await picture(page, info.project.name, 'SharedPhoto'); await fits(page);
  expect(await page.evaluate(() => localStorage.getItem('inbox'))).toBe('[]'); await page.goto('/#/notes'); await expect(page.getByRole('link', { name: /Fridge list/ })).toHaveCount(1);
});
