// "Ask Amma to prepare tea" (the owner, 2 January 2027), walked by two people: Meera is asked who Amma is, taps Divya, and Divya finds the tea in the group and on no list of her own. Then the names where they can be changed, two groups, and the bar on Notes.
import { AxeBuilder } from '@axe-core/playwright';
import type { Browser } from '@playwright/test';
import { expect, type Page, test } from '../errors.ts';
import { account, at, button, goes, inside, isLetIn, joinsAs, ONE, say, says, SLOW, window_, world } from './google-played.ts';

const head = (p: Page) => p.getByRole('heading', { level: 1 }).last(), asks = (who: string, thing: string) => [{ do: 'task', what: `Ask ${who} to ${thing.toLowerCase()}`, who, shared: { how: 'ask', asks: who, things: [thing] } }];
test.beforeEach(async () => { await world('shipped'); await world('says', JSON.stringify({ 'Ask Amma to prepare tea': asks('Amma', 'Prepare tea'), 'Create a task to mom to buy milk': asks('mom', 'Buy milk'), 'mom should water the plants': asks('mom', 'Water the plants'), 'the blue door on Hill Road': [{ do: 'note', what: 'Blue door' }], 'delete the last one': [{ do: 'forget', id: 'S1' }] })); });
test.afterEach(async () => { await world('google'); await world('limits', JSON.stringify({ JOIN: 'invite', OPEN_FOR_ALL: 'choices' })); });
const wellMade = async (page: Page, name: string) => {
  const all = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze(); expect.soft(all.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), name).toEqual([]);
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${name}: cut off`).toBeLessThanOrEqual(0); if (process.env.SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); }
};
const newcomer = async (browser: Browser, more: object = {}) => { const context = await browser.newContext({ ...window_, ...(process.env.SHOTS ? { deviceScaleFactor: 2 } : {}), ...more }); await account(context); return { context, page: await context.newPage() }; };
const sent = async (page: Page): Promise<string> => { await page.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: async (x: { url: string }) => { (window as unknown as { sent: string }).sent = x.url; } }); }); await button(page, 'Send the link').click(); return page.evaluate(() => (window as unknown as { sent: string }).sent); };
async function makes(page: Page, name: string) { await goes(page, '#/groups'); await button(page, 'Make a group').click(); await page.getByLabel('What it is called').fill(name); const from = page.getByLabel('Your name, if you like'); if (await from.isVisible()) await from.fill('Meera'); await button(page, 'Make it').click(); await expect(head(page)).toHaveText(name, SLOW); }
/** Divya comes into the group that Meera has open. */
async function lets(meera: Page, divya: Page, group: string, first: boolean) {
  await button(meera, 'Invite somebody').click(); await expect(meera.locator('.code')).toBeVisible(SLOW); const link = await sent(meera); await divya.goto('about:blank'); await divya.goto(link); if (first) { await button(divya, 'Continue with Google').click(); await button(divya, 'Meera').click(); } await joinsAs(divya, 'Divya'); await isLetIn(meera, divya, 'Divya'); await expect(head(divya)).toHaveText(group, SLOW);
}

for (const [where, size] of [['phone', {}], ['laptop', { viewport: { width: 1280, height: 800 } }]] as const) test(`on a ${where}: "Who is Amma?" is asked once, the tea goes to the family, and mom is the same person from then on`, async ({ browser }) => {
  test.setTimeout(240_000);
  const a = await newcomer(browser, size), b = await newcomer(browser), meera = a.page, divya = b.page; await meera.goto(at(ONE)); await inside(meera); await makes(meera, 'Family'); await lets(meera, divya, 'Family', true);
  await goes(meera, '#/'); await say(meera, 'Ask Amma to prepare tea'); await expect(says(meera, 'Who is Amma? “Prepare tea” waits for your answer.')).toBeVisible(SLOW); await expect(button(meera, 'Amma is not in a group yet')).toBeVisible(); await expect(button(meera, 'Nobody here')).toBeVisible(); await wellMade(meera, `${where}-1-who`);
  await button(meera, 'Divya').click(); await expect(says(meera, 'Prepare tea: in Family now, Amma is asked. I know Divya as “Amma” now. Only you do.')).toBeVisible(SLOW); await expect(button(meera, 'Undo').first()).toBeVisible(); await wellMade(meera, `${where}-2-asked`);
  // Divya: in the group, and on her own list nothing.
  await goes(divya, '#/groups'); await divya.getByRole('link', { name: /Family/ }).click(); await expect(divya.locator('.shared-row .right')).toHaveText('you were asked', SLOW); await expect(divya.locator('body')).not.toContainText('Amma'); await wellMade(divya, `${where}-3-divya`); await goes(divya, '#/tasks'); await expect(head(divya)).toBeVisible(); await expect(divya.locator('main')).not.toContainText('Ask Amma');
  // "Mom" was never said before, and nothing is asked.
  await goes(meera, '#/'); await say(meera, 'Create a task to mom to buy milk'); await expect(says(meera, 'Buy milk: in Family now, Amma is asked.')).toBeVisible(SLOW); await wellMade(meera, `${where}-4-mom`);
  await goes(meera, '#/groups'); await meera.getByRole('link', { name: /Family/ }).click(); await meera.locator('.group-row').getByRole('button', { name: /Amma/ }).click(); await expect(meera.getByLabel('What you call them')).toHaveValue('Amma'); await wellMade(meera, `${where}-5-names`); await meera.getByLabel('What you call them').fill('Amma, Chintu'); await button(meera, 'Save').click(); await expect(meera.getByLabel('What you call them')).toHaveCount(0); expect(await world('holds', 'Chintu')).toEqual([]);
  // With a second group that both are in, it is asked which one.
  await makes(meera, 'Flat 402'); await lets(meera, divya, 'Flat 402', false); await goes(meera, '#/'); await say(meera, 'mom should water the plants'); await expect(says(meera, /for which group\?/).last()).toBeVisible(SLOW); await wellMade(meera, `${where}-6-which`); await button(meera, 'Flat 402').last().click(); await expect(says(meera, 'Water the plants: in Flat 402 now, Amma is asked.')).toBeVisible(SLOW);
  // The bar on Notes: a note is a note, and an order is done.
  await goes(meera, '#/notes'); await say(meera, 'the blue door on Hill Road'); await expect(says(meera, 'Noted. I will keep your words in Notes.')).toBeVisible(SLOW); await goes(meera, '#/notes'); await expect(meera.locator('.notes')).toContainText(/the blue door on Hill Road/i, SLOW); await wellMade(meera, `${where}-7-note`);
  await say(meera, 'delete the last one'); await expect(button(meera, 'Undo').first()).toBeVisible(SLOW); await wellMade(meera, `${where}-8-deleted`); await goes(meera, '#/notes'); await expect(meera.locator('main')).not.toContainText(/blue door/i);
  await a.context.close(); await b.context.close();
});
