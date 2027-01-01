// Nobody gets in without signing in (decision 240), with our own servers and an invented Google. A device that held records already went straight in, and nothing written there ever reached another device (the owner, 31 December 2026).
import type { BrowserContext } from '@playwright/test';
import { expect, type Page, test } from '../errors.ts';
import { account, at, button, first, goes, google, hasTask, inside, ONE, say, SLOW, seen, THREE, TWO, window_, world } from './google-played.ts';
import { holds } from './held.ts';

test.afterEach(async () => { await world('google'); });
const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' }), HERE = 'There are records on this device that are not in your account yet.';
const again = async (page: Page, to = '', door = ONE) => { await page.goto('about:blank'); await page.goto(at(door, to)); };
/** Nothing but the page with the button: no bar, and no word of what is on the device. */
const shut = async (page: Page, what: string, words = /paint the fence/i) => { await expect(button(page, 'Continue with Google'), what).toBeVisible(SLOW); await page.waitForTimeout(400); await expect(bar(page), what).toHaveCount(0); await expect(page.getByRole('navigation'), what).toHaveCount(0); await expect(page.getByText(words), what).toHaveCount(0); };
/** A device from before the button: something was said on it and made a task, and it belongs to no account. */
async function alone(context: BrowserContext, words = 'Paint the fence', door = ONE) {
  await world('google'); const page = await context.newPage(); await page.goto(at(door)); await bar(page).fill(words); await page.keyboard.press('Enter'); await page.getByRole('button', { name: 'Make it a task' }).first().click(); await goes(page, '#/tasks'); await expect(page.getByRole('checkbox', { name: `Done: ${words}` })).toBeVisible(SLOW); return page;
}
/** Everything the page ever showed, over all its loads. */
async function watched(page: Page): Promise<string[]> {
  const said: string[] = []; await page.exposeFunction('wroteThis', (t: string) => { if (t && said.at(-1) !== t) said.push(t); });
  await page.addInitScript(() => { if (location.hostname === 'localhost') new MutationObserver(() => { (globalThis as unknown as { wroteThis(t: string): void }).wroteThis(document.body?.innerText ?? ''); }).observe(document, { childList: true, subtree: true, characterData: true }); }); return said;
}

for (const [look, viewport] of [['a phone', window_.viewport], ['a laptop', { width: 1360, height: 900 }]] as const) test(`${look}: a device with records and no account shows the one button at every address and in every window, also for a moment nothing else, and says that there are records`, async ({ browser }) => {
  const context = await browser.newContext({ ...window_, viewport }), page = await alone(context); await account(context); const said = await watched(page);
  for (const to of ['', '#/tasks', '#/you', '#/notes', '#/devices', '#/week', '#/bell', '#/day/2026-12-31', '?demo', '?demo=new#/tasks', 'with#x', `i#${await world<string>('invite')}`]) { await again(page, to); await shut(page, to); await expect(page.getByText(HERE), to).toBeVisible(); }
  await seen(page, `s1-${viewport.width}`); const second = await context.newPage(); await second.goto(at(ONE, '#/tasks')); await expect(second.getByRole('button').first()).toBeVisible(SLOW); await expect(second.getByText(/paint the fence/i)).toHaveCount(0); await second.close();
  for (const x of said) expect(x, 'not even for a moment').not.toMatch(/paint the fence|Tell Vidura/i);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0); await context.close();
});
test('until the records have answered, a device with records and no account shows the wordmark and nothing of a day', async ({ browser }) => {
  const context = await browser.newContext(window_), page = await alone(context); await account(context); const hold = await holds(page); await again(page);
  await expect(page.locator('#app > *').first(), 'the page is drawn').toBeVisible(SLOW); expect(await hold.knows(), 'there are records here').toBe(true); await expect(page.locator('main.opening')).toBeVisible(); await expect(bar(page)).toHaveCount(0); await expect(page.getByRole('navigation')).toHaveCount(0);
  await hold.free(); await shut(page, 'and then the button'); await context.close();
});
/** A picture, dropped on the page. Its name stands behind it too: the same bytes twice are one file. */
const drops = (page: Page, name: string) => page.evaluate((called) => { const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0)), called], called, { type: 'image/png' })); for (const kind of ['dragover', 'drop']) window.dispatchEvent(new DragEvent(kind, { dataTransfer: d, bubbles: true, cancelable: true })); }, name);
test('keys, a file dropped on the page and a changed address do nothing for somebody who is not signed in', async ({ browser }) => {
  const context = await browser.newContext({ ...window_, viewport: { width: 1360, height: 900 } }), page = await alone(context), kept = (name: string) => page.locator('main').getByText(name).first();
  // Whoever is let in can do it, or what follows proves nothing.
  await goes(page, '#/notes'); await drops(page, 'terrace.png'); await expect(kept('terrace')).toBeVisible(SLOW); await account(context); await again(page); await shut(page, 'before');
  await page.evaluate(() => { localStorage.setItem('signed-in', 'yes'); }); await page.reload(); await shut(page, 'a word on the device lets nobody in');
  await page.keyboard.press('/'); await page.keyboard.press('Control+z'); await goes(page, '#/notes'); await drops(page, 'balcony.png');
  await goes(page, '#/tasks'); await shut(page, 'after'); await page.waitForTimeout(1500);
  // What it did would be seen from the inside.
  await world('google'); await again(page, '#/notes'); await expect(kept('terrace')).toBeVisible(SLOW); await page.waitForTimeout(1000); await expect(kept('balcony')).toHaveCount(0); await hasTask(page, 'Paint the fence'); await context.close();
});
test('what was written on two devices apart is in one account after signing in, and both end with the same list', async ({ browser }) => {
  const context = await browser.newContext(window_), f = await account(context), one = await first(context); await say(one, 'Remind me to water the plants'); await hasTask(one, 'Water the plants');
  const two = await alone(context, 'Paint the fence', TWO); await account(context).then((g) => { g.files = f.files; }); await again(two, '', TWO); await shut(two, 'the second'); await inside(two); await hasTask(two, 'Paint the fence'); await hasTask(two, 'Water the plants');
  await again(one); for (const x of ['Paint the fence', 'Water the plants']) await hasTask(one, x); expect(f.files.size, 'one key for all').toBe(1);
  // Whoever was alone and has no account yet begins one, and brings along what is there.
  await context.close(); const other = await browser.newContext(window_), page = await alone(other, 'Order the cake', THREE); await account(other); await again(page, `i#${await world<string>('invite')}`, THREE); await shut(page, 'a new one', /order the cake/i); await google(page); await expect(page.getByText('Your records open with your Google account now').first()).toBeVisible(SLOW); await hasTask(page, 'Order the cake'); await other.close();
});
test('a no at Google, another account and no connection leave the records where they are, and nobody in', async ({ browser }) => {
  const context = await browser.newContext(window_), page = await alone(context), f = await account(context); await again(page);
  for (const [how, line] of [['no', 'You said no at Google.'], ['yes', 'Was it another account?']] as const) { f.how = how; await google(page); await expect(page.getByText(line).first()).toBeVisible(SLOW); await button(page, 'Not now').click(); await shut(page, how); }
  await context.route('**/v1/**', (r) => r.abort()); await again(page, `i#${await world<string>('invite')}`); await google(page); await button(page, /^(Not now|Go on)$/).click(SLOW); await shut(page, 'no connection'); await expect(page.getByText(HERE)).toBeVisible();
  await world('google'); await again(page); await hasTask(page, 'Paint the fence'); await context.close();
});
test('whoever is signed in gets in without a connection, with a server that says nothing and with one that is slow, and never sees the button', async ({ browser }) => {
  const context = await browser.newContext(window_); await account(context); const page = await first(context); await say(page, 'Remind me to water the plants'); await hasTask(page, 'Water the plants'); const said = await watched(page);
  await context.route('**/v1/**', (r) => r.abort()); await again(page); await hasTask(page, 'Water the plants'); await context.unroute('**/v1/**');
  await context.route('**/v1/**', () => { /* it never answers */ }); await again(page, '#/tasks'); await expect(page.getByText('Water the plants', { exact: true }).first()).toBeVisible(SLOW); await context.unroute('**/v1/**');
  await context.route('**/v1/**', (r) => r.fulfill({ status: 503, body: '' })); await again(page); await hasTask(page, 'Water the plants'); await page.waitForTimeout(3000); await expect(bar(page)).toBeVisible(); await context.unroute('**/v1/**');
  await page.evaluate(() => { localStorage.removeItem('signed-in'); }); await again(page); await hasTask(page, 'Water the plants');
  for (const x of said) expect(x).not.toMatch(/Continue with Google/); await context.close();
});
test('a device that was shut out says so and shows the button, at the next opening without a connection too; the same account brings it back with what was written there', async ({ browser }) => {
  const context = await browser.newContext(window_), f = await account(context), page = await first(context); await say(page, 'Remind me to water the plants'); const lost = await context.newPage(); await lost.goto(at(TWO)); await inside(lost); await hasTask(lost, 'Water the plants');
  await context.route(`**:${TWO}/v1/**`, (r) => r.abort()); await say(lost, 'Remind me to paint the fence');
  await goes(page, '#/devices'); await page.locator('.list-row').locator('a').nth(1).click(); await button(page, 'Shut it out').click(); await button(page, 'Meera').click(); await expect(page.getByText('Shut out. It can open nothing new.').first()).toBeVisible(SLOW);
  await context.unroute(`**:${TWO}/v1/**`); await again(lost, '', TWO); await expect(lost.getByRole('heading', { name: /This device was shut out from another one/ })).toBeVisible(SLOW); await shut(lost, 'shut out', /water the plants/i); await seen(lost, 's2-out');
  const said = await watched(lost); await context.route(`**:${TWO}/v1/**`, (r) => r.abort()); await again(lost, '#/tasks', TWO); await expect(lost.getByRole('heading', { name: /This device was shut out/ })).toBeVisible(SLOW); await context.unroute(`**:${TWO}/v1/**`); for (const x of said) expect(x).not.toMatch(/water the plants/i);
  // Another account does not bring it back.
  const mine = f.files; f.files = new Map(); await google(lost); await expect(lost.getByText('Your key is not in this Google account. Was it another one?').first()).toBeVisible(SLOW); await button(lost, 'Not now').click(); await shut(lost, 'another account', /water the plants/i); f.files = mine;
  await inside(lost); await hasTask(lost, 'Water the plants'); await hasTask(lost, 'Paint the fence'); await say(lost, 'Remind me to order the cake'); await hasTask(lost, 'Order the cake'); await again(page); for (const x of ['Paint the fence', 'Order the cake']) await hasTask(page, x); await context.close();
});
test('everything was forgotten from another device: this one says so, no account brings it back, and forgetting here makes room to begin anew', async ({ browser }) => {
  const context = await browser.newContext(window_); await account(context); const page = await first(context); await say(page, 'Remind me to water the plants'); const two = await context.newPage(); await two.goto(at(TWO)); await inside(two); await hasTask(two, 'Water the plants');
  await goes(page, '#/you'); await button(page, 'Forget everything').click(); await page.locator('.turn, .page-in').getByRole('button', { name: /^Forget everything/ }).first().click(); await button(page, 'Yes, forget it all').click(); await expect(page.getByRole('button', { name: 'Begin again' })).toBeVisible(SLOW);
  await again(two, '', TWO); await expect(two.getByRole('heading', { name: /Everything was forgotten from another device/ })).toBeVisible(SLOW); await shut(two, 'forgotten', /water the plants/i); await seen(two, 's3-forgotten'); await google(two); await expect(two.getByText('What this Google account opened was forgotten.').first()).toBeVisible(SLOW); await button(two, /^(Not now|Go on)$/).click();
  await button(two, 'Forget it').click(); await expect(two.getByText('nobody can bring them back')).toBeVisible(); await button(two, 'Forget it').click(); await button(two, 'Begin again').click(SLOW); await expect(button(two, 'Continue with Google')).toBeVisible(SLOW); await expect(two.getByText(HERE)).toHaveCount(0);
  await again(two, `i#${await world<string>('invite')}`, TWO); await inside(two); await context.close();
});
