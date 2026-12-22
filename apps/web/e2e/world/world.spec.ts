// One person, several browsers, and a server that is ours in every line: from the invite to a lost phone. Each door is a device of its own.
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { BrowserContext } from '@playwright/test';
import { expect, type Page, test as base } from '../errors.ts';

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
    await world('mode', 'reads'); await world('key', 'yes'); await world('ends', '0'); await world('apart', '0'); await world('forgetHeard'); await world('limits', '{"LIMIT_READ":"150"}'); await world('leak'); await world('forgetSent'); await world('google');
    expect(wrong, 'no error in any page').toEqual([]);
  }, { auto: true }],
});

const at = (door: number, place = '') => `http://localhost:${door}/${place}`;
/** A page with a passkey reader of its own. It stays with the page when that goes to another door, as a person's finger does. */
async function withFinger(context: BrowserContext): Promise<Page> {
  const page = await context.newPage(), cdp = await context.newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true, hasPrf: true } });
  return page;
}
/** What the page itself says. The same words stand once more in the line that is only heard. */
const says = (page: Page, words: string | RegExp) => page.locator('main').getByText(words).first();
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const say = async (page: Page, words: string) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible(); };
const goes = (page: Page, hash: string) => page.evaluate((h) => { location.hash = h; }, hash);
const copied = (page: Page) => expect(page.locator('.title p')).toHaveText(/^Last locked copy: /, SLOW);
/** Is it among the tasks? */
const hasTask = async (page: Page, name: string, how: { timeout?: number } = SLOW) => { await goes(page, '#/tasks/personal'); await expect(page.getByText(name, { exact: true }).first()).toBeVisible(how); };

/** A new person at door one, with an invite, one thing said, and its first locked copy made. */
async function begun(page: Page) {
  await page.goto(at(ONE, `i#${await world<string>('invite')}`));
  await expect.poll(() => page.url()).toBe(at(ONE, ''));                    // the invite is out of the address at once
  await say(page, 'Remind me to water the plants');
  await goes(page, '#/devices');
  await copied(page);
}
/** The other device in the list, once it is there. Under the list stand the other ways in, and before the server has been heard the first row of all is one of those. */
const otherDevice = (page: Page) => page.locator('section').filter({ has: page.getByRole('heading', { name: 'Devices', exact: true }) }).locator('.list-row').filter({ hasNotText: 'This one' }).locator('a').first();
/** She closes the passkey's sheet, or opens it again. */
const sheet = (page: Page, how: 'closed' | 'open') => page.evaluate((h) => { const k = navigator.credentials as CredentialsContainer & { real?: typeof navigator.credentials.get }; k.real ??= k.get.bind(k); k.get = h === 'closed' ? async () => { throw new DOMException('closed', 'NotAllowedError'); } : k.real; }, how);
/** The field for the key on paper stands behind its button, except where nothing else opens anything. */
const paperField = async (page: Page) => { const field = page.getByLabel(/our key on paper$/), way = button(page, 'Use my key on paper'); await expect(field.or(way).first()).toBeVisible(); if (await way.isVisible()) { await way.click(); await expect(field).toBeFocused(); } return field; };
const typeKey = async (page: Page, key: string) => { await (await paperField(page)).fill(key); await button(page, 'Open').click(); };
async function lockIt(page: Page) { await goes(page, '#/devices'); await button(page, 'Lock it').click(); await expect(says(page, /^Locked with this computer’s lock/)).toBeVisible(); }
async function comeIn(page: Page, door: number) { await page.goto(at(door, '#/enter')); await button(page, 'Use this computer’s lock').click(); await expect(says(page, /^Back\. Everything is here up to/)).toBeVisible(SLOW); }
/** It counts only once she has said that she has it on paper. */
async function paperKey(page: Page): Promise<string> { await goes(page, '#/recovery'); await button(page, 'Show my key').click(); await expect(page.locator('[data-paper]')).toBeVisible(); const key = (await page.locator('[data-paper]').textContent())!; await button(page, 'I have written it down').click(); await expect(page.locator('[data-paper]')).toHaveCount(0); return key; }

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
  const page = await context.newPage(); await page.goto(at(ONE, `i#${await world<string>('invite')}`)); await say(page, 'Remind me to water the plants');
  // The newest box may be the one from before the sentence. So the device itself has to say first that nothing waits any more.
  await goes(page, '#/devices'); await copied(page); await onlyLocked('Water the plants', 'water the plants');
});
for (const form of ['text', 'base64']) test(`if words did leave a device unlocked, as ${form}, the search would find them on the server`, async ({ context }) => {
  // Words of its own for each form: they stay on this server's disk for the tests after it.
  const words = [`The lamp by the ${form} door`, form === 'text' ? 'ABCPE7777T' : 'ABCPE7777B']; await world('leak', JSON.stringify({ words, form })); const page = await context.newPage(); await page.goto(at(ONE, `i#${await world<string>('invite')}`)); await say(page, 'Remind me to water the plants');
  await arrived(); for (const w of words) expect(await world('holds', w), w).toEqual([form]);
});
test('two browsers, one life: what is said in one is in the other, and the server can read neither', async ({ context }) => {
  const page = await withFinger(context); await begun(page); await lockIt(page); await comeIn(page, TWO); await hasTask(page, 'Water the plants');
  const one = await context.newPage(); await one.goto(at(ONE)); await say(one, 'Remind me to call the bank'); await hasTask(page, 'Call the bank'); await say(page, 'Remind me to oil the door'); await hasTask(one, 'Oil the door');
  await goes(one, '#/devices'); await expect(one.getByRole('heading', { name: 'Devices', exact: true })).toBeVisible(); await expect(one.locator('.list-row')).toHaveCount(3);
  await onlyLocked('Water the plants', 'Call the bank', 'Oil the door');
});
test('one is offline: its words are kept there and said to be waiting, and arrive when it is back', async ({ context }) => {
  const page = await withFinger(context); await begun(page); await lockIt(page); await comeIn(page, TWO); const one = await context.newPage(); await one.goto(at(ONE));
  await world('cut', `${TWO}`); await say(page, 'Remind me to mend the gate'); await goes(page, '#/devices'); await expect(page.locator('.title p')).toHaveText(/^Waiting to be copied: /, SLOW); await hasTask(page, 'Mend the gate');
  await one.waitForTimeout(3000); await goes(one, '#/tasks/personal'); await expect(one.getByText('Mend the gate')).toHaveCount(0);
  await world('mend', `${TWO}`); await hasTask(one, 'Mend the gate', { timeout: 100_000 }); await goes(page, '#/devices'); await copied(page);
});
test('what is not on the server yet is said to be waiting at once, also on a page that was open before', async ({ context }) => {
  const page = await context.newPage(); await begun(page); await goes(page, '#/tasks/personal'); await expect(page.getByText('Water the plants')).toBeVisible(); await world('cut', `${ONE}`); await say(page, 'Remind me to sweep the yard');
  // Every word that stands there, from the first frame on.
  const seen = await page.evaluate(async () => { const all = new Set<string>(); location.hash = '#/devices'; for (let i = 0; i < 40; i++) { await new Promise((r) => { requestAnimationFrame(r); }); const t = document.querySelector('.title p')?.textContent; if (t) all.add(t); } return [...all]; });
  expect(seen.length).toBeGreaterThan(0); for (const x of seen) expect(x).not.toMatch(/^Last locked copy/);
});
test('a sealed fact that comes late shows itself on a page that is open already', async ({ context }) => {
  const page = await withFinger(context); await begun(page); await lockIt(page); const key = await paperKey(page), other = await context.newPage(); await other.goto(at(TWO, '#/enter')); await (await paperField(other)).fill(key); await button(other, 'Open').click(); await expect(says(other, /^Back\. Everything is here/)).toBeVisible(SLOW);
  await goes(other, '#/sealed'); await expect(says(other, 'Nothing is sealed yet.')).toBeVisible(SLOW); await goes(other, '#/devices'); await world('cut', `${TWO}`); await goes(other, '#/sealed'); await expect(says(other, 'Nothing sealed has reached this device yet.')).toBeVisible(SLOW);
  await goes(page, '#/sealed'); await page.locator('.to-lock select').selectOption({ label: 'PAN' }); await page.getByLabel('Type it here').fill('ABCPE1234F'); await button(page, 'Seal it').click(); await expect(button(page, 'Show PAN')).toBeVisible(SLOW); await goes(page, '#/devices'); await copied(page);
  await expect(button(other, 'Show PAN')).toHaveCount(0); await world('mend', `${TWO}`); await expect(button(other, 'Show PAN')).toBeVisible({ timeout: 110_000 });
});
test('one is lost: it is shut out from the other, gets nothing new, and says so', async ({ context }) => {
  const page = await withFinger(context); await begun(page); await lockIt(page); await comeIn(page, TWO);
  const lost = await context.newPage(); await page.goto(at(ONE, '#/devices')); await otherDevice(page).click(); await expect(page.getByText('Is it lost?')).toBeVisible(); await button(page, 'Shut it out').click(); await expect(says(page, /^Shut out\./)).toBeVisible(SLOW);
  await say(page, 'Remind me to paint the fence'); await lost.goto(at(TWO, '#/devices')); await expect(lost.locator('.title p')).toHaveText(/shut out from another one/, SLOW);
  await goes(lost, '#/tasks/personal'); await expect(lost.getByText('Water the plants')).toBeVisible(); await expect(lost.getByText('Paint the fence')).toHaveCount(0); await expect(button(lost, 'Give me everything')).toHaveCount(0);
});
test('a piece of the copy that does not open: the device says so, goes on without it after a tap, and shows the rest', async ({ context }) => {
  const page = await context.newPage(); await begun(page); const key = await paperKey(page), sent = async () => (await world<string[]>('sent')).length, before = await sent();
  await world('leak', JSON.stringify({ words: ['spoiled'], form: 'text' })); await say(page, 'Remind me to wind the clock'); await expect.poll(sent, SLOW).toBeGreaterThan(before); await world('leak'); await say(page, 'Remind me to feed the birds'); await goes(page, '#/devices'); await copied(page);
  const other = await context.newPage(); await other.goto(at(TWO, '#/enter')); await (await paperField(other)).fill(key); await button(other, 'Open').click(); await expect(says(other, /^You are in\. One piece .* does not open/)).toBeVisible(SLOW);
  await goes(other, '#/devices'); await expect(other.locator('.title p')).toHaveText(/does not open/, SLOW); await button(other, 'Go on without it').click(); await expect(button(other, 'Go on without it')).toHaveCount(0, SLOW);
  await hasTask(other, 'Feed the birds'); await expect(other.getByText('Water the plants')).toBeVisible();
});
test('the key on paper: shown once, a wrong one opens nothing, the right one opens everything @anywhere', async ({ context }) => {
  const page = await context.newPage(); await begun(page); const key = await paperKey(page); expect(key).toMatch(/^([0-9A-Z]{4}-){7}[0-9A-Z]{4}$/);
  await goes(page, '#/devices'); await goes(page, '#/recovery'); await expect(page.getByText('You have a key on paper.')).toBeVisible(); expect(await page.content()).not.toContain(key.slice(0, 4)); await onlyLocked(key, key.replaceAll('-', ''));
  const other = await context.newPage(); await other.goto(at(THREE, '#/enter')); const field = await paperField(other);
  const last = key.at(-1)!; await field.fill(key.slice(0, -1) + (last === '0' ? '2' : '0')); await button(other, 'Open').click(); await expect(says(other, 'A letter or two are not right in that key.')).toBeVisible();
  await field.fill('0000-0000-0000-0000-0000-0000-0000-0000'); await button(other, 'Open').click(); await expect(field).toHaveAccessibleDescription(/does not open these records|not right in that key/);
  await field.fill(key.toLowerCase().replaceAll('-', ' ')); await button(other, 'Open').click(); await expect(says(other, /^Back\. Everything is here up to/)).toBeVisible(SLOW); await hasTask(other, 'Water the plants');
});
test('a browser without passkeys says so calmly, and shows the other two ways @anywhere', async ({ context }) => {
  const page = await context.newPage(); await page.addInitScript(() => { delete (globalThis as { PublicKeyCredential?: unknown }).PublicKeyCredential; });
  await page.goto(at(THREE, '#/enter')); await expect(says(page, /^This browser cannot open your records with (this computer’s lock|your face or fingerprint)\. The other ways work\.$/)).toBeVisible(); await expect(page.getByRole('button', { name: /^Use (this computer|my (face|fingerprint))/ })).toHaveCount(0); await expect(button(page, 'Use my key on paper')).toBeVisible(); await expect(button(page, 'Use my other device')).toBeVisible();
});
test('the link of an invite, tapped again: first the way back in, with one button, and only behind it what else it may be @anywhere', async ({ context }) => {
  const page = await context.newPage(); await page.goto(at(THREE, 'i#ABCDEFGHJK')); await expect(says(page, 'Most likely used already. If that was you, open your records here.')).toBeVisible(SLOW); await expect(page.getByRole('heading', { name: 'I have used Vidura before' })).toBeVisible();
  const buttons = page.locator('main .card').getByRole('button'); await expect(page.getByText('It may also be too old')).toBeHidden(); await page.getByText('Why?').click(); await expect(page.getByText('It may also be too old')).toBeVisible();
  await expect(buttons).toHaveText([/^Use (this computer’s lock|my face or fingerprint)$/]); await buttons.click(); await expect(button(page, 'Use my other device')).toBeVisible(SLOW); await expect(button(page, 'Use my key on paper')).toBeVisible();
});
test('a device is let in with one touch, also when the lock is made only then', async ({ context }) => {
  const page = await withFinger(context); await begun(page); const one = await context.browser()!.newContext(), other = await one.newPage(); await other.goto(at(TWO, '#/link')); await expect(other.locator('svg.code')).toBeVisible(SLOW);
  await other.evaluate(() => { navigator.clipboard.writeText = async (t) => { (globalThis as { code?: string }).code = t; }; }); await button(other, 'Copy the link instead').click(); const link = await other.evaluate(() => (globalThis as { code?: string }).code!);
  await page.goto(at(ONE, `link${link.slice(link.indexOf('#'))}`)); await expect(says(page, /^Lock your records first/)).toBeVisible(SLOW); await button(page, 'Lock it').click(); await expect(page.locator('[data-digits]')).toBeVisible(SLOW); await expect(other.locator('[data-digits]')).toHaveText((await page.locator('[data-digits]').textContent())!);
  await button(other, 'It is the same').click(); await button(page, 'It is the same').click(); await expect(says(page, 'It is in.')).toBeVisible(SLOW); await expect(says(other, /^You are in\./)).toBeVisible(SLOW); await hasTask(other, 'Water the plants');
  // The old one may be the one that is given away.
  await button(page, 'Close Vidura here').click(); await expect(says(page, 'This is the device you are holding.')).toBeVisible(); await one.close();
});
test('a private window says that it keeps nothing, and does not use up the invite @anywhere', async ({ browser, browserName, context }) => {
  test.skip(browserName !== 'webkit', 'the private window of Chromium keeps things until it closes, so it can hold a vault that long');
  const code = await world<string>('invite'), closed = await browser.newContext(), page = await closed.newPage(); await page.goto(at(THREE, `i#${code}`)); await expect(says(page, /^This window keeps nothing after you close it/)).toBeVisible(SLOW); await closed.close();
  const usual = await context.newPage(); await usual.goto(at(THREE, `i#${code}`)); await goes(usual, '#/devices'); await copied(usual);
});
test('the browser is asked to keep the records, by the page, once something is kept and not before', async ({ context, browserName }) => {
  test.skip(browserName !== 'chromium'); const page = await context.newPage(); await page.addInitScript(() => { navigator.storage.persist = async () => { (globalThis as { asked?: number }).asked = ((globalThis as { asked?: number }).asked ?? 0) + 1; return false; }; }); const asked = () => page.evaluate(() => (globalThis as { asked?: number }).asked ?? 0);
  await page.goto(at(THREE)); await expect(page.locator('.page-in')).toBeVisible(); await page.waitForTimeout(500); expect(await asked()).toBe(0); await say(page, 'Remind me to water the plants'); await expect.poll(asked).toBe(1); await goes(page, '#/devices'); await expect(says(page, 'This browser may clear what it keeps')).toBeVisible(); await button(page, 'Ask it to keep my records').click(); await expect.poll(asked).toBe(2);
});
/** What is on the clipboard, pasted as a person would. Our own page may not read it. */
async function pasted(page: Page): Promise<string> {
  await expect(button(page, 'Copied')).toBeVisible(); await page.evaluate(() => { const t = document.createElement('textarea'); t.id = 'pasted'; document.body.append(t); t.focus(); }); await page.keyboard.press('ControlOrMeta+v');
  const box = page.locator('#pasted'); await expect(box).not.toHaveValue(''); const words = await box.inputValue(); await box.evaluate((t) => { t.remove(); }); return words;
}
test('a second device with six digits: the same on both, and in only after both said yes', async ({ context }) => {
  await context.grantPermissions(['clipboard-write']); const page = await context.newPage(); await begun(page); const key = await paperKey(page); await goes(page, '#/devices'); await button(page, 'Let another device in').click(); await expect(says(page, 'This needs your lock.')).toBeVisible(SLOW); await expect(page.locator('svg.code')).toHaveCount(0); await typeKey(page, key); await expect(page.locator('svg.code')).toBeVisible(SLOW);
  await button(page, 'Copy the link instead').click(); const link = await pasted(page); expect(link).toMatch(new RegExp(`^http://localhost:${ONE}/link#[\\w-]{43}$`));
  const other = await context.newPage(); await other.goto(at(TWO, `link${new URL(link).hash}`)); await expect(other.locator('[data-digits]')).toHaveText(/^\d{3} \d{3}$/, SLOW); expect(other.url()).not.toContain(new URL(link).hash.slice(1)); await expect(page.locator('[data-digits]')).toHaveText((await other.locator('[data-digits]').textContent())!, SLOW);
  await button(other, 'It is the same').click(); await other.waitForTimeout(1500); await expect(says(other, 'You are in.')).toHaveCount(0); await button(page, 'It is the same').click();
  await expect(says(page, /^It is in\./)).toBeVisible(SLOW); await expect(says(other, /^You are in\./)).toBeVisible(SLOW); await hasTask(other, 'Water the plants');
});
test('sealed: typed into the lock, dots until the passkey opens it, never on the server and never with the model', async ({ context }) => {
  const page = await withFinger(context); await begun(page); await goes(page, '#/sealed'); await expect(page.getByText('Nothing is sealed yet.')).toBeVisible(); await expect(says(page, 'This browser has no lock for these yet.')).toBeVisible(); await lockIt(page); await goes(page, '#/sealed');
  await page.locator('.to-lock select').selectOption({ label: 'PAN' }); await page.getByLabel('Type it here').fill('ABCPE1234F'); await button(page, 'Seal it').click(); await expect(button(page, 'Show PAN')).toBeVisible(SLOW); expect(await page.locator('body').innerText()).not.toContain('ABCPE1234F');
  await button(page, 'Show PAN').click(); await expect(button(page, 'Hide PAN')).toHaveText('ABCPE1234F'); await button(page, 'Hide PAN').click(); expect(await page.locator('body').innerText()).not.toContain('ABCPE1234F');
  await goes(page, '#/devices'); await copied(page); await comeIn(page, TWO); await goes(page, '#/sealed'); await button(page, 'Show PAN').click(); await expect(button(page, 'Hide PAN')).toHaveText('ABCPE1234F');
  await say(page, 'My PAN is ABCPE9876K'); await expect(page.getByText('PAN: one is sealed already', { exact: false }).first()).toBeVisible(); await button(page, 'Put it in its place').click(); await expect(page.getByText('Keep it sealed?')).toHaveCount(0); await goes(page, '#/sealed'); await button(page, 'Show PAN').click(); await expect(button(page, 'Hide PAN')).toHaveText('ABCPE9876K');
  await onlyLocked('ABCPE1234F', 'ABCPE9876K'); expect(JSON.stringify(await world('heard'))).not.toMatch(/ABCPE/);
});
test('two devices that seal a number of the same kind while apart: both are kept, the bell and the page say so on both, and the one she chooses with her lock stands everywhere', async ({ context }) => {
  const page = await context.newPage(), other = await context.newPage(); await begun(page); const key = await paperKey(page); await other.goto(at(TWO, '#/enter')); await typeKey(other, key); await expect(says(other, /^Back\. Everything is here/)).toBeVisible(SLOW);
  const seal = async (p: Page, what: string, value: string) => { await goes(p, '#/sealed'); await p.locator('.to-lock select').selectOption({ label: what }); await p.getByLabel('Type it here').fill(value); await button(p, 'Seal it').click(); await typeKey(p, key); await expect(p.locator('.sealed-list').getByText(what, { exact: true })).toBeVisible(SLOW); };
  await seal(page, 'Name on statements', 'Meera Sample'); await goes(page, '#/devices'); await copied(page); await goes(other, '#/sealed'); await button(other, 'Show Name on statements').click(); await typeKey(other, key); await expect(button(other, 'Hide Name on statements')).toHaveText('Meera Sample', SLOW);
  for (const door of [ONE, TWO]) await world('cut', `${door}`); await seal(page, 'PAN', 'ABCPE1111A'); await seal(other, 'PAN', 'ABCPE2222B'); for (const door of [ONE, TWO]) await world('mend', `${door}`);
  for (const p of [page, other]) { await expect(button(p, 'Show both')).toBeVisible({ timeout: 110_000 }); expect(await p.locator('body').innerText()).not.toContain('ABCPE'); await goes(p, '#/bell'); await expect(says(p, 'PAN: two were sealed')).toBeVisible(SLOW); expect(await p.locator('body').innerText()).not.toContain('ABCPE'); await goes(p, '#/sealed'); }
  await button(page, 'Show both').click(); await typeKey(page, key); await expect(says(page, 'ABCPE1111A')).toBeVisible(SLOW); await expect(says(page, 'ABCPE2222B')).toBeVisible(); await expect(page.locator('.apart-row').getByText(/^On .+, today at \d/)).toHaveCount(2); await expect(button(page, 'Forget it')).toHaveCount(0);
  await page.locator('.apart-row .row-in').filter({ hasText: 'ABCPE1111A' }).getByRole('button', { name: 'This one is right' }).click(); await typeKey(page, key); await expect(says(page, 'Kept. The other one is gone.')).toBeVisible(SLOW); await expect(button(other, 'Show PAN')).toBeVisible({ timeout: 110_000 });
  await button(other, 'Show PAN').click(); await typeKey(other, key); await expect(button(other, 'Hide PAN')).toHaveText('ABCPE1111A', SLOW); await onlyLocked('ABCPE1111A', 'ABCPE2222B');
});
test('while the lock is at work, a sealed row says that it cannot be opened yet, and it opens when the lock is free', async ({ context }) => {
  const page = await withFinger(context); await begun(page); await lockIt(page); await goes(page, '#/sealed'); await page.locator('.to-lock select').selectOption({ label: 'PAN' }); await page.getByLabel('Type it here').fill('ABCPE1234F'); await button(page, 'Seal it').click(); await expect(button(page, 'Show PAN')).toBeEnabled(SLOW);
  // The passkey's own sheet stays open until the test lets it go.
  await page.evaluate(() => { const keys = navigator.credentials, get = keys.get.bind(keys); keys.get = async (q) => { await new Promise<void>((go) => { addEventListener('let-go', () => { go(); }, { once: true }); }); return get(q); }; });
  await button(page, 'Show PAN').click(); await expect(button(page, 'Show PAN')).toBeDisabled(); await page.evaluate(() => { dispatchEvent(new Event('let-go')); });
  await expect(button(page, 'Hide PAN')).toHaveText('ABCPE1234F'); await expect(button(page, 'Hide PAN')).toBeEnabled(); await button(page, 'Hide PAN').click(); await expect(button(page, 'Show PAN')).toBeEnabled();
});
test('a server put back to an earlier day: the app still opens, keeps new words, and gives everything', async ({ context }) => {
  const page = await context.newPage(); await begun(page); await world('remember'); await say(page, 'Remind me to sweep the yard'); await goes(page, '#/devices'); await expect(page.locator('.title p')).toHaveText(/^Waiting|^Last/); await copied(page); await page.waitForTimeout(1500); await copied(page);
  await world('putBack'); await say(page, 'Remind me to fix the tap'); await goes(page, '#/devices'); await expect(page.locator('.title p')).toHaveText(/does not fit what is here/, SLOW);
  await page.reload(); await expect(page.locator('.title p')).toHaveText(/does not fit what is here/, SLOW); await say(page, 'Remind me to count the chairs'); await hasTask(page, 'Count the chairs'); await expect(page.getByText('Sweep the yard')).toBeVisible();
  await goes(page, '#/devices'); await button(page, 'Try again').click(); await expect(says(page, /^I looked again\./)).toBeVisible(SLOW); await expect(button(page, 'Try again')).toBeFocused();
  await goes(page, '#/bell'); await expect(page.locator('.notice')).toHaveText(/does not fit what is here/); await goes(page, '#/devices'); const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Give me everything').click()]); const all = readFileSync(await file.path(), 'utf8'); for (const x of ['Water the plants', 'Sweep the yard', 'Fix the tap', 'Count the chairs']) expect(all).toContain(x);
});
test('two tabs of one browser: the vault goes with the records to the tab in front, and nothing is lost or sent twice', async ({ context }) => {
  const page = await withFinger(context); await begun(page); await lockIt(page); await comeIn(page, TWO); const tab = await context.newPage(); await tab.goto(at(TWO)); await say(tab, 'Remind me to wash the car'); await goes(tab, '#/devices'); await copied(tab); await expect(tab.locator('.list-row')).toHaveCount(3);
  const one = await context.newPage(); await one.goto(at(ONE)); await hasTask(one, 'Wash the car'); await expect(one.getByText('Wash the car', { exact: true })).toHaveCount(1);
});
const sayYes = async (page: Page) => { await goes(page, '#/leaves'); await button(page, 'Yes, my words may go').click(); await expect(button(page, 'Stop sending my words')).toBeVisible(); };
const HARD = 'zephyr quilt marmalade ponder', heard = () => world<string[]>('heard');
test('a sentence that the device cannot read goes to the model only after a yes, and nothing with it says who asks', async ({ context }) => {
  const page = await context.newPage(); await begun(page); await say(page, HARD); await expect(says(page, 'Kept. To read that, I need your yes.')).toBeVisible(); await page.waitForTimeout(1500); expect(await heard()).toEqual([]);
  await sayYes(page); await hasTask(page, 'Oil the gate'); const all = await heard(); expect(all.length).toBeGreaterThan(0); expect(all[0]).toContain('zephyr'); expect(all[0]).not.toMatch(/Bearer|"user_id"|metadata/); await onlyLocked('zephyr');
});
/** The words that "What I used" shows for the sentence at the top of the list of what left. */
const wentWith = async (page: Page) => { await goes(page, '#/leaves'); await page.locator('section, main').getByRole('link', { name: HARD }).first().click(); const all = page.locator('details.sent'); await expect(all).toBeVisible(SLOW); await all.locator('summary').click(); return all.locator('pre').innerText(); };
test('the window is closed while the model reads: what went is written down there, and in the tab that is opened next @anywhere', async ({ context }) => {
  const page = await context.newPage(); await page.goto(at(ONE, `i#${await world<string>('invite')}`)); await say(page, 'Remind me to water the plants'); await goes(page, '#/devices'); await copied(page); await sayYes(page); await world('mode', 'hangs'); await goes(page, '#/');
  await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(HARD); await page.keyboard.press('Enter'); await expect.poll(async () => (await heard()).length, SLOW).toBeGreaterThan(0); await page.close(); await world('limits', '{"LIMIT_READ":"0"}');      // so nothing goes a second time, and only the first can be in the list
  const next = await context.newPage(); await next.goto(at(ONE)); expect(await wentWith(next)).toContain(`said: ${HARD}`); expect(JSON.stringify(await heard())).toContain(`said: ${HARD}`);
});
test('said without a connection: it is not in the list of what left until it has left @anywhere', async ({ context }) => {
  const page = await context.newPage(); await page.goto(at(ONE, `i#${await world<string>('invite')}`)); await say(page, 'Remind me to water the plants'); await goes(page, '#/devices'); await copied(page); await sayYes(page); await context.setOffline(true); await goes(page, '#/');
  await say(page, HARD); await goes(page, '#/leaves'); await expect(button(page, 'Stop sending my words')).toBeVisible(); await page.waitForTimeout(500); await expect(page.getByRole('link', { name: HARD })).toHaveCount(0); expect(await heard()).toEqual([]);
  await context.setOffline(false); await expect(page.getByRole('link', { name: HARD }).first()).toBeVisible({ timeout: 110_000 }); expect(await wentWith(page)).toContain(`said: ${HARD}`); expect(await heard()).not.toEqual([]);
});
test('no connection, a busy model and a used-up day are each said in their own words, and what was kept is read later', async ({ context }) => {
  const page = await context.newPage(); await begun(page); await sayYes(page); await world('cut', `${ONE}`); await say(page, HARD); await expect(says(page, 'Kept on this device. I will read it when there is a connection.')).toBeVisible(SLOW); expect(await heard()).toEqual([]);
  await world('mend', `${ONE}`); await hasTask(page, 'Oil the gate', { timeout: 110_000 });
  await world('limits', '{"LIMIT_READ":"0"}'); await page.goto(at(TWO, `i#${await world<string>('invite')}`)); await goes(page, '#/devices'); await copied(page); await sayYes(page); await say(page, HARD); await expect(says(page, /^Kept\. I will read it after \d/)).toBeVisible(SLOW); await world('limits', '{"LIMIT_READ":"150"}');
});
test('before there is a key for the model: everything but its answers works and that is what stands there, and once a key is set the words are read with nothing else done', async ({ context }) => {
  await world('key', 'no'); const page = await context.newPage(); await begun(page); await say(page, 'Remind me to call the bank'); await hasTask(page, 'Call the bank'); const paper = await paperKey(page), other = await context.newPage(); await other.goto(at(TWO, '#/enter')); await typeKey(other, paper); await expect(says(other, /^Back\. Everything is here/)).toBeVisible(SLOW); await hasTask(other, 'Call the bank'); await other.close();      // it would read the words too
  await sayYes(page); await say(page, HARD); await expect(says(page, 'Kept. I am working from this device alone for now.')).toBeVisible(SLOW); expect(await heard()).toEqual([]);
  await world('key', 'yes'); await hasTask(page, 'Oil the gate', { timeout: 150_000 }); expect(await heard()).not.toEqual([]);
});
test('for the minutes in which the page is newer than the servers, or older: what is said is kept, the words are true, and it goes on by itself', async ({ context }) => {
  const page = await context.newPage(), copy = page.locator('.title p'); await begun(page); await sayYes(page);
  await world('apart', '1'); await say(page, HARD); await expect(says(page, 'Kept. I am working from this device alone for now.')).toBeVisible(SLOW); await say(page, 'Remind me to call the bank'); await goes(page, '#/devices'); await expect(copy).toHaveText(/^Waiting to be copied: /, SLOW); await expect(copy).not.toHaveText(/connection|newer|update/i); expect(await heard()).toEqual([]);
  await world('apart', '0'); await hasTask(page, 'Call the bank'); await goes(page, '#/devices'); await expect(copy).toHaveText(/^Last locked copy: /, { timeout: 60_000 }); await hasTask(page, 'Oil the gate', { timeout: 150_000 });
  await world('forgetHeard'); await world('apart', '-1'); await say(page, 'zephyr teacup lantern whisper'); await expect(says(page, 'Kept. This app has to be updated before I can read it.')).toBeVisible(SLOW); await goes(page, '#/devices'); await expect(copy).toHaveText(/^Last locked copy: /, SLOW); expect(await heard()).toEqual([]);
  await world('apart', '0'); await page.reload(); await expect.poll(async () => (await heard()).length, { timeout: 60_000 }).toBeGreaterThan(0);
});
test('somebody at an open browser: with the sheet closed no key is made and nobody is taken out, and what they ask for is on every page of the other device, where one tap ends it', async ({ context }) => {
  const page = await withFinger(context); await begun(page); await lockIt(page); await comeIn(page, TWO); const one = await context.newPage(); await one.goto(at(ONE)); await sheet(page, 'closed');
  await goes(page, '#/recovery'); await button(page, 'Show my key').click(); await expect(button(page, 'I have neither. Ask for a new key')).toBeVisible(SLOW); await expect(page.locator('[data-paper]')).toHaveCount(0);
  await goes(page, '#/devices'); await otherDevice(page).click(); await button(page, 'Shut it out').click(); await expect(says(page, 'Nothing was opened.')).toBeVisible(SLOW); await expect(says(page, /^Shut out/)).toHaveCount(0); await goes(page, '#/devices'); await expect(page.locator('.list-row')).toHaveCount(3);
  await goes(page, '#/recovery'); await button(page, 'Show my key').click(); await button(page, 'I have neither. Ask for a new key').click(); await expect(says(page, /^A new key on paper was asked for on this device\. It can be made here from/)).toBeVisible(SLOW); await expect(page.locator('[data-paper]')).toHaveCount(0);
  // The other one is open on its day, and nobody touches it.
  await expect(says(one, /^A new key on paper was asked for on Chrome/)).toBeVisible(SLOW); await goes(one, '#/notes'); await expect(says(one, /^A new key on paper was asked for/)).toBeVisible(); await button(one, 'It was me').click(); await expect(says(one, /^A new key on paper was asked for/)).toHaveCount(0);
  await one.reload(); await button(one, 'Stop it').click(); await expect(says(one, /^A new key on paper was asked for/)).toHaveCount(0, SLOW); await goes(one, '#/bell'); await expect(says(one, 'The new key on paper was stopped')).toBeVisible(SLOW); await expect(says(one, 'A new key on paper was asked for')).toBeVisible();
  await goes(page, '#/notes'); await goes(page, '#/recovery'); await expect(says(page, /^A new key on paper was asked for/)).toHaveCount(0, SLOW);
  await sheet(page, 'open'); await button(page, 'Show my key').click(); await expect(page.locator('[data-paper]')).toBeVisible(SLOW);
});
test('a stop that came while the line of the other device was down is heard when the line is back, and the words stand only once the server has it', async ({ context }) => {
  const all = () => world<Record<string, string[]>>('changes'), others = Object.keys(await all()), page = await withFinger(context); await begun(page); await lockIt(page); await comeIn(page, TWO); const one = await context.newPage(), last = async () => { const mine = Object.entries(await all()).filter(([f]) => !others.includes(f)); expect(mine).toHaveLength(1); return mine[0][1].at(-1); }; await one.goto(at(ONE)); await sheet(page, 'closed');
  await goes(page, '#/recovery'); await button(page, 'Show my key').click(); await button(page, 'I have neither. Ask for a new key').click(); await expect(says(page, /^A new key on paper was asked for on this device/)).toBeVisible(SLOW); await expect(button(one, 'Stop it')).toBeVisible(SLOW); expect(await last()).toBe('ask');
  // Without a connection nothing is stopped, and that is what stands there. (The script for keys comes with the first page about them; here no service worker keeps it.)
  await goes(one, '#/devices'); await expect(one.locator('.list-row')).toHaveCount(3, SLOW); await one.waitForTimeout(500); await world('cut', `${ONE}`); await button(one, 'Stop it').click(); await expect(says(one, 'That needs a connection. Nothing was changed.')).toBeVisible(SLOW); await expect(says(one, /^A new key on paper was asked for/)).toBeVisible(); await world('mend', `${ONE}`);
  await page.waitForTimeout(3000); await world('cut', `${TWO}`); await button(one, 'Stop it').click(); await expect(says(one, /^A new key on paper was asked for/)).toHaveCount(0, SLOW); expect(await last()).toBe('stop');
  await world('mend', `${TWO}`); await expect(says(page, /^A new key on paper was asked for/)).toHaveCount(0, SLOW); await expect(page.locator('[data-paper]')).toHaveCount(0);
});
test('a new key on paper: it is in the list and in the bell of the other device before anybody confirms it, the old one works meanwhile, and it can be closed there', async ({ context }) => {
  const page = await withFinger(context); await begun(page); const old = await paperKey(page); await goes(page, '#/recovery'); await button(page, 'Make a new key').click(); await typeKey(page, old); await expect(page.locator('[data-paper]')).toBeVisible(SLOW); const fresh = (await page.locator('[data-paper]').textContent())!; expect(fresh).not.toBe(old);
  const other = await context.newPage(); await other.goto(at(TWO, '#/enter')); await typeKey(other, old); await expect(says(other, /^Back\. Everything is here/)).toBeVisible(SLOW); await goes(other, '#/devices'); await expect(other.getByText(/^Not confirmed yet\. Since today\. It ends tomorrow at \d/)).toBeVisible(SLOW);
  await goes(other, '#/bell'); await expect(other.getByRole('heading', { name: 'Who can open your records' })).toBeVisible(); await expect(says(other, 'A key on paper was made')).toBeVisible();
  await goes(other, '#/devices'); await other.locator('.list-row').filter({ hasText: 'Not confirmed yet' }).locator('a').click(); await button(other, 'Close this way in').click(); await typeKey(other, old); await expect(says(other, 'That way in is closed.')).toBeVisible(SLOW);
  const third = await context.newPage(); await third.goto(at(THREE, '#/enter')); await typeKey(third, fresh); await expect(says(third, /does not open these records/)).toBeVisible(SLOW); await typeKey(third, old); await expect(says(third, /^Back\. Everything is here/)).toBeVisible(SLOW);
});
test('a passkey beside a key on paper: the lock is asked for before the passkey is made', async ({ context }) => {
  const page = await withFinger(context); await begun(page); const key = await paperKey(page); await goes(page, '#/devices'); await button(page, 'Lock it').click(); await expect(says(page, 'This needs your lock.')).toBeVisible(SLOW); await typeKey(page, key); await expect(says(page, /^Locked with this computer’s lock/)).toBeVisible(SLOW); await comeIn(page, TWO);
});
test('about use: a yes sends nothing on that day, and a line to the makers goes by its tap, with nothing that says who', async ({ context }) => {
  const page = await context.newPage(), out: { url: string; body: string; names: string[] }[] = []; context.on('request', (r) => { if (/\/v1\/(count|words)$/.test(r.url())) out.push({ url: r.url(), body: r.postData() ?? '', names: Object.keys(r.headers()) }); });
  await begun(page); await goes(page, '#/leaves'); await button(page, 'Yes, it may answer').click(); await expect(button(page, 'Stop answering')).toBeVisible(); await expect(says(page, 'Somebody said yes to answering.')).toBeVisible(SLOW); await page.waitForTimeout(1500); expect(out).toEqual([]);
  const form = page.locator('.makers form'); await form.getByRole('textbox').fill('quagmire lanterns for two'); await button(page, 'Show me what goes').click(); await expect(button(page, 'Send it')).toBeVisible(); expect(out).toEqual([]); await button(page, 'Send it').click(); await expect(form.getByText(/^Sent\./)).toBeVisible(SLOW);
  expect(out).toHaveLength(1); const m = JSON.parse(out[0].body) as Record<string, unknown>; expect(Object.keys(m).sort()).toEqual(['first', 'kind', 'on', 'ticket', 'words']); expect([m.words, m.on, m.first]).toEqual(['quagmire lanterns for two', 'web', true]); expect(out[0].names).not.toContain('authorization');
});
test('forget everything: here, on the server, and the way back in with it', async ({ context }) => {
  const page = await withFinger(context); await begun(page); await lockIt(page); await say(page, 'Forget everything'); await page.locator('.turn, .page-in').getByRole('button', { name: /^Forget everything/ }).first().click(); await expect(page.getByText(/^Gone from this device now\./).first()).toBeVisible(SLOW);
  await page.goto(at(ONE, '#/tasks/personal')); await expect(page.getByText('Water the plants')).toHaveCount(0); await page.goto(at(TWO, '#/enter')); await button(page, 'Use this computer’s lock').click(); await expect(page.locator('main .voice')).toBeVisible(SLOW); await expect(says(page, /^Back\./)).toHaveCount(0);
});

// ---- a Google account. Its two addresses are played here: the page where somebody picks an account, and the hidden folder. The policy of our own page is the real one, so what it refuses never gets this far.
const APP = '1234-tests.apps.googleusercontent.com';
interface Folder { files: Map<string, { name: string; words: string }>; asked: URL[]; tokens: string[]; sub: string; more: Record<string, string>; how: 'yes' | 'no' | 'unticked' }
async function atGoogle(context: BrowserContext, sub: string): Promise<Folder> {
  const f: Folder = { files: new Map(), asked: [], tokens: [], sub, more: {}, how: 'yes' }; await world('google', APP);
  await context.route('https://accounts.google.com/**', async (route) => {
    const q = new URL(route.request().url()); f.asked.push(q); const p = q.searchParams, now = Math.floor(Date.now() / 1000), leave = `leave-${f.asked.length}-${crypto.randomUUID()}`; f.tokens.push(leave);
    const word = await world<string>('word', JSON.stringify({ iss: 'https://accounts.google.com', aud: p.get('client_id'), azp: p.get('client_id'), sub: f.sub, at_hash: 'x', nonce: p.get('nonce'), iat: now, exp: now + 3600 }));
    const back: Record<string, string> = f.how === 'no' ? { error: 'access_denied', state: p.get('state')! } : { state: p.get('state')!, access_token: leave, token_type: 'Bearer', expires_in: '3599', scope: f.how === 'unticked' ? 'openid' : p.get('scope')!, id_token: word, ...f.more };
    await route.fulfill({ contentType: 'text/html', body: `<button onclick="location.href='${p.get('redirect_uri')}#${new URLSearchParams(back)}'">Meera</button>` });
  });
  await context.route('https://www.googleapis.com/**', async (route) => {
    const r = route.request(), at = new URL(r.url()), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': '*' }; if (r.method() === 'OPTIONS') { await route.fulfill({ status: 204, headers: cors }); return; }
    if (!f.tokens.includes((r.headers().authorization ?? '').replace('Bearer ', ''))) { await route.fulfill({ status: 401, headers: cors, body: '' }); return; }
    if (r.method() === 'POST') { const body = r.postData()!, id = `id${f.files.size}`; f.files.set(id, { name: /"name":"([^"]+)"/.exec(body)![1], words: /text\/plain\r\n\r\n([\w-]+)/.exec(body)![1] }); expect(body).toContain('"parents":["appDataFolder"]'); await route.fulfill({ headers: cors, json: { id } }); return; }
    const one = /\/files\/(.+)$/.exec(at.pathname)?.[1]; if (one) { await route.fulfill({ headers: cors, contentType: 'text/plain', body: f.files.get(one)!.words }); return; }
    expect(at.searchParams.get('spaces')).toBe('appDataFolder'); await route.fulfill({ headers: cors, json: { files: [...f.files].filter(([, x]) => at.searchParams.get('q') === `name = '${x.name}'`).map(([id]) => ({ id })) } });
  });
  return f;
}
const addGoogle = async (page: Page) => { await goes(page, '#/devices'); await button(page, 'Add my Google account').click(); await expect(says(page, /Whoever can open your Google account, Google itself included, can then read/)).toBeVisible(); await button(page, 'Go to Google').click(); await button(page, 'Meera').click(); };
const speaks = (page: Page) => page.evaluate(() => fetch('https://www.googleapis.com/drive/v3/files').then(() => true, () => false));
test('a Google account, from the first yes to a new laptop with nothing typed: two taps there, the token never comes to us, and afterwards the page can no longer speak to Google', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'en-IN', timezoneId: 'Asia/Kolkata', viewport: { width: 390, height: 844 } }), f = await atGoogle(context, '9001'), sent: string[] = [], refused: string[] = [];
  context.on('request', (r) => { if (r.url().includes('/v1/')) sent.push(r.url() + (r.postDataBuffer()?.toString('latin1') ?? '') + JSON.stringify(r.headers())); });
  const page = await context.newPage(); await begun(page); await addGoogle(page); await expect(says(page, 'Your Google account opens your records too now, and not what is sealed.')).toBeVisible(SLOW); expect(page.url()).toBe(at(ONE, '#/devices')); { const left = await page.evaluate(() => JSON.stringify([{ ...sessionStorage }, { ...localStorage }, history.state, location.href])); for (const x of ['after-google', '"google"', ...f.tokens, [...f.files.values()][0].words]) expect(left, 'nothing of it stays in the window').not.toContain(x); }
  await expect(page.locator('.list-row').filter({ hasText: 'Google account' })).toBeVisible(); await expect(button(page, 'Add my Google account')).toHaveCount(0); await expect(button(page, 'Lock it')).toBeVisible();
  page.on('console', (m) => { if (/content security policy/i.test(m.text())) refused.push(m.text()); }); expect(await speaks(page)).toBe(false); expect(refused.length).toBeGreaterThan(0);
  const q = f.asked[0].searchParams; expect(Object.fromEntries(['scope', 'response_type', 'redirect_uri'].map((k) => [k, q.get(k)]))).toEqual({ scope: 'openid https://www.googleapis.com/auth/drive.appdata', response_type: 'id_token token', redirect_uri: at(ONE, 'g') });
  const laptop = await context.newPage(); await laptop.goto(at(TWO, '#/enter')); const t = Date.now(); await button(laptop, 'Use my Google account').click(); await button(laptop, 'Meera').click(); await expect(says(laptop, /^Are these yours\? Your Google account opens them since .*, and one browser opens them too/)).toBeVisible(SLOW); await button(laptop, 'Yes, they are mine').click(); await expect(says(laptop, /^Back\. Everything is here up to/)).toBeVisible(SLOW); expect(Date.now() - t, 'our part and the pages between').toBeLessThan(15_000); expect(laptop.url()).toBe(at(TWO)); await hasTask(laptop, 'Water the plants');
  expect(f.files.size).toBe(1); const [{ name, words }] = [...f.files.values()], half = Buffer.from(words, 'base64url'); expect(half.length).toBe(32); expect(f.tokens).toHaveLength(2); expect(sent.length).toBeGreaterThan(5);
  for (const x of sent) for (const secret of [...f.tokens, words, half.toString('latin1'), name]) expect(x.includes(secret), 'neither the leave for the folder nor what lies in it').toBe(false);
  for (const x of [...f.tokens, words, half.toString('hex')]) expect(await world('holds', x)).toEqual([]); expect(await world('holds', '9001'), 'nor does Google’s number for her lie on our disk').toEqual([]);
  await goes(page, '#/bell'); await expect(page.getByText('With your Google account').first()).toBeVisible(SLOW);
  // What was changed from there is marked, and goes back in one go.
  await hasTask(laptop, 'Water the plants'); await say(laptop, 'Remind me to pay Kiran'); await hasTask(laptop, 'Pay Kiran'); await hasTask(page, 'Pay Kiran', { timeout: 60_000 }); await goes(page, '#/bell'); await page.locator('.list-row').filter({ hasText: /^.*came in/ }).filter({ hasText: 'changed' }).first().getByRole('link').click();
  await expect(page.getByRole('heading', { name: 'Changed through your Google account' })).toBeVisible(SLOW); await expect(says(page, 'Pay Kiran')).toBeVisible(); await button(page, 'Take it all back').click(); await expect(says(page, /^Put back, /)).toBeVisible(); await expect(button(page, 'Take it all back')).toHaveCount(0);
  await expect(button(page, 'Undo')).toBeVisible(); await goes(page, '#/tasks/personal'); await expect(page.getByText('Water the plants')).toBeVisible(); await expect(page.getByText('Pay Kiran')).toHaveCount(0); await expect(async () => { await laptop.reload(); await expect(laptop.getByText('Water the plants')).toBeVisible(); await expect(laptop.getByText('Pay Kiran')).toHaveCount(0); }).toPass(SLOW); await context.close(); await world('google');
});
test('a Google account: a no, a box that is not ticked, an answer nobody asked for, somebody else’s account and an empty folder are each said, and nothing opens', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'en-IN', timezoneId: 'Asia/Kolkata', viewport: { width: 390, height: 844 } }), f = await atGoogle(context, '9002'), page = await context.newPage(); await begun(page);
  f.how = 'no'; await addGoogle(page); await expect(says(page, 'Google was not used. Nothing was changed.')).toBeVisible(SLOW); f.how = 'unticked'; await addGoogle(page); await expect(says(page, /^Google gave no leave for the hidden folder/)).toBeVisible(SLOW); expect(f.files.size).toBe(0);
  f.how = 'yes'; f.more = { state: 'another' }; await addGoogle(page); await expect(says(page, /^That answer did not belong/)).toBeVisible(SLOW); expect(f.files.size).toBe(0); f.more = {}; await expect(page.locator('.list-row').filter({ hasText: 'Google account' })).toHaveCount(0);
  await addGoogle(page); await expect(says(page, /^Your Google account opens your records too/)).toBeVisible(SLOW); const other = await context.newPage(), come = async () => { await goes(other, '#/enter'); await button(other, 'Use my Google account').click(); await button(other, 'Meera').click(); };
  // Somebody is led here with an answer of a stranger's, who wants her to write into the stranger's records.
  await other.goto(at(TWO, 'g#state=x&access_token=y&id_token=z&scope=openid')); await expect(says(other, /^That answer did not belong/)).toBeVisible(SLOW); f.sub = '9003'; await come(); await expect(says(other, 'No records here open with that Google account.')).toBeVisible(SLOW);
  f.sub = '9002'; f.files.clear(); await come(); await expect(says(other, /^Half of the key is missing in your Google account/)).toBeVisible(SLOW); await expect(other.getByText('Water the plants')).toHaveCount(0); await context.close(); await world('google');
});
test('switched off there is no button, no word about Google and no address for it', async ({ context }) => {
  const page = await withFinger(context); await begun(page); await goes(page, '#/devices'); await expect(button(page, 'Lock it')).toBeVisible(); await expect(page.getByText(/google/i)).toHaveCount(0); const other = await context.newPage(); await other.goto(at(TWO, '#/enter')); await expect(button(other, 'Use my key on paper')).toBeVisible(); await expect(other.getByText(/google/i)).toHaveCount(0); expect((await fetch(at(TWO, 'g'))).status).toBe(404);
});
