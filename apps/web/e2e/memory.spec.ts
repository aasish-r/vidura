// What Vidura knows, as notes with the tag Memory (docs/decisions/260), walked as a person does it. The first walk begins on an empty app.
import { expect, type Page, test } from './errors.ts';
import { emptyDay, say } from './screens.ts';
import { wire } from './wire.ts';

const main = (page: Page) => page.getByRole('main'), button = (page: Page, name: string | RegExp) => main(page).getByRole('button', { name, exact: typeof name === 'string' }), link = (page: Page, name: string | RegExp) => main(page).getByRole('link', { name });
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'nothing runs out of the page').toBeLessThanOrEqual(0);
const picture = async (page: Page, project: string, name: string) => { await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `pictures/${project}/${name}.png`, fullPage: true }); await fits(page); };

test('from an empty app: told, found under Memory and on her page, and an allergy is asked about before it goes', async ({ page }, info) => {
  await page.goto('/'); await emptyDay(page); await say(page, 'Amma likes lilies'); await say(page, 'Amma is allergic to penicillin'); await expect(page.locator('main .said')).toContainText('penicillin'); await expect(page.locator('main .turn .voice')).toHaveText('I will remember that.');
  await page.goto('/#/notes'); await link(page, /things I remember/).click(); await expect(link(page, /Likes lilies/)).toBeVisible(); await picture(page, info.project.name, 'MemoryNew');
  await link(page, /penicillin/i).first().click(); await expect(main(page).getByText('“Amma is allergic to penicillin”').first()).toBeVisible(); await expect(button(page, 'Don’t bring up'), 'what warns is never kept quiet').toHaveCount(0);
  await button(page, /^Delete/).first().click(); await expect(main(page).getByText('This warns of something somebody must not have. Delete it all the same?')).toBeVisible(); await picture(page, info.project.name, 'MemoryWarns'); await button(page, 'Keep it').click(); await expect(main(page).getByText('This warns of something')).toHaveCount(0);
  await page.locator('main .tags').getByRole('link', { name: /^Amma/ }).click(); await expect(page.getByRole('heading', { name: 'Amma', level: 1 })).toBeVisible(); await expect(link(page, /penicillin/i)).toBeVisible(); await expect(page.getByRole('textbox', { name: /Tell me something about Amma|Tell Vidura/ })).toBeVisible(); await picture(page, info.project.name, 'PersonNew');
});
test('"Don’t bring up" takes it off the list, and it is found under its own line and may come back', async ({ page }, info) => {
  await page.goto('/?demo#/notes/tag:memory'); const first = link(page, /^She is up by five/); await expect(first).toBeVisible(); await page.goto('/?demo#/note/amma3'); await button(page, 'Don’t bring up').click(); await expect(button(page, 'You may bring it up again')).toBeVisible(); await expect(main(page).getByText('I do not bring this up', { exact: false })).toBeVisible(); await picture(page, info.project.name, 'MemoryQuiet');
  await page.evaluate(() => { location.hash = '#/notes/tag:memory'; }); await expect(first).toHaveCount(0); await link(page, '1 you asked me not to bring up').click(); await expect(first).toBeVisible(); await first.click(); await button(page, 'You may bring it up again').click(); await expect(button(page, 'Don’t bring up')).toBeVisible();
});
test('deleted on its page, it goes at once, and Undo brings it back where it was', async ({ page }) => {
  await page.goto('/?demo#/note/amma2'); await button(page, /^Delete/).first().click(); await expect(main(page).getByText(/^Deleted: Amma: She would rather be called/)).toBeVisible(); await button(page, 'Undo').click(); await expect(main(page).getByText('She would rather be called than messaged.').first()).toBeVisible();
});
test('what Vidura concluded shows what it stands on, with Right and Wrong', async ({ page }, info) => {
  const from = ['“Not on a Thursday, let’s say Friday.”', '“Told Divya another day. Thursdays are full.”', '“No dinner out tonight.”'].map((name, i) => ({ id: `f${i}`, name, note: ['25 March', '8 April', '22 April'][i], go: { to: 'said', id: `f${i}` } }));
  const went = await wire(page, { views: { note: { title: 'You keep Thursday evenings free.', memory: { source: 'I concluded this on 25 April from 3 things you said:', from, judge: true, quiet: false, card: false, foot: 'You can rewrite it. Then it is yours, and I no longer change it.', before: [], usedIn: [] } } }, run: { memory: { ok: true, change: 'c', line: 'Noted. I will not use it again.' } } });
  await page.goto('/?demo#/note/amma2'); await expect(button(page, 'Right')).toBeVisible(); await picture(page, info.project.name, 'MemoryConcluded'); await button(page, 'Wrong').click(); await expect(main(page).getByText('Noted. I will not use it again.')).toBeVisible(); await expect(button(page, 'Undo')).toBeVisible(); expect(went.ran).toContain('memory');
});
test('a name that two people have: it is asked which, and nothing is put on before that', async ({ page }) => {
  await wire(page, { run: { tag: { ok: false, line: 'Which Asha do you mean?', which: [{ id: 'a1', name: 'Asha', note: 'a friend' }, { id: 'a2', name: 'Asha', note: 'a cousin' }] } } });
  await page.goto('/?demo#/note/places'); await button(page, 'Add a tag').click(); await page.getByRole('textbox', { name: 'A tag, in your own words' }).fill('Asha'); await page.keyboard.press('Enter'); await expect(main(page).getByText('Which Asha do you mean?')).toBeVisible(); await expect(page.locator('.could-tag').getByRole('button')).toHaveText([/Asha\s*a friend/, /Asha\s*a cousin/]); await fits(page);
});
