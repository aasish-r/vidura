// One person, several browsers, and a server that is ours in every line: from the invite to a lost phone. Each door is a device of its own.
import { mayGo, mayGoAlready, taken } from './may-go.ts';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { BrowserContext } from '@playwright/test';
import { expect, type Page, test as base } from '../errors.ts';
import { account, google, inside } from './google-played.ts';
import { holds } from './held.ts';

/** WORLD moves all the ports together, so that the parts of this file can run beside each other: `WORLD=4270 … --shard=1/3`. */
const BASE = Number(process.env.WORLD ?? 4170), ONE = BASE + 11, TWO = BASE + 12, THREE = BASE + 13, SLOW = { timeout: 60_000 };
/** What only the test may do with the server: see world.mjs. */
const world = async <T>(name: string, more = ''): Promise<T> => { const r = await fetch(`http://localhost:${BASE + 10}/${name}/${encodeURIComponent(more)}`); if (!r.ok) throw new Error(await r.text()); return (await r.json()) as T; };

const test = base.extend<{ quiet: undefined }>({
  /** Playwright's WebKit windows are private ones, which keep nothing. A person's usual window has a folder of its own. */
  context: async ({ context, browserName, playwright, viewport, locale, timezoneId }, use) => {
    if (browserName !== 'webkit') { await use(context); return; }
    const usual = await playwright.webkit.launchPersistentContext(mkdtempSync(path.join(tmpdir(), 'usual-')), { viewport, locale, timezoneId, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await use(usual); await usual.close();
  },
  /** Nothing that a page's policy refuses, and no error, in any test. Afterwards the server and its doors are as they were. */
  quiet: [async ({ context }, use) => {
    const wrong: string[] = [];
    context.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|WebSocket connection/.test(m.text())) wrong.push(m.text()); });
    await use(undefined);
    for (const door of [ONE, TWO, THREE]) await world('mend', `${door}`);
    await world('google'); await world('mode', 'reads'); await world('key', 'yes'); await world('ends', '0'); await world('apart', '0'); await world('forgetHeard'); await world('limits', '{"LIMIT_READ":"1000"}'); await world('leak'); await world('forgetSent');
    expect(wrong, 'no error in any page').toEqual([]);
  }, { auto: true }],
});

const at = (door: number, place = '') => `http://localhost:${door}/${place}`;
/** What the page itself says. The same words stand once more in the line that is only heard. */
const says = (page: Page, words: string | RegExp) => page.locator('main').getByText(words).first();
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
/** An answer, or the question back. Only the AI reads what is said (#192), so whoever is asked for a yes gives it, but for the tests that ask what happens before one. */
const tell = async (page: Page, words: string) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice, .gutter-card .voice').first()).toBeVisible(); };
const say = async (page: Page, words: string) => { await tell(page, words); await mayGo(page, SLOW); };
const goes = (page: Page, hash: string) => page.evaluate((h) => { location.hash = h; }, hash);
const copied = (page: Page) => expect(page.locator('.title p')).toHaveText(/^Last locked copy: /, SLOW);
/** Is it among the tasks? */
const hasTask = async (page: Page, name: string, how: { timeout?: number } = SLOW) => { await goes(page, '#/tasks'); await expect(page.getByText(name, { exact: true }).first()).toBeVisible(how); };

/** An invite waits for the yes on its page (198). */
const USE = 'I am 18 or over. Use my invite', comes = async (page: Page, door = ONE, code?: string) => { await page.goto(at(door, `i#${code ?? await world<string>('invite')}`)); await button(page, USE).click(); };
/** A new person at door one, with an invite, one thing said, and its first locked copy made. */
async function begun(page: Page, said = say) {
  await taken(page, () => comes(page));
  await expect.poll(() => page.url()).toBe(at(ONE, ''));                    // the invite is out of the address at once
  await said(page, 'Remind me to water the plants');
  await goes(page, '#/devices');
  await copied(page);
}
/** The same with a Google account, which is how somebody has a second device. */
async function signedIn(context: BrowserContext): Promise<Page> {
  await account(context); const page = await context.newPage(); await page.goto(at(ONE, `i#${await world<string>('invite')}`)); await inside(page); await say(page, 'Remind me to water the plants'); await goes(page, '#/devices'); await copied(page); return page;
}
const comeIn = async (page: Page, door: number) => { await page.goto(at(door)); await inside(page); };

const arrived = () => expect.poll(async () => { const all = await world<string[]>('sent'); return all.length > 0 && await world<boolean>('lies', all.at(-1)!); }, { message: 'the newest box is in its row on the disk', timeout: 60_000 }).toBe(true);
/** The box that arrived last lies in the server's log, and none of these words lies anywhere on its disk, in any form we know. */
async function onlyLocked(...words: string[]) {
  await arrived(); for (const w of words) expect(await world('holds', w), `${w}, on the server`).toEqual([]);
}
test('the first two requests of a first minute are ended half-way: the page sends them again without a word, and the person notices nothing', async ({ context }) => {
  await world('ends', '2'); const page = await context.newPage(), sent: number[] = []; page.on('response', (r) => { if (r.url().endsWith('/v1/begin')) sent.push(r.status()); });
  await page.addInitScript(() => { const all: string[] = []; Object.assign(window, { stood: all }); new MutationObserver(() => { const t = document.body?.innerText ?? ''; if (t !== all.at(-1)) all.push(t); }).observe(document, { subtree: true, childList: true, characterData: true }); });
  await begun(page); expect(sent).toEqual([502, 502, 200]); expect((await page.evaluate(() => (window as unknown as { stood: string[] }).stood)).filter((t) => /invite (waits|is kept)|when there is a connection|needs a connection|resting/i.test(t))).toEqual([]);
});
test('the server keeps what is said only locked', async ({ context }) => {
  const page = await context.newPage(); await comes(page); await say(page, 'Remind me to water the plants');
  // The newest box may be the one from before the sentence. So the device itself has to say first that nothing waits any more.
  await goes(page, '#/devices'); await copied(page); await onlyLocked('Water the plants', 'water the plants');
});
for (const form of ['text', 'base64']) test(`if words did leave a device unlocked, as ${form}, the search would find them on the server`, async ({ context }) => {
  // Words of its own for each form: they stay on this server's disk for the tests after it.
  const words = [`The lamp by the ${form} door`, form === 'text' ? 'ABCPE7777T' : 'ABCPE7777B']; await world('leak', JSON.stringify({ words, form })); const page = await context.newPage(); await comes(page); await say(page, 'Remind me to water the plants');
  await arrived(); for (const w of words) expect(await world('holds', w), w).toEqual([form]);
});
test('two browsers, one life: what is said in one is in the other, and the server can read neither', async ({ context }) => {
  const page = await signedIn(context); await comeIn(page, TWO); await hasTask(page, 'Water the plants');
  const one = await context.newPage(); await one.goto(at(ONE)); await say(one, 'Remind me to call the bank'); await hasTask(page, 'Call the bank'); await say(page, 'Remind me to oil the door'); await hasTask(one, 'Oil the door');
  await goes(one, '#/devices'); await expect(one.getByRole('heading', { name: 'Devices', exact: true })).toBeVisible(); await expect(one.locator('section').filter({ has: one.getByRole('heading', { name: 'Devices', exact: true }) }).locator('.list-row')).toHaveCount(2);
  await onlyLocked('Water the plants', 'Call the bank', 'Oil the door');
  await goes(one, '#/bell'); await expect(one.getByRole('heading', { name: 'Who can open your records' })).toBeVisible(SLOW); await expect(one.getByRole('link', { name: /^Chrome on \w+ came in/ })).toBeVisible();
});
test('one is offline: its words are kept there and said to be waiting, and arrive when it is back', async ({ context }) => {
  const page = await signedIn(context); await comeIn(page, TWO); const one = await context.newPage(); await one.goto(at(ONE));
  await goes(page, '#/devices'); await copied(page);      // no service worker keeps the files of that page here, so they are fetched while there is a connection
  await world('cut', `${TWO}`); await say(page, 'Remind me to mend the fence'); await goes(page, '#/devices'); await expect(page.locator('.title p')).toHaveText(/^Waiting to be copied: /, SLOW); await goes(page, '#/'); await expect(page.locator('.day').getByText('Remind me to mend the fence').first()).toBeVisible();
  await one.waitForTimeout(3000); await goes(one, '#/tasks'); await expect(one.getByText('Mend the fence')).toHaveCount(0);
  await world('mend', `${TWO}`); await hasTask(one, 'Mend the fence', { timeout: 100_000 }); await goes(page, '#/devices'); await copied(page);
});
test('what is not on the server yet is said to be waiting at once, also on a page that was open before', async ({ context }) => {
  const page = await context.newPage(); await begun(page); await goes(page, '#/tasks'); await expect(page.getByText('Water the plants')).toBeVisible(); await world('cut', `${ONE}`); await say(page, 'Remind me to sweep the yard');
  // Every word that stands there, from the first frame on.
  const seen = await page.evaluate(async () => { const all = new Set<string>(); location.hash = '#/devices'; for (let i = 0; i < 40; i++) { await new Promise((r) => { requestAnimationFrame(r); }); const t = document.querySelector('.title p')?.textContent; if (t) all.add(t); } return [...all]; });
  expect(seen.length).toBeGreaterThan(0); for (const x of seen) expect(x).not.toMatch(/^Last locked copy/);
});
test('a sealed fact that comes late shows itself on a page that is open already', async ({ context }) => {
  const page = await signedIn(context), other = await context.newPage(); await comeIn(other, TWO);
  await goes(other, '#/sealed'); await expect(says(other, 'Nothing is sealed yet.')).toBeVisible(SLOW); await goes(other, '#/devices'); await world('cut', `${TWO}`); await goes(other, '#/sealed'); await expect(says(other, 'Nothing sealed has reached this device yet.')).toBeVisible(SLOW);
  // Each time the page is opened it asks at once. What the device tries by itself comes two seconds later at the soonest, and then ever more rarely.
  let asked = 0; const count = (r: { url(): string }) => { if (r.url().startsWith(at(TWO, 'v1/'))) asked++; }; context.on('request', count);
  for (let i = 0; i < 5; i++) { await goes(other, '#/devices'); await other.waitForTimeout(150); const before = asked; await goes(other, '#/sealed'); await expect.poll(() => asked, { timeout: 1000, message: `opened for the ${i + 1}. time` }).toBeGreaterThan(before); }
  context.off('request', count);
  await goes(page, '#/sealed'); await page.locator('.to-lock select').selectOption({ label: 'PAN' }); await page.getByLabel('Type it here').fill('ABCPE1234F'); await button(page, 'Seal it').click(); await expect(button(page, 'Show PAN')).toBeVisible(SLOW); await goes(page, '#/devices'); await copied(page);
  await expect(button(other, 'Show PAN')).toHaveCount(0); await world('mend', `${TWO}`); await expect(button(other, 'Show PAN')).toBeVisible({ timeout: 110_000 });
});
test('a piece of the copy that does not open: the device says so, goes on without it after a tap, and shows the rest', async ({ context }) => {
  const page = await signedIn(context), sent = async () => (await world<string[]>('sent')).length, before = await sent();
  await world('leak', JSON.stringify({ words: ['spoiled'], form: 'text' })); await say(page, 'Remind me to wind the clock'); await expect.poll(sent, SLOW).toBeGreaterThan(before); await world('leak'); await say(page, 'Remind me to feed the birds'); await goes(page, '#/devices'); await copied(page);
  const other = await context.newPage(); await other.goto(at(TWO)); await google(other); await expect(says(other, /^You are in\. One piece .* does not open/)).toBeVisible(SLOW);
  await goes(other, '#/devices'); await expect(other.locator('.title p')).toHaveText(/does not open/, SLOW); await button(other, 'Go on without it').click(); await expect(button(other, 'Go on without it')).toHaveCount(0, SLOW);
  await hasTask(other, 'Feed the birds'); await expect(other.getByText('Water the plants')).toBeVisible();
});
test('signed in with Google, also in Safari’s engine: what is said is copied, and nothing stops @anywhere', async ({ context }) => {
  await account(context); const page = await context.newPage(); await page.goto(at(ONE, `i#${await world<string>('invite')}`)); await inside(page); await say(page, 'Remind me to water the plants'); await goes(page, '#/devices'); await copied(page); await world('google');
});
test('a private window says that it keeps nothing, and does not use up the invite @anywhere', async ({ browser, browserName, context }) => {
  test.skip(browserName !== 'webkit', 'the private window of Chromium keeps things until it closes, so it can hold a vault that long');
  const code = await world<string>('invite'), closed = await browser.newContext(), page = await closed.newPage(); await comes(page, THREE, code); await expect(says(page, /^This window keeps nothing after you close it/)).toBeVisible(SLOW); await closed.close();
  const usual = await context.newPage(); await comes(usual, THREE, code); await goes(usual, '#/devices'); await copied(usual);
});
test('the browser is asked to keep the records, by the page, once something is kept and not before', async ({ context, browserName }) => {
  test.skip(browserName !== 'chromium'); const page = await context.newPage(); await page.addInitScript(() => { navigator.storage.persist = async () => { (globalThis as { asked?: number }).asked = ((globalThis as { asked?: number }).asked ?? 0) + 1; return false; }; }); const asked = () => page.evaluate(() => (globalThis as { asked?: number }).asked ?? 0);
  await page.goto(at(THREE)); await expect(page.locator('.page-in')).toBeVisible(); await page.waitForTimeout(500); expect(await asked()).toBe(0); await say(page, 'Remind me to water the plants'); await expect.poll(asked).toBe(1); await goes(page, '#/devices'); await expect(says(page, 'This browser may clear what it keeps')).toBeVisible(); await button(page, 'Ask it to keep my records').click(); await expect.poll(asked).toBe(2);
});
test('sealed: typed into the lock, dots until a tap opens it with the key at Google, never on the server and never with the model', async ({ context }) => {
  const page = await signedIn(context); await goes(page, '#/sealed'); await expect(page.getByText('Nothing is sealed yet.')).toBeVisible();
  await page.locator('.to-lock select').selectOption({ label: 'PAN' }); await page.getByLabel('Type it here').fill('ABCPE1234F'); await button(page, 'Seal it').click(); await expect(button(page, 'Show PAN')).toBeVisible(SLOW); expect(await page.locator('body').innerText()).not.toContain('ABCPE1234F');
  await button(page, 'Show PAN').click(); await expect(button(page, 'Hide PAN')).toHaveText('ABCPE1234F'); await button(page, 'Hide PAN').click(); expect(await page.locator('body').innerText()).not.toContain('ABCPE1234F');
  await goes(page, '#/devices'); await copied(page); await comeIn(page, TWO); await goes(page, '#/sealed'); await button(page, 'Show PAN').click(); await expect(button(page, 'Hide PAN')).toHaveText('ABCPE1234F');
  await button(page, 'Forget it').click(); await expect(says(page, 'Forget PAN? It goes from all your devices, and nothing brings it back.')).toBeVisible(); await expect(button(page, 'Hide PAN')).toHaveText('ABCPE1234F'); await button(page, 'Keep it').click();      // one tap takes nothing away
  await say(page, 'My PAN is ABCPE9876K'); await expect(page.getByText('PAN: one is sealed already', { exact: false }).first()).toBeVisible(); await button(page, 'Put it in its place').click(); await expect(page.getByText('Keep it sealed?')).toHaveCount(0); await goes(page, '#/sealed'); await button(page, 'Show PAN').click(); await expect(button(page, 'Hide PAN')).toHaveText('ABCPE9876K');
  await onlyLocked('ABCPE1234F', 'ABCPE9876K'); expect(JSON.stringify(await world('heard'))).not.toMatch(/ABCPE/);
});
test('two devices that seal a number of the same kind while apart: both are kept, the bell and the page say so on both, and the one she chooses with her lock stands everywhere', async ({ context }) => {
  const page = await signedIn(context), other = await context.newPage(); await comeIn(other, TWO);
  const seal = async (p: Page, what: string, value: string) => { await goes(p, '#/sealed'); await p.locator('.to-lock select').selectOption({ label: what }); await p.getByLabel('Type it here').fill(value); await button(p, 'Seal it').click(); await expect(p.locator('.sealed-list').getByText(what, { exact: true })).toBeVisible(SLOW); };
  await seal(page, 'Name on statements', 'Meera Sample'); await goes(page, '#/devices'); await copied(page); await goes(other, '#/sealed'); await button(other, 'Show Name on statements').click(); await expect(button(other, 'Hide Name on statements')).toHaveText('Meera Sample', SLOW);
  for (const door of [ONE, TWO]) await world('cut', `${door}`); await seal(page, 'PAN', 'ABCPE1111A'); await seal(other, 'PAN', 'ABCPE2222B'); for (const door of [ONE, TWO]) await world('mend', `${door}`);
  for (const p of [page, other]) { await expect(button(p, 'Show both')).toBeVisible({ timeout: 110_000 }); expect(await p.locator('body').innerText()).not.toContain('ABCPE'); await goes(p, '#/bell'); await expect(says(p, 'PAN: two were sealed')).toBeVisible(SLOW); expect(await p.locator('body').innerText()).not.toContain('ABCPE'); await goes(p, '#/sealed'); }
  await button(page, 'Show both').click(); await expect(says(page, 'ABCPE1111A')).toBeVisible(SLOW); await expect(says(page, 'ABCPE2222B')).toBeVisible(); await expect(page.locator('.apart-row').getByText(/^On .+, .+ at \d/)).toHaveCount(2); await expect(button(page, 'Forget it')).toHaveCount(0);
  await page.locator('.apart-row .row-in').filter({ hasText: 'ABCPE1111A' }).getByRole('button', { name: 'This one is right' }).click(); await expect(says(page, 'Kept. The other one is gone.')).toBeVisible(SLOW); await expect(button(other, 'Show PAN')).toBeVisible({ timeout: 110_000 });
  await button(other, 'Show PAN').click(); await expect(button(other, 'Hide PAN')).toHaveText('ABCPE1111A', SLOW); await onlyLocked('ABCPE1111A', 'ABCPE2222B');
});
test('while the lock is at work, a sealed row says that it cannot be opened yet, and it opens when the lock is free', async ({ context }) => {
  const page = await signedIn(context), h = await holds(page, 'again'); await page.goto('about:blank'); await page.goto(at(ONE, '#/sealed')); await page.locator('.to-lock select').selectOption({ label: 'PAN' }); await page.getByLabel('Type it here').fill('ABCPE1234F'); await button(page, 'Seal it').click(); await expect(button(page, 'Show PAN')).toBeEnabled(SLOW);
  // What the records answer is held back until the test lets it go.
  await h.again(); await button(page, 'Show PAN').click(); await expect(button(page, 'Show PAN')).toBeDisabled(); await h.free();
  await expect(button(page, 'Hide PAN')).toHaveText('ABCPE1234F'); await expect(button(page, 'Hide PAN')).toBeEnabled(); await button(page, 'Hide PAN').click(); await expect(button(page, 'Show PAN')).toBeEnabled();
});
test('a server put back to an earlier day: the app still opens, and keeps new words', async ({ context }) => {
  const page = await context.newPage(); await begun(page); await world('remember'); await say(page, 'Remind me to sweep the yard'); await goes(page, '#/devices'); await expect(page.locator('.title p')).toHaveText(/^Waiting|^Last/); await copied(page); await page.waitForTimeout(1500); await copied(page);
  await world('putBack'); await say(page, 'Remind me to fix the tap'); await goes(page, '#/devices'); await expect(page.locator('.title p')).toHaveText(/does not fit what is here/, SLOW);
  await page.reload(); await expect(page.locator('.title p')).toHaveText(/does not fit what is here/, SLOW); await say(page, 'Remind me to count the chairs'); await hasTask(page, 'Count the chairs'); await expect(page.getByText('Sweep the yard')).toBeVisible();
  await goes(page, '#/devices'); await button(page, 'Try again').click(); await expect(says(page, /^I looked again\./)).toBeVisible(SLOW); await expect(button(page, 'Try again')).toBeFocused();
  await goes(page, '#/bell'); await expect(page.locator('.notice')).toHaveText(/does not fit what is here/); for (const x of ['Water the plants', 'Sweep the yard', 'Fix the tap', 'Count the chairs']) await hasTask(page, x);
});
test('two tabs of one browser: the vault goes with the records to the tab in front, and nothing is lost or sent twice', async ({ context }) => {
  const page = await signedIn(context); await comeIn(page, TWO); const tab = await context.newPage(); await tab.goto(at(TWO)); await say(tab, 'Remind me to wash the car'); await goes(tab, '#/devices'); await copied(tab); await expect(tab.locator('section').filter({ has: tab.getByRole('heading', { name: 'Devices', exact: true }) }).locator('.list-row')).toHaveCount(2);
  const one = await context.newPage(); await one.goto(at(ONE)); await hasTask(one, 'Wash the car'); await expect(one.getByText('Wash the car', { exact: true })).toHaveCount(1);
});
const sayYes = async (page: Page) => { await goes(page, '#/leaves'); await button(page, 'Yes, my words may go').click(); await expect(button(page, 'Stop sending my words')).toBeVisible(); mayGoAlready(page); };
const HARD = 'zephyr quilt marmalade ponder', heard = () => world<string[]>('heard');
test('a sentence that the device cannot read goes to the model only after a yes, and nothing with it says who asks', async ({ context }) => {
  const page = await context.newPage(); await begun(page, tell); await tell(page, HARD); await expect(says(page, 'I wrote that down under “All you said” on your day. I do not understand it without help.')).toBeVisible(); await page.waitForTimeout(1500); expect(await heard()).toEqual([]);
  await sayYes(page); await hasTask(page, 'Oil the gate'); const all = await heard(); expect(all.length).toBeGreaterThan(0); expect(all.join('\n')).toContain('zephyr'); expect(all.join('\n')).not.toMatch(/Bearer|"user_id"|metadata/); await onlyLocked('zephyr');
});
/** The words that "What I used" shows for the sentence at the top of the list of what left. */
const wentWith = async (page: Page) => { await goes(page, '#/leaves'); await page.locator('section, main').getByRole('link', { name: HARD }).first().click(); const all = page.locator('details.sent'); await expect(all).toBeVisible(SLOW); await all.locator('summary').click(); return all.locator('pre').innerText(); };
test('the window is closed while the model reads: what went is written down there, and in the tab that is opened next @anywhere', async ({ context }) => {
  const page = await context.newPage(); await comes(page); await tell(page, 'Remind me to water the plants'); await goes(page, '#/devices'); await copied(page); await sayYes(page); await world('mode', 'hangs'); await goes(page, '#/');
  await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(HARD); await page.keyboard.press('Enter'); await expect.poll(async () => (await heard()).some((x) => x.includes(HARD)), SLOW).toBe(true); await page.close(); await world('limits', '{"LIMIT_READ":"0"}');      // so nothing goes a second time, and only the first can be in the list
  const next = await context.newPage(); await next.goto(at(ONE)); expect(await wentWith(next)).toContain(`said: ${HARD}`); expect(JSON.stringify(await heard())).toContain(`said: ${HARD}`);
});
test('said without a connection: it is not in the list of what left until it has left @anywhere', async ({ context }) => {
  const page = await context.newPage(); await comes(page); await tell(page, 'Remind me to water the plants'); await goes(page, '#/devices'); await copied(page); await sayYes(page); await context.setOffline(true); await goes(page, '#/');
  await say(page, HARD); await expect(says(page, 'Kept on this device. I will read it when there is a connection.')).toBeVisible(SLOW); await goes(page, '#/leaves'); await expect(button(page, 'Stop sending my words')).toBeVisible(); await page.waitForTimeout(500); await expect(page.getByRole('link', { name: HARD })).toHaveCount(0); expect(await heard()).toEqual([]);
  await context.setOffline(false); await expect(page.getByRole('link', { name: HARD }).first()).toBeVisible({ timeout: 110_000 }); expect(await wentWith(page)).toContain(`said: ${HARD}`); expect(await heard()).not.toEqual([]);
});
test('a server that cannot be reached, a busy model and a used-up day are each said in their own words, and what was kept is read later', async ({ context }) => {
  const page = await context.newPage(); await begun(page, tell); await sayYes(page); await world('cut', `${ONE}`); await tell(page, HARD); await expect(says(page, 'Kept on this device. I could not reach the server that reads, and I try again.')).toBeVisible(SLOW); expect(await heard()).toEqual([]);
  await world('mend', `${ONE}`); await hasTask(page, 'Oil the gate', { timeout: 110_000 });
  await world('limits', '{"LIMIT_READ":"0"}'); await comes(page, TWO); await goes(page, '#/devices'); await copied(page); await sayYes(page); await tell(page, HARD); await expect(says(page, /^Kept\. I will read it after \d/)).toBeVisible(SLOW); await world('limits', '{"LIMIT_READ":"1000"}');
});
test('before there is a key for the model: everything but its answers works and that is what stands there, and once a key is set the words are read with nothing else done', async ({ context }) => {
  await world('key', 'no'); const page = await signedIn(context), other = await context.newPage(); await comeIn(other, TWO); await goes(other, '#/'); await expect(other.locator('.day').getByText('Remind me to water the plants').first()).toBeVisible(SLOW); await other.close();      // it would read the words too
  await tell(page, HARD); await expect(says(page, 'Kept. I am working from this device alone for now.')).toBeVisible(SLOW); expect(await heard()).toEqual([]);
  await world('key', 'yes'); await hasTask(page, 'Oil the gate', { timeout: 150_000 }); expect(await heard()).not.toEqual([]);
});
test('for the minutes in which the page is newer than the servers, or older: what is said is kept, the words are true, and it goes on when the app is opened again', async ({ context }) => {
  const page = await context.newPage(), copy = page.locator('.title p'); await begun(page, tell); await sayYes(page);
  await world('apart', '1'); await say(page, HARD); await expect(says(page, 'Kept. I am working from this device alone for now.')).toBeVisible(SLOW); const no = page.waitForResponse((r) => r.url().endsWith('/v1/push')), again = page.waitForResponse(async (r) => r.url().endsWith('/v1/push') && r !== await no); await say(page, 'Remind me to call the bank'); await goes(page, '#/devices'); await again;      // refused twice, so what stands there now is what a person reads
  await expect(copy).toHaveText(/^Waiting to be copied: .*Last locked copy: /, SLOW); await expect(copy).not.toHaveText(/connection|newer|update|stopped/i); expect(await heard()).toEqual([]);
  await world('apart', '0'); await page.reload(); await hasTask(page, 'Call the bank'); await goes(page, '#/devices'); await expect(copy).toHaveText(/^Last locked copy: /, { timeout: 60_000 }); await hasTask(page, 'Oil the gate');
  await world('forgetHeard'); await world('apart', '-1'); await say(page, 'zephyr teacup lantern whisper'); await expect(says(page, 'Kept. This app has to be updated before I can read it.')).toBeVisible(SLOW); await goes(page, '#/devices'); await expect(copy).toHaveText(/^Last locked copy: /, SLOW); expect(await heard()).toEqual([]);
  await world('apart', '0'); await page.reload(); await expect.poll(async () => (await heard()).length, { timeout: 60_000 }).toBeGreaterThan(0);
});
test('about use: a yes sends nothing on that day, and a line to the makers goes by its tap, with nothing that says who', async ({ context }) => {
  const page = await context.newPage(), out: { url: string; body: string; names: string[] }[] = []; context.on('request', (r) => { if (/\/v1\/(count|words)$/.test(r.url())) out.push({ url: r.url(), body: r.postData() ?? '', names: Object.keys(r.headers()) }); });
  await begun(page); await goes(page, '#/leaves'); await button(page, 'Yes, it may answer').click(); await expect(button(page, 'Stop answering')).toBeVisible(); await expect(says(page, 'Somebody said yes to answering.')).toBeVisible(SLOW); await page.waitForTimeout(1500); expect(out).toEqual([]);
  const form = page.locator('.makers form'); await form.getByRole('textbox').fill('quagmire lanterns for two'); await button(page, 'Show me what goes').click(); await expect(button(page, 'Send it')).toBeVisible(); expect(out).toEqual([]); await button(page, 'Send it').click(); await expect(form.getByText(/^Sent\./)).toBeVisible(SLOW);
  expect(out).toHaveLength(1); const m = JSON.parse(out[0].body) as Record<string, unknown>; expect(Object.keys(m).sort()).toEqual(['kind', 'on', 'ticket', 'words']); expect([m.words, m.on]).toEqual(['quagmire lanterns for two', 'web']); expect(out[0].names).not.toContain('authorization');
});

test('a picture handed over in one browser is opened in another, and deleted in both; the server has it locked', { tag: '@anywhere' }, async ({ context }) => {
  const page = await signedIn(context), other = await context.newPage(); await comeIn(other, TWO);
  // Larger than one part, so that it goes in two, and a picture all the same: what stands behind the end of a PNG is not looked at.
  const png = Buffer.concat([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFElEQVR4nGP8z8DAwMDAxMDAwMAAAA0DAQGvZt8wAAAAAElFTkSuQmCC', 'base64'), Buffer.from('zephyr quilt marmalade '.repeat(60_000))]);
  await page.bringToFront(); await goes(page, '#/notes'); const window = page.waitForEvent('filechooser'); await page.locator('.clip').click(); await (await window).setFiles([{ name: 'ladder.png', mimeType: 'image/png', buffer: png }]);
  const chip = (p: Page) => p.locator('.file-open', { hasText: 'ladder.png' }), note = async (p: Page) => { await goes(p, '#/notes'); await p.locator('.note-row a').first().click(); await expect(chip(p)).toBeVisible(SLOW); };
  await note(page); await expect(chip(page)).toContainText('Kept encrypted, on all your devices', SLOW); await expect(async () => { await note(other); }).toPass(SLOW); await expect(chip(other)).toContainText('Kept encrypted, on all your devices', SLOW);
  await chip(other).getByRole('button', { name: /^ladder\.png/ }).click(); const img = chip(other).getByRole('img'); await expect(img).toBeVisible(SLOW); expect(await img.evaluate((x: HTMLImageElement) => x.naturalWidth)).toBe(2);
  const down = other.waitForEvent('download'); await chip(other).getByRole('button', { name: 'Save: ladder.png' }).click(); expect(readFileSync(await (await down).path()).equals(png)).toBe(true); await onlyLocked('zephyr quilt marmalade', 'ladder.png'); expect(await world<number>('files')).toBe(2);
  // Deleted in the browser that only looked at it: it goes in both. While it can be undone the server keeps it, locked (decision 243); that it goes there afterwards is played by the clock in packages/engine/test/files.test.ts.
  await button(other, 'Delete').click(); const none = (p: Page, n: number) => expect(async () => { await goes(p, '#/tasks'); await goes(p, '#/notes'); await expect(p.locator('.note-row')).toHaveCount(n, { timeout: 500 }); }).toPass(SLOW); await none(page, 0); expect(await world<number>('files')).toBe(2);
  await button(other, 'Undo').click(); await none(page, 1); await note(page); await chip(page).getByRole('button', { name: /^ladder\.png/ }).click(); await expect(chip(page).getByRole('img')).toBeVisible(SLOW); await note(other); await button(other, 'Delete').click(); await none(page, 0);
});
test('somebody new with an ordinary invite: a tablet is taken in, a word about a mistake arrives, and after "Forget everything" nothing is left here or there', async ({ context }) => {
  const page = await context.newPage(), was = Object.keys(await world<object>('changes')); await begun(page); const mine = async () => Object.keys(await world<object>('changes')).filter((x) => !was.includes(x)); await expect.poll(mine, SLOW).toHaveLength(1);
  await goes(page, '#/'); await say(page, 'Remind me to take my BP tablet at 8 every night'); await expect(page.locator('main')).toContainText('20:00', SLOW); await goes(page, '#/health'); await expect(page.getByText(/BP tablet/).first()).toBeVisible(SLOW);
  await goes(page, '#/you'); await button(page, 'Tell us what went wrong').click(); await button(page, 'Write to the people who make Vidura').click(); const form = page.locator('.went-wrong form'); await form.locator('textarea').fill('The bank stood on the wrong day'); await button(page, 'Show me what goes').click(); await button(page, 'Send it').click(); await expect(page.getByText('Sent. I cannot tell you if or when something comes of it.').first()).toBeVisible(SLOW);
  await goes(page, '#/'); await say(page, 'Forget everything'); await page.locator('.turn, .page-in').getByRole('button', { name: /^Forget everything/ }).first().click(); await button(page, 'Yes, forget it all').click(); await expect(page.getByText(/^Gone from this device now\./).first()).toBeVisible(SLOW);
  await expect.poll(async () => { const all = await world<Record<string, unknown[]>>('changes'); return (Object.entries(all).filter(([k]) => !was.includes(k)).flatMap(([, v]) => v)).length; }, SLOW).toBe(0); await page.goto(at(ONE)); await expect(button(page, 'Madam')).toBeVisible(SLOW);
});

test('a page that may ring: asked under the answer, it rings once at once, and the hour waits at the server without a word of it', async ({ context }) => {
  await context.grantPermissions(['notifications']);
  // The browser's maker is the one part that is not here. Everything after its answer is real.
  await context.addInitScript(() => {
    if (!(navigator as Partial<Navigator>).serviceWorker) return;                        // the empty page before ours
    Object.defineProperty(Notification, 'permission', { get: () => (localStorage.getItem('may') ? 'granted' : 'default') }); Notification.requestPermission = async () => { localStorage.setItem('may', '1'); return 'granted'; };
    let sub: unknown = null; const pushManager = { getSubscription: async () => sub, async subscribe() { const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), key = await crypto.subtle.exportKey('raw', pair.publicKey), auth = crypto.getRandomValues(new Uint8Array(16)).buffer; sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/world', options: {}, getKey: (k: string) => (k === 'auth' ? auth : key), unsubscribe: async () => true }; return sub; } };
    const it = { pushManager, active: null, waiting: null, installing: null, update: async () => undefined, addEventListener: () => {} }; navigator.serviceWorker.getRegistration = async () => it as never; Object.defineProperty(navigator.serviceWorker, 'ready', { get: async () => it });
  });
  const page = await context.newPage(); await begun(page); await goes(page, '#/'); await say(page, 'Remind me to call the bank tomorrow at 6 pm'); const ask = page.locator('.offer', { hasText: 'I need this browser’s leave' }).or(page.locator('.offer', { hasText: "I need this browser's leave" })); await expect(ask).toBeVisible(SLOW); await expect(ask).toContainText('never the words'); await expect(ask).toContainText('Whoever sees this screen reads what it is about');
  await expect(page.locator('main')).not.toContainText('cannot ring'); await button(page, 'Allow').click(); await expect(says(page, /I am ringing once now/)).toBeVisible(SLOW);
  await expect.poll(() => world<{ to: string; long: number; how: string }[]>('pushed'), SLOW).toEqual([{ to: 'https://fcm.googleapis.com/fcm/send/world', long: 1127, how: 'aes128gcm' }]); await onlyLocked('call the bank', 'A reminder');
});

test('an invite is used by the yes on its page and by nothing before it, and whoever has a vault is not asked again', async ({ context }) => {
  const page = await context.newPage(), yes = button(page, USE); await page.goto(at(ONE, `i#${await world<string>('invite')}`)); await expect(yes).toBeVisible(SLOW);
  await goes(page, '#/devices'); await page.waitForTimeout(1500); await expect(page.locator('.title p')).not.toHaveText(/^Last locked copy: /); await goes(page, '#/you'); await button(page, /^You have an invite/).click(); await yes.click(); await expect(yes).toHaveCount(0, SLOW); await say(page, 'Remind me to water the plants'); await goes(page, '#/devices'); await copied(page);
  await page.goto(at(ONE, `i#${await world<string>('invite')}`)); await expect(page.locator('main .date')).toBeVisible(SLOW); await expect(yes).toHaveCount(0); await hasTask(page, 'Water the plants'); await goes(page, '#/you'); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); await expect(button(page, /^You have an invite/)).toHaveCount(0);
});
