// Anybody comes in by one link (decision 244), with our own servers and an invented Google, and with the switches as they go online. From the link on an empty phone to the first kept task and a medicine that rings, and what may go wrong at the door.
import { AxeBuilder } from '@axe-core/playwright';
import type { Browser, BrowserContext } from '@playwright/test';
import { expect, type Page, test } from '../errors.ts';
import { account, at, button, first, type Folder, goes, google, hasTask, inside, ONE, say, says, SLOW, seen, TWO, window_, world } from './google-played.ts';

const CLOSED = JSON.stringify({ JOIN: 'invite', OPEN_FOR_ALL: 'choices' }), vaults = async () => Object.keys(await world<object>('changes')).length, bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' });
test.beforeEach(async () => { await world('shipped'); });
test.afterEach(async () => { await world('google'); await world('limits', CLOSED); });
/** Somebody new: an empty browser and a Google account of their own, or one that another window has too. */
async function newcomer(browser: Browser, like?: Folder) { const context = await browser.newContext(window_), f = await account(context); if (like) f.files = like.files; return { context, f, page: await context.newPage() }; }
const wellMade = async (page: Page, name: string) => {
  const all = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze(); expect.soft(all.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), name).toEqual([]);
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${name}: cut off`).toBeLessThanOrEqual(0); await seen(page, name);
};

test('from the link on an empty phone to the first kept task and a medicine that rings, without an invite', async ({ browser }) => {
  const was = await vaults(), { context, f, page } = await newcomer(browser); await page.goto(at(ONE));
  // All of it can be read before anybody signs in, and one button goes on.
  for (const words of ['You rule your day.', 'shows how your plan changes', 'This is an early version.', 'Please do not rely on it alone.', 'I am for adults, 18 and over']) await expect(says(page, words), words).toBeVisible(SLOW);
  await expect(page.locator('main').getByRole('button')).toHaveCount(1); await expect(page.getByText(/invite/i)).toHaveCount(0); await wellMade(page, 'o1-first'); for (const [link, words] of [['What it cannot do yet, and the terms', 'This is an early version'], ['Privacy, in plain words', 'Privacy, in plain words']] as const) { await page.getByRole('link', { name: link }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText(words); await page.goBack(); await expect(button(page, 'Continue with Google')).toBeVisible(SLOW); }
  await inside(page); await expect(says(page, 'You are in. Tell me the first thing.')).toBeVisible(); await wellMade(page, 'o2-in'); expect(await vaults()).toBe(was + 1); expect([...f.files.values()], 'one key, and nothing else stays in the folder').toEqual([expect.stringContaining('"vault"')]);
  await say(page, 'Remind me to water the plants'); await hasTask(page, 'Water the plants');
  // Medicines are open to whoever comes by the link. Nothing rings before "Right" on the card.
  await goes(page, '#/'); await say(page, 'Remind me to take my BP tablet at 8 every night'); await expect(page.locator('.medicine-one').first()).toContainText('20:00', SLOW); await seen(page, 'o3-card'); await button(page, 'Right').click(); await goes(page, '#/health'); await expect(page.getByText(/BP tablet/).first()).toBeVisible(SLOW); await expect(page.getByText(/not ready for medicines/)).toHaveCount(0); await seen(page, 'o4-medicine');
  // And the same account on a second device finds all of it.
  const next = await newcomer(browser, f); await next.page.goto(at(TWO)); await inside(next.page); await hasTask(next.page, 'Water the plants'); expect(await vaults()).toBe(was + 1); await context.close(); await next.context.close();
});
test('two devices that begin in the same second with one Google account come into the same records', async ({ browser }) => {
  const was = await vaults(), a = await newcomer(browser), b = await newcomer(browser, a.f); await a.page.goto(at(ONE)); await b.page.goto(at(TWO));
  for (const p of [a.page, b.page]) await button(p, 'Continue with Google').click(); await Promise.all([a.page, b.page].map((p) => button(p, 'Meera').click())); for (const p of [a.page, b.page]) await expect(says(p, /^(?:You are in\.|Back\.)/)).toBeVisible(SLOW);
  expect(await vaults()).toBe(was + 1); await expect.poll(() => a.f.files.size, SLOW).toBe(1); await say(a.page, 'Remind me to water the plants'); await hasTask(b.page, 'Water the plants'); await a.context.close(); await b.context.close();
});
test('a window that was closed while it began keeps nobody out, and what it left in the folder goes', async ({ browser }) => {
  const { context, f, page } = await newcomer(browser); f.files.set('left', JSON.stringify({ v: 1, begins: true })); await page.goto(at(ONE)); await inside(page); expect(f.files.has('left')).toBe(false); expect(f.files.size).toBe(1); await context.close();
});
test('records that were begun go on in the folder where they were begun', async ({ browser }) => {
  const { context, f, page } = await newcomer(browser), was = await vaults(), hers = f.files, his = new Map<string, string>(); let cut = true;
  await context.route('https://www.googleapis.com/upload/**', async (r) => { if (cut && r.request().postData()?.includes('"vault"')) await r.fulfill({ status: 503, headers: { 'access-control-allow-origin': '*' }, body: '' }); else await r.fallback(); });
  await page.goto(at(ONE)); await google(page); await expect(page.getByText('Google did not answer.').first()).toBeVisible(SLOW); expect(await vaults()).toBe(was + 1); await button(page, 'Go on').click(); cut = false; await say(page, 'Remind me to water the plants');
  f.files = his; await goes(page, '#/you'); await google(page); await expect(page.getByText('Your key is not in this Google account.').first()).toBeVisible(SLOW); expect(his.size, 'nothing is put there').toBe(0); await seen(page, 'o9-other-folder'); await button(page, 'Not now').click();
  f.files = hers; await goes(page, '#/you'); await google(page); await expect.poll(() => [...hers.values()].map((x) => x.includes('"vault"')), SLOW).toEqual([true]); await expect(page.locator('main')).toBeVisible(SLOW);
  const next = await newcomer(browser, f); await next.page.goto(at(TWO)); await inside(next.page); await hasTask(next.page, 'Water the plants'); expect(await vaults()).toBe(was + 1); await next.context.close(); await context.close();
});
/** Somebody who types from the very moment in which the bar stands there, a letter every 20 milliseconds, as a keyboard does it: into whatever holds the caret, and nowhere when nothing does. The caret is put into the bar once, as by one tap. */
const quick = (words: string) => {
  const g = globalThis as unknown as { typed?: string; taken?: number }; let begun = false, stood = false; g.taken = 0;
  const look = () => { const b = document.querySelector<HTMLTextAreaElement>('.say textarea'); if (stood && !b) g.taken!++; stood = !!b; if (!b || begun || !sessionStorage.getItem('now')) return; begun = true; b.focus(); let n = 0;
    const t = setInterval(() => { const a = document.activeElement; if (a instanceof HTMLTextAreaElement) { a.setRangeText(words[n], a.value.length, a.value.length, 'end'); a.dispatchEvent(new InputEvent('input', { bubbles: true })); } if (++n === words.length) { clearInterval(t); g.typed = 'all'; } }, 20); };
  addEventListener('DOMContentLoaded', () => { new MutationObserver(look).observe(document, { childList: true, subtree: true }); });
};
const typesAtOnce = async (page: Page, words: string) => { await expect.poll(() => page.evaluate(() => (globalThis as unknown as { typed?: string }).typed), SLOW).toBe('all'); await expect(bar(page)).toHaveValue(words, { timeout: 5000 }); expect(await page.evaluate(() => (globalThis as unknown as { taken?: number }).taken), 'the bar was taken away again').toBe(0); };
test('whoever types the moment the bar is there loses no letter: new, back on another device, loaded again before the first word, and after Google was silent', async ({ browser }) => {
  const words = 'Remind me to water the plants', slow = async (x: { context: BrowserContext; page: Page }) => { await x.context.addInitScript(quick, words); const c = await x.context.newCDPSession(x.page); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }, now = (page: Page) => page.evaluate(() => { sessionStorage.setItem('now', 'yes'); });
  const a = await newcomer(browser); await slow(a); await a.page.goto(at(ONE)); await now(a.page); await google(a.page); await typesAtOnce(a.page, words);
  await bar(a.page).fill(''); await a.page.waitForTimeout(500); await a.page.reload(); await typesAtOnce(a.page, words); await say(a.page, words); await hasTask(a.page, 'Water the plants');
  const b = await newcomer(browser, a.f); await slow(b); await b.page.goto(at(TWO)); await now(b.page); await google(b.page); await typesAtOnce(b.page, words);
  const c = await newcomer(browser); let cut = true; await c.context.route('https://www.googleapis.com/upload/**', async (r) => { if (cut && r.request().postData()?.includes('"vault"')) { cut = false; await r.fulfill({ status: 503, headers: { 'access-control-allow-origin': '*' }, body: '' }); } else await r.fallback(); });
  await slow(c); await c.page.goto(at(ONE)); await google(c.page); await expect(c.page.getByText('Google did not answer.').first()).toBeVisible(SLOW); await now(c.page); await button(c.page, 'Go on').click(); await typesAtOnce(c.page, words); for (const x of [a, b, c]) await x.context.close();
});
test('the door is closed at the server, without a new version: nobody new comes in, whoever is in stays in, and an invite still opens it', async ({ browser }) => {
  const a = await newcomer(browser); await a.page.goto(at(ONE)); await inside(a.page); await say(a.page, 'Remind me to water the plants'); await world('limits', CLOSED); const was = await vaults();
  const b = await newcomer(browser); await b.page.goto(at(ONE)); await google(b.page); await expect(says(b.page, /nobody new can come in without an invite just now/)).toBeVisible(SLOW); await seen(b.page, 'o5-closed'); expect(await vaults()).toBe(was); expect(b.f.files.size).toBe(0);
  await a.page.reload(); await hasTask(a.page, 'Water the plants'); await say(a.page, 'Remind me to call the plumber'); const again = await newcomer(browser, a.f); await again.page.goto(at(TWO)); await inside(again.page); await hasTask(again.page, 'Call the plumber');
  const code = await world<string>('invite'); await b.page.goto('about:blank'); await b.page.goto(at(ONE, `i#${code}`)); await inside(b.page); expect(await vaults()).toBe(was + 1);
  // The same invite for somebody else: closed it is used, and open they come in without it.
  const c = await newcomer(browser); await c.page.goto(at(ONE, `i#${code}`)); await google(c.page); await expect(says(c.page, 'This invite was used already')).toBeVisible(SLOW); await world('shipped'); await c.page.goto('about:blank'); await c.page.goto(at(ONE, `i#${code}`)); await inside(c.page); expect(await vaults()).toBe(was + 2);
  for (const x of [a, b, c, again]) await x.context.close();
});
test('when enough people came today the next one is asked to come back tomorrow, and nothing is left of the try', async ({ browser }) => {
  await world('limits', JSON.stringify({ NEW_FROM_ONE: '0' })); const was = await vaults(), { context, f, page } = await newcomer(browser); await page.goto(at(ONE)); await google(page); await expect(says(page, 'Many new people came today, and that is enough for one day. Please come back tomorrow.')).toBeVisible(SLOW); await wellMade(page, 'o6-tomorrow');
  expect([await vaults(), f.files.size]).toEqual([was, 0]); await button(page, 'Go on').click(); await expect(button(page, 'Continue with Google')).toBeVisible(); await world('shipped'); await inside(page); expect(await vaults()).toBe(was + 1); await context.close();
});
test('Google silent, or our server: nothing is begun twice, and the next tap brings them in', async ({ browser }) => {
  const was = await vaults(), { context, f, page } = await newcomer(browser); await page.goto(at(ONE)); let lost = true;
  // The place is made, and the answer is lost on the way back.
  await context.route('**/v1/begin', async (r) => { if (!lost) { await r.continue(); return; } lost = false; await r.fetch(); await r.abort(); }); await google(page); await expect(button(page, 'Go on')).toBeVisible(SLOW); expect(await vaults()).toBe(was + 1); await button(page, 'Go on').click(); await inside(page); expect(await vaults()).toBe(was + 1); expect(f.files.size).toBe(1); await context.close();
});
test('whoever had records in this browser before signing in keeps them, without an invite', async ({ browser }) => {
  const context = await browser.newContext(window_), page = await context.newPage(); await world('google'); await page.goto(at(ONE)); await bar(page).fill('Paint the fence'); await page.keyboard.press('Enter'); await button(page, 'Make it a task').first().click(); await hasTask(page, 'Paint the fence');
  const f = await account(context); await page.goto('about:blank'); await page.goto(at(ONE)); await expect(says(page, 'There are records on this device that are not in your account yet.')).toBeVisible(SLOW); await google(page); await expect(bar(page)).toBeVisible(SLOW); await hasTask(page, 'Paint the fence');
  const next = await newcomer(browser, f); await next.page.goto(at(TWO)); await inside(next.page); await hasTask(next.page, 'Paint the fence'); await context.close(); await next.context.close();
});
test('the link to a group leads somebody who has no account through signing in and then into that group', async ({ browser }) => {
  const a = await newcomer(browser); await a.page.goto(at(ONE)); await inside(a.page); await say(a.page, 'Remind me to water the plants'); await goes(a.page, '#/groups'); await button(a.page, 'Make a group').click(); await a.page.getByLabel('What it is called').fill('Flat 402'); await a.page.getByLabel('Your name, if you like').fill('Meera'); await button(a.page, 'Make it').click(); await expect(a.page.getByRole('heading', { level: 1 })).toHaveText('Flat 402', SLOW);
  await button(a.page, 'Invite somebody').click(); await expect(a.page.locator('.code')).toBeVisible(SLOW); await a.page.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: async (x: { url: string }) => { (window as unknown as { sent: string }).sent = x.url; } }); }); await button(a.page, 'Send the link').click(); const link = await a.page.evaluate(() => (window as unknown as { sent: string }).sent), secret = link.split('#')[1].slice(0, 20);
  const b = await newcomer(browser); await b.page.goto(link); await expect(says(b.page, 'Then the group you were invited to opens.')).toBeVisible(SLOW); await seen(b.page, 'o7-group'); await google(b.page); await expect(says(b.page, /Your records open with your Google account/)).toBeVisible(SLOW); await button(b.page, 'Go on').click();
  await expect(b.page.getByRole('heading', { level: 1 })).toHaveText('Meera wants to share Flat 402 with you', SLOW); expect(await b.page.evaluate(() => JSON.stringify([location.href, history.state, { ...sessionStorage }, { ...localStorage }]))).not.toContain(secret); await seen(b.page, 'o8-join');
  await b.page.getByLabel('Your name, if you like').fill('Arjun'); await button(b.page, 'Join').click(); for (const p of [a.page, b.page]) await button(p, 'Yes, the same').click(SLOW); await expect(b.page.getByRole('heading', { level: 1 })).toHaveText('Flat 402', SLOW);
  // It is read once: the page of the link has nothing to open afterwards.
  await b.page.reload(); await goes(b.page, '#/join'); await expect(b.page.getByLabel('The link')).toBeVisible(SLOW); await b.page.waitForTimeout(3000); await expect(b.page.getByLabel('The link'), 'a link that was kept would be read by now').toBeVisible(); await expect(b.page.getByText(/wants to share/)).toHaveCount(0); await a.context.close(); await b.context.close();
});
test('Share Vidura: the phone’s own sheet gets one sentence and the plain address, and without a sheet the link is copied', async ({ browser }) => {
  const { context, page } = await newcomer(browser), heard: string[] = []; await page.goto(at(ONE)); await inside(page); await say(page, 'Remind me to water the plants'); await goes(page, '#/you'); const row = button(page, /^Share Vidura/); await expect(row).toBeVisible(SLOW); await row.scrollIntoViewIfNeeded(); await wellMade(page, 'o9-share');
  const copied = () => page.evaluate(() => (window as unknown as { copied: string[] }).copied);
  await page.evaluate(() => { const w = window as unknown as { sent: unknown[]; copied: string[] }; w.sent = []; w.copied = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (x: string) => { w.copied.push(x); } } }); Object.defineProperty(navigator, 'share', { configurable: true, value: async (x: unknown) => { w.sent.push(x); } }); }); await page.waitForTimeout(5000);       // what was said before is copied by now
  context.on('request', (r) => { heard.push(r.url()); }); await row.click(); await expect.poll(() => page.evaluate(() => (window as unknown as { sent: unknown[] }).sent)).toEqual([{ text: 'Vidura keeps your days, and shows what a yes costs you. It is an early version.', url: `http://localhost:${ONE}` }]);
  // Closing the sheet is an answer: nothing is copied behind somebody's back.
  await page.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: async () => { throw new DOMException('closed', 'AbortError'); } }); }); await row.click(); await page.waitForTimeout(300); expect(await copied()).toEqual([]);
  await page.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }); }); await row.click(); await expect(row).toContainText('The link is copied.'); expect(await copied()).toEqual([`http://localhost:${ONE}`]); expect(heard, 'nobody is told that it was shared').toEqual([]); await context.close();
});
test('an address alone lets nobody in, and `first` still comes with an invite', async ({ browser }) => { const context = await browser.newContext(window_); await account(context); const page = await first(context); await expect(bar(page)).toBeVisible(); await context.close(); });
test('ten openings on one day with a sentence each: all ten are read', async ({ browser }) => {
  const { context, page } = await newcomer(browser), THINGS = ['oil the gate', 'call the plumber', 'post the parcel', 'pay the milkman', 'book the hall', 'wash the car', 'mend the fan', 'sort the photos', 'air the quilts', 'feed the fish']; await page.goto(at(ONE)); await inside(page); await world('forgetHeard');
  for (const x of THINGS) { await page.goto('about:blank'); await page.goto(at(ONE)); await expect(bar(page)).toBeVisible(SLOW); await say(page, `Remind me to ${x}`); await expect.poll(async () => (await world<string[]>('heard')).some((h) => h.includes(x)), SLOW).toBe(true); await expect(page.getByText(/I will read it/)).toHaveCount(0); }
  await hasTask(page, 'Feed the fish'); await context.close();
});
