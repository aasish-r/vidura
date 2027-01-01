// What an answer rests on, and putting it right there (docs/decisions/263), with the memories going along that are switched off in the product. The first walk begins on an empty app and goes through the real engine; only the AI is a stand-in.
import { expect, type Page, test } from './errors.ts';
import { emptyDay, say } from './screens.ts';
import { wire } from './wire.ts';

test.use({ ear: 'remembers' });
const main = (page: Page) => page.getByRole('main'), button = (page: Page, name: string | RegExp) => main(page).getByRole('button', { name }), fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'nothing runs out of the page').toBeLessThanOrEqual(0);
const picture = async (page: Page, project: string, name: string) => { await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `pictures/${project}/${name}.png`, fullPage: true }); await fits(page); };

test('from an empty app: told once, used in an answer, opened under it, deleted there, and the line that rested on it is gone', async ({ page }, info) => {
  await page.goto('/'); await emptyDay(page); await say(page, 'Asha dislikes concerts outdoors in the rain'); await say(page, 'Shall I go to the concert with Asha?'); const voice = page.locator('main .turn .voice'); await expect(voice).toContainText('Is it outdoors?');
  const used = button(page, 'Used 1 thing'); await expect(used).toHaveAttribute('aria-expanded', 'false'); await used.click(); const row = main(page).getByRole('link', { name: /Dislikes concerts outdoors/ }); await expect(row).toBeVisible(); await picture(page, info.project.name, 'UsedOpen');
  await main(page).getByRole('link', { name: 'All that went to the AI' }).click(); await page.locator('details.sent summary').click(); await expect(page.locator('details.sent pre')).toContainText(/K1 P1: Dislikes concerts outdoors/); await expect(page.locator('details.sent pre')).not.toContainText('Asha'); await page.goBack();
  await button(page, 'Used 1 thing').click(); await row.click(); await button(page, 'Change it').click(); await main(page).getByRole('textbox').first().fill('Loves concerts in the rain'); await button(page, 'Save').click(); await expect(main(page).getByText('Loves concerts in the rain').first()).toBeVisible();
  await page.goBack(); await expect(voice).toContainText('I have taken it back'); await expect(button(page, 'Used 1 thing')).toHaveCount(0); await picture(page, info.project.name, 'UsedTakenBack');
});
test('a choice says what it used and how many were left out, and names none of those', async ({ page }, info) => {
  const go = { to: 'note' as const, id: 'amma2' }, rows = [{ id: 'm1', name: 'Physiotherapy on Thursdays at five', note: 'You said, 4 March', go }, { id: 'm2', name: 'Arjun cooks on Thursdays', note: 'You said, 4 March', go }, { id: 'm3', name: 'You keep Thursday evenings free', note: 'I concluded this from 3 things you said', go }];
  const day = (id: string, name: string, from: string) => ({ id, name, time: { from } }), costs = (...all: string[]) => all.map((text) => ({ text, kind: 'moved' }));
  const futures = [{ key: 'go', label: 'Go', button: 'Go, and move the call', fits: true, when: 'Thursday 20 May', day: [day('a', 'Physiotherapy', '17:00'), day('b', 'Concert with Asha', '19:30')], costs: costs('Dinner at home', 'Amma’s call, to Friday'), lines: [] }, { key: 'stay', label: 'Stay in', button: 'Stay in', fits: true, when: 'Thursday 20 May', day: [day('a', 'Physiotherapy', '17:00'), day('c', 'Dinner at home', '20:00')], costs: costs('The concert with Asha'), lines: [] }];
  await wire(page, { views: { turn: { said: 'Asha has tickets for a concert on Thursday the 20th, half past seven. Can I go?', at: 'Tuesday, 16:42', line: 'It fits, madam, if you go straight from physiotherapy. Dinner at home and the call at nine would have to move.', quote: undefined, futures, used: { count: 3, title: 'Used 3 things', rows, left: '1 left out, as you asked.', go: { to: 'used', answer: 't1' } } } } });
  await page.goto('/?demo'); await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill('Can I see a film with Asha tonight? It is 600'); await page.keyboard.press('Enter'); await expect(main(page).getByText('1 left out, as you asked.')).toBeVisible(); await button(page, 'Used 3 things').click(); await expect(main(page).getByRole('link', { name: /Arjun cooks/ })).toBeVisible(); await page.setViewportSize({ width: page.viewportSize()!.width, height: 1100 }); await picture(page, info.project.name, 'UsedThree');
});
// Since 1 January 2027 this page says it in few words (the owner). How many at most, and which stay, belongs to the page about privacy: apps/web/test/privacy.test.ts holds that it comes with the switch.
test('what leaves says that memories go along, of what, and that the card does, and leads to the whole of it', async ({ page }, info) => {
  await page.goto('/#/leaves'); await expect(main(page).locator('.leaves > *').first()).toHaveText(/^Right now .*what you say goes to the AI, with what I remember about it/); await expect(main(page).getByText(/what I remember about all you name, your lines “Always with Vidura”/)).toBeVisible(); await expect(main(page).getByRole('link', { name: 'Privacy, in plain words' })).toHaveAttribute('href', /privacy/); await picture(page, info.project.name, 'LeavesMemories');
});
