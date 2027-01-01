// Google is the one way in (issue 171), played whole: our own servers, and an invented Google. Its two addresses are played here: the page where somebody picks an account, and the hidden folder.
// The policy of our own page is the real one, so what it refuses never gets this far.
import { holds } from './held.ts';
import { mayGo, mayGoAlready, taken } from './may-go.ts';
import type { BrowserContext } from '@playwright/test';
import { expect, type Page, test } from '../errors.ts';
import { account, APP, at, button, first, goes, google, hasTask, inside, LEAVE, ONE, say, says, seal, seen, SLOW, THREE, TWO, window_, world } from './google-played.ts';

test.afterEach(async () => { await world('google'); await world('limits', JSON.stringify({ OPEN_FOR_ALL: 'choices' })); });

test('Continue with Google: an invite and two taps on the first device, two taps on the second, the same records on both, and the key goes nowhere but to the folder', async ({ browser }) => {
  const context = await browser.newContext(window_), f = await account(context), sent: string[] = []; context.on('request', (r) => { if (r.url().includes('/v1/')) sent.push(r.url() + (r.postDataBuffer()?.toString('latin1') ?? '') + JSON.stringify(r.headers())); });
  const page = await first(context); expect(f.files.size).toBe(1); expect(page.url()).toBe(at(ONE)); await say(page, 'Remind me to water the plants');
  expect(Object.fromEntries(['scope', 'response_type', 'redirect_uri'].map((k) => [k, f.asked[0].get(k)]))).toEqual({ scope: LEAVE, response_type: 'token', redirect_uri: at(ONE, 'g') });
  const laptop = await context.newPage(); await laptop.goto(at(TWO)); await inside(laptop); await hasTask(laptop, 'Water the plants'); await seen(laptop, 'g3-second'); expect(f.files.size, 'one key for all').toBe(1);
  const { key, vault } = JSON.parse([...f.files.values()][0]) as { key: string; vault: string }, bytes = Buffer.from(key, 'base64url'); expect(bytes.length).toBe(32); expect(vault).toHaveLength(43); expect(sent.length).toBeGreaterThan(5);
  for (const x of sent) for (const secret of [key, bytes.toString('latin1'), bytes.toString('hex'), ...f.tokens]) expect(x.includes(secret), 'neither the key nor the leave for the folder').toBe(false); for (const x of [key, bytes.toString('hex'), ...f.tokens]) expect(await world('holds', x)).toEqual([]);
  const left = await page.evaluate(() => JSON.stringify([{ ...sessionStorage }, { ...localStorage }, history.state, location.href])); for (const x of [key, ...f.tokens]) expect(left).not.toContain(x); expect(await page.evaluate(() => fetch('https://www.googleapis.com/drive/v3/files').then(() => 'spoke', () => 'refused')), 'and the page can no longer speak to Google').toBe('refused'); expect(f.else).toEqual([]);
  await context.close();
});
test('whoever came in can tell: a line that did not stand there before the button, on the first device and on the next, and an invite that was used says so', async ({ browser }) => {
  const context = await browser.newContext(window_); await account(context); const page = await context.newPage(), invite = `i#${await world<string>('invite')}`, head = (p: Page) => p.getByRole('heading', { level: 1 }); await page.goto(at(ONE, invite)); await expect(button(page, 'Continue with Google')).toBeVisible(SLOW); await expect(page.locator('main')).not.toContainText('You are in'); const before = await page.locator('main').innerText();
  await google(page); await expect(head(page)).toHaveText('You are in. Tell me the first thing.', SLOW); await expect(page.locator('main')).not.toContainText('18 and over'); for (const line of before.split('\n').filter((x) => x.trim() && !/^(?:Privacy|Terms)(?: (?:Privacy|Terms))*$/.test(x.trim()))) await expect(page.locator('main'), line).not.toContainText(line); await seen(page, 'g2-in');
  await say(page, 'Remind me to water the plants'); const laptop = await context.newPage(); await laptop.goto(at(TWO)); await google(laptop); await expect(says(laptop, 'You are in. Your records are here.')).toBeVisible(SLOW); await seen(laptop, 'g3-second'); await context.close();
  // Somebody else, with the same invite and an account of their own.
  const other = await browser.newContext(window_); await account(other); const late = await other.newPage(); await late.goto(at(THREE, invite)); await google(late); await expect(says(late, 'This invite was used already, and nobody new can come in without one just now. If it was you, tap Continue with Google with the same account.')).toBeVisible(SLOW); await seen(late, 'g5-used'); await button(late, 'Go on').click(); await expect(button(late, 'Continue with Google')).toBeVisible(SLOW); await other.close();
});
test('what is sealed opens with it too, on both devices, and nobody is asked for a lock', async ({ browser }) => {
  const context = await browser.newContext(window_); await account(context); const page = await first(context); await say(page, 'Remind me to water the plants');
  await seal(page); await seen(page, 'g4-sealed'); await button(page, 'Show PAN').click(); await expect(page.getByText('ABCPE1234F')).toBeVisible();
  const laptop = await context.newPage(); await laptop.goto(at(TWO)); await inside(laptop); await hasTask(laptop, 'Water the plants'); await goes(laptop, '#/sealed'); await button(laptop, 'Show PAN').click(); await expect(laptop.getByText('ABCPE1234F')).toBeVisible(SLOW); await context.close();
});
test('a device that is shut out: Google once, a new key, the lost one can open nothing with the old, and the third goes on', async ({ browser }) => {
  const context = await browser.newContext(window_), f = await account(context), page = await first(context); await say(page, 'Remind me to water the plants'); const [was] = f.files.values(); await seal(page);
  const third = await context.newPage(); await third.goto(at(THREE)); await inside(third); await hasTask(third, 'Water the plants');
  const lost = await context.newPage(); await lost.goto(at(TWO)); await inside(lost); await hasTask(lost, 'Water the plants'); await goes(page, '#/devices'); const row = page.locator('.list-row').locator('a').nth(2);              // in the order they came: this one, the third, the lost one
  await expect(row).toBeVisible(SLOW);
  await row.click(); await button(page, 'Shut it out').click(); await button(page, 'Meera').click(); await expect(page.getByText('Shut out. It can open nothing new.').first()).toBeVisible(SLOW); await seen(page, 'g5-out'); expect(f.files.size).toBe(1); expect([...f.files.values()][0]).not.toBe(was);
  // Whoever has the lost device has its drawer, and the old key in it.
  const stolen = new Map([['old', was]]), now = f.files; f.files = stolen; const far = await browser.newContext(window_), g = await account(far); g.files = stolen; const thief = await far.newPage(); await thief.goto(at(TWO)); await google(thief); await expect(thief.getByText('What this Google account opened was forgotten.').first()).toBeVisible(SLOW); f.files = now; await far.close();
  await goes(third, '#/devices'); await expect(third.locator('section').filter({ has: third.getByRole('heading', { name: 'Devices', exact: true }) }).locator('.list-row'), 'two devices are in; below them stands who came and went').toHaveCount(2, SLOW); await goes(third, '#/sealed'); await button(third, 'Show PAN').click(); await expect(third.getByText('This needs your Google account.').first()).toBeVisible(SLOW); await seen(third, 'g7-stale'); await google(third); await button(third, 'Show PAN').click(); await expect(third.getByText('ABCPE1234F')).toBeVisible(SLOW);
  // The lost one says so, and the third asks Google once and then opens what is sealed.
  await lost.reload(); await goes(lost, '#/devices'); await expect(lost.getByText('This device was shut out from another one.').first()).toBeVisible(SLOW); await context.close();
});
test('a no at Google, a box that is not ticked, an answer nobody asked for, Google silent, and an empty folder without an invite: each is said, and somebody stands where they stood', async ({ browser }) => {
  const context = await browser.newContext(window_), f = await account(context), page = await context.newPage(); await page.goto(at(ONE));
  for (const [how, line] of [['no', 'You said no at Google.'], ['unticked', 'leave its box ticked'], ['forged', 'does not fit what was asked here'], ['yes', 'Was it another account?']] as const) { f.how = how; await google(page); await expect(page.getByText(line).first()).toBeVisible(SLOW); await seen(page, `g6-${how}`); await button(page, how === 'yes' || how === 'no' ? 'Not now' : 'Go on').click(); await expect(button(page, 'Continue with Google')).toBeVisible(); }
  f.down = true; await google(page); await expect(page.getByText('Google did not answer.').first()).toBeVisible(SLOW); expect(f.files.size).toBe(0); await context.close();
});

/** Records of the old kind, begun while the switch was off, in a browser that holds them still. `lock`: with a lock of their own, which holds the copy on the server. */
async function before(context: BrowserContext, lock = false, code?: string) {
  await world('google'); const page = await context.newPage(); if (lock) { const cdp = await context.newCDPSession(page); await cdp.send('WebAuthn.enable'); await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true, hasPrf: true } }); }
  await page.goto(at(ONE, `i#${code ?? await world<string>('invite')}`)); await taken(page, () => button(page, 'I am 18 or over. Use my invite').click()); await expect.poll(() => page.url()).toBe(at(ONE)); await say(page, 'Remind me to paint the fence'); await goes(page, '#/devices'); if (lock) { await button(page, 'Lock it').click(); await expect(page.getByText(/^Locked with this computer’s lock/).first()).toBeVisible(SLOW); } await expect(page.locator('.title p')).toHaveText(/^Last locked copy: /, SLOW); return page;
}
/** Records that Google does not open yet have the button on the page You. */
const fromYou = async (page: Page) => { await goes(page, '#/you'); await expect(page.getByText('Then your records open on your other devices too.')).toBeVisible(SLOW); };
test('records from before Google stay: whoever adds the account finds them on the next device, also when an invite was opened that is used already', async ({ browser }) => {
  const context = await browser.newContext(window_), used = await world<string>('invite'), page = await before(context, false, used), was = Object.keys(await world<object>('changes')).length, f = await account(context);
  await page.goto('about:blank'); await page.goto(at(ONE, `i#${used}`)); await hasTask(page, 'Paint the fence'); await fromYou(page); await google(page); await expect.poll(() => f.files.size, SLOW).toBe(1); await expect(page.locator('main')).toBeVisible(SLOW); await page.waitForTimeout(2000); await page.goto('about:blank'); await page.goto(at(ONE)); await hasTask(page, 'Paint the fence'); await goes(page, '#/you'); await expect(page.getByText('Forget everything').first()).toBeVisible(SLOW); await expect(button(page, 'Continue with Google')).toHaveCount(0);
  const next = await context.newPage(); await next.goto(at(TWO)); await inside(next); await hasTask(next, 'Paint the fence'); expect(Object.keys(await world<object>('changes')), 'no second vault').toHaveLength(was); await context.close();
});
test('a folder that opens other records gets no second key beside them, and both stay as they are', async ({ browser }) => {
  const other = await browser.newContext(window_), context = await browser.newContext(window_), page = await before(context), f = await account(other); await first(other).then((x) => say(x, 'Remind me to water the plants')); const g = await account(context); g.files = f.files;
  await page.goto('about:blank'); await page.goto(at(ONE)); await fromYou(page); await google(page); await expect(page.getByText('This Google account opens other records already, so nothing was changed.').first()).toBeVisible(SLOW); expect(f.files.size).toBe(1); await button(page, 'Not now').click(); await hasTask(page, 'Paint the fence');
  const next = await other.newPage(); await next.goto(at(TWO)); await inside(next); await hasTask(next, 'Water the plants'); await other.close(); await context.close();
});
test('records from before Google stay whatever goes wrong: a no at Google, Google silent, no connection to us, a lock of their own', async ({ browser }) => {
  const context = await browser.newContext(window_), page = await before(context, true), f = await account(context); await page.goto('about:blank'); await page.goto(at(ONE)); await hasTask(page, 'Paint the fence');
  f.how = 'no'; await fromYou(page); await google(page); await expect(page.getByText('You said no at Google.').first()).toBeVisible(SLOW); await button(page, 'Not now').click(); f.how = 'yes';
  f.down = true; await fromYou(page); await google(page); await expect(page.getByText('Google did not answer.').first()).toBeVisible(SLOW); await button(page, 'Go on').click(); f.down = false;
  await context.route('**/v1/**', (r) => r.abort()); await fromYou(page); await google(page); await expect(page.locator('main .voice').first()).toBeVisible(SLOW); await button(page, /^(Not now|Go on)$/).click(); await context.unroute('**/v1/**');
  await fromYou(page); await google(page); await expect(button(page, /^(Not now|Go on)$/)).toBeVisible(SLOW); await button(page, /^(Not now|Go on)$/).click(); await expect.poll(() => f.files.size, 'a key that opens nothing does not stay in the folder').toBe(0); await hasTask(page, 'Paint the fence'); await context.close();
});
test('records that Google opens stay, and no other folder gets a key for them: not another account, not an empty folder, not without a connection to us', async ({ browser }) => {
  const context = await browser.newContext(window_), f = await account(context), page = await first(context); await say(page, 'Remind me to water the plants'); await hasTask(page, 'Water the plants'); const key = new Map(f.files);
  // The first page is not shown to them at all, so the road is walked by its address: the question is asked as the button asks it.
  for (const [files, invite, cut] of [[new Map(), true], [new Map([['x', JSON.stringify({ v: 1, vault: 'A'.repeat(43), key: 'B'.repeat(42) + 'A' })]]), true], [new Map(), false], [new Map(), true, true]] as const) {
    f.files = new Map(files); await page.goto('about:blank'); await page.goto(at(ONE, invite ? `i#${await world<string>('invite')}` : '')); await expect(button(page, 'Continue with Google')).toHaveCount(0); await hasTask(page, 'Water the plants');
    if (cut) await context.route('**/v1/**', (r) => r.abort());
    await page.evaluate((app) => { const state = 'A'.repeat(43); sessionStorage.setItem('google-way', JSON.stringify({ how: { how: 'go' }, state, at: Date.now(), from: '' })); location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: app, redirect_uri: `${location.origin}/g`, scope: 'https://www.googleapis.com/auth/drive.appdata', state })}`); }, APP); await button(page, 'Meera').click();
    await expect(page.getByText(/Your key is not in this Google account|Was it another account|What this Google account opened was forgotten|could not reach|connection/i).first()).toBeVisible(SLOW); await button(page, /^(Not now|Go on)$/).click(); await hasTask(page, 'Water the plants'); expect(f.files.size, 'nothing is put there').toBe(files.size); if (cut) await context.unroute('**/v1/**');
  }
  f.files = key; const again = await context.newPage(); await again.goto(at(TWO)); await inside(again); await hasTask(again, 'Water the plants'); await context.close();
});
/** A phone that is slow at everything. What its page says is written down at each change, over all the loads on the way. */
async function slowly(context: BrowserContext) {
  const page = await context.newPage(), said: string[] = []; await page.exposeFunction('wroteThis', (t: string) => { if (t && said.at(-1) !== t) said.push(t); });
  await page.addInitScript(() => { if (location.hostname === 'localhost') new MutationObserver(() => { (globalThis as unknown as { wroteThis(t: string): void }).wroteThis(document.querySelector('main')?.innerText ?? ''); }).observe(document, { childList: true, subtree: true, characterData: true }); });
  const cdp = await context.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 }); return { page, said };
}
test('on a slow phone nothing after Google looks as if it had not worked: no button comes back, and the small text says once more where the key lies', async ({ browser }) => {
  const context = await browser.newContext(window_); await account(context); const { page, said } = await slowly(context);
  await page.goto(at(ONE, `i#${await world<string>('invite')}`)); await expect(button(page, 'Continue with Google')).toBeVisible(SLOW); await button(page, 'Continue with Google').click(); said.length = 0; await button(page, 'Meera').click();
  await expect(says(page, 'You are in. Tell me the first thing.')).toBeVisible(SLOW); await expect(page.getByText('Your records are locked on your device, and the key lies in your own Google account.')).toBeVisible(); await seen(page, 'g2-in-slow'); expect(said.filter((x) => x.includes('Continue with Google') || x.includes('Good '))).toEqual([]); expect(said.some((x) => x === 'You are in. One moment.'), said.join(' | ')).toBe(true);
  const next = await slowly(context); await next.page.goto(at(TWO)); await expect(button(next.page, 'Continue with Google')).toBeVisible(SLOW); await button(next.page, 'Continue with Google').click(); next.said.length = 0; await button(next.page, 'Meera').click(); await expect(says(next.page, /^You are in\. (?:Your records are here|Tell me the first thing)/)).toBeVisible(SLOW); expect(next.said.filter((x) => x.includes('Continue with Google') || x.includes('Good '))).toEqual([]);
  expect(said.filter((x) => x.includes('on their way')), 'nothing is on its way to the device that began').toEqual([]);
  // And at every later opening, before anything was said.
  said.length = 0; await page.reload(); await expect(says(page, 'You are in. Tell me the first thing.')).toBeVisible(SLOW); expect(said.filter((x) => x.includes('Continue with Google'))).toEqual([]); await context.close();
});
test('a second device whose records come a moment later says so when they are here, and nobody meets the old line on the way back', async ({ browser }) => {
  const context = await browser.newContext(window_); await account(context); await first(context).then((x) => say(x, 'Remind me to water the plants')); const { page, said } = await slowly(context);
  let held = true; await context.route(`http://localhost:${TWO}/v1/pull*`, (r) => (held ? r.abort() : r.continue())); await page.goto(at(TWO)); await expect(button(page, 'Continue with Google')).toBeVisible(SLOW); await google(page); await expect(says(page, 'You are in. Your records are still on their way, and need a connection.')).toBeVisible(SLOW);
  held = false; await expect(says(page, 'You are in. Your records are here.')).toBeVisible(SLOW); await expect(page.getByText('on their way')).toHaveCount(0); await hasTask(page, 'Water the plants'); said.length = 0; await goes(page, '#/'); await expect(page.getByRole('heading', { name: /\d+ \w+$/ }).first()).toBeVisible(); await page.waitForTimeout(1500); expect(said.filter((x) => x.includes('on their way'))).toEqual([]); await context.close();
});
test('after Google it says that they are in for as long as the records open, and no button and no empty page stands there', async ({ browser }) => {
  const context = await browser.newContext(window_); await account(context); const page = await context.newPage(); await page.goto(at(ONE, `i#${await world<string>('invite')}`)); await button(page, 'Continue with Google').click(SLOW); await expect(button(page, 'Meera')).toBeVisible(SLOW); const hold = await holds(page); await button(page, 'Meera').click();
  await expect(says(page, 'You are in. One moment.')).toBeVisible(SLOW); await hold.opening(); await expect(says(page, 'You are in. One moment.')).toBeVisible(); await expect(button(page, 'Continue with Google')).toHaveCount(0);
  await hold.free(); await expect(says(page, 'You are in. Tell me the first thing.')).toBeVisible(SLOW); await context.close();
});
test('whoever looked at something else while their records came meets no day from before them, also while the new one is not there yet', async ({ browser }) => {
  const context = await browser.newContext(window_); await account(context); await first(context).then((x) => say(x, 'Remind me to water the plants')); const page = await context.newPage(), hold = await holds(page, 'again'), OLD = /on their way/;
  let held = true; await context.route(`http://localhost:${TWO}/v1/pull*`, (r) => (held ? r.abort() : r.continue())); await page.goto(at(TWO)); await google(page); await expect(page.getByText(OLD).first()).toBeVisible(SLOW);
  // Whoever has just come in is told so once. At the second look it is the day itself that says it, and this is what a page remembers.
  const away = async () => { await goes(page, '#/tasks'); await expect(page.getByText(OLD)).toHaveCount(0); }; await away(); await goes(page, '#/'); await expect(page.getByText(OLD)).toBeVisible(SLOW); await away(); held = false; const task = page.getByText('Water the plants', { exact: true }).first(); await expect(task).toBeVisible(SLOW);
  await hold.again(); await goes(page, '#/'); await expect(task).toHaveCount(0); await expect(page.getByText(OLD)).toHaveCount(0, { timeout: 1 });
  await hold.free(); await expect(page.getByRole('heading', { name: /\d+ \w+$/ }).first()).toBeVisible(SLOW); await context.close();
});
test('a day that was left while the records were still to come does not stand there again with its old line', async ({ browser }) => {
  // The day that is open when they come draws itself anew. One that was left before is only remembered, and that is what would be shown again for a moment.
  const context = await browser.newContext(window_); await account(context); await first(context).then((x) => say(x, 'Remind me to water the plants')); const { page, said } = await slowly(context);
  let held = true; await context.route(`http://localhost:${TWO}/v1/pull*`, (r) => (held ? r.abort() : r.continue())); await page.goto(at(TWO)); await expect(button(page, 'Continue with Google')).toBeVisible(SLOW); await google(page); await expect(says(page, 'You are in. Your records are still on their way, and need a connection.')).toBeVisible(SLOW);
  await goes(page, '#/tasks'); await goes(page, '#/'); await expect(page.getByText('on their way').first()).toBeVisible(SLOW); await goes(page, '#/tasks'); held = false; await hasTask(page, 'Water the plants');
  said.length = 0; await goes(page, '#/'); await expect(page.getByRole('heading', { name: /\d+ \w+$/ }).first()).toBeVisible(); await page.waitForTimeout(1500); expect(said.filter((x) => x.includes('on their way'))).toEqual([]); await context.close();
});
const sayYes = async (page: Page) => { await goes(page, '#/leaves'); await button(page, 'Yes, my words may go').click(); await expect(button(page, 'Stop sending my words')).toBeVisible(); mayGoAlready(page); }, ASKS = 'Can I say yes to forty costumes?', CLOSED = 'I do not help with choices yet';
test('a link that opens help with choices does so for somebody who is signed in already, at once and without Google', async ({ browser }) => {
  await world('limits', JSON.stringify({ OPEN_FOR_ALL: '' }));       // as it was before they were open for everybody
  const context = await browser.newContext(window_), f = await account(context), page = await first(context); await sayYes(page); await say(page, ASKS); await expect(page.getByText(CLOSED).first()).toBeVisible(SLOW); const asked = f.asked.length;
  const link = await world<string>('invite', 'choices'); await page.goto('about:blank'); await page.goto(at(ONE, `i#${link}`)); await expect(says(page, 'You can ask me about choices now')).toBeVisible(SLOW); expect(page.url()).toBe(at(ONE)); expect(f.asked.length).toBe(asked); await say(page, ASKS); await page.waitForTimeout(4000); await expect(page.getByText(CLOSED)).toHaveCount(0);
  // The same link once more, and an ordinary one: nothing is said, and nothing is lost.
  for (const code of [link, await world<string>('invite')]) { await page.goto('about:blank'); await page.goto(at(ONE, `i#${code}`)); await expect(page.getByRole('textbox', { name: 'Tell Vidura, or ask' })).toBeVisible(SLOW); await page.waitForTimeout(2000); await expect(page.getByText('You can ask me about choices now')).toHaveCount(0); }
  await say(page, ASKS); await page.waitForTimeout(4000); await expect(page.getByText(CLOSED)).toHaveCount(0); await context.close();
});
test('a new account begun with a link that opens help with choices is helped with one from its first day, and one begun with an ordinary link is not', async ({ browser }) => {
  await world('limits', JSON.stringify({ OPEN_FOR_ALL: '' }));
  for (const word of ['choices', '']) {
    const context = await browser.newContext(window_); await account(context); const page = await context.newPage(); await page.goto(at(ONE, `i#${await world<string>('invite', word)}`)); await inside(page); await page.waitForTimeout(1500); await sayYes(page);
    await world('forgetHeard'); await say(page, ASKS); await page.waitForTimeout(4000); await seen(page, `g20-${word || 'ordinary'}`); const heard = (await world<string[]>('heard')).length;
    // The stand-in for the model cannot weigh. That it is asked to is what the word opens: one question to read the sentence, and more for the choice.
    if (word) { await expect(page.getByText(CLOSED)).toHaveCount(0); expect(heard, 'the choice is weighed').toBeGreaterThan(1); } else { await expect(page.getByText(CLOSED).first()).toBeVisible(); expect(heard, 'the sentence is read, and nothing more').toBe(1); }
    await context.close();
  }
});
test('help with choices is open for whoever is in, with an ordinary invite', async ({ browser }) => {
  const context = await browser.newContext(window_); await account(context); const page = await first(context); await sayYes(page); await say(page, ASKS); await page.waitForTimeout(4000); await expect(page.getByText(CLOSED)).toHaveCount(0); await context.close();
});
test('a link that opens help with choices keeps its word for whoever comes in with Google on a new device by it', async ({ browser }) => {
  await world('limits', JSON.stringify({ OPEN_FOR_ALL: '' }));
  const context = await browser.newContext(window_), f = await account(context); await first(context).then((x) => say(x, 'Remind me to water the plants')); const next = await context.newPage(); await next.goto(at(TWO, `i#${await world<string>('invite', 'choices')}`)); await google(next); await expect(says(next, 'You can ask me about choices now')).toBeVisible(SLOW); expect(f.files.size, 'the records from before, and no second ones').toBe(1); mayGoAlready(next); await say(next, ASKS); await next.waitForTimeout(4000); await expect(next.getByText(CLOSED)).toHaveCount(0); await context.close();
});
test('when enough devices came in for one day, the next is told so once and has no button that can only fail; another account still works, and tomorrow so does this one', async ({ browser }) => {
  test.setTimeout(240_000); const context = await browser.newContext(window_), f = await account(context); await first(context); let full: Page | undefined, own: BrowserContext | undefined;
  for (let k = 0; k < 9 && !full; k++) { own = await browser.newContext(window_); const g = await account(own); g.files = f.files; const page = await own.newPage(); await page.goto(at(TWO)); await google(page); await expect(says(page, /^(?:You are in\.|Enough new devices)/)).toBeVisible(SLOW); if (await page.getByText('Enough new devices').count()) full = page; else await own.close(); }
  const page = full!; await expect(says(page, 'Enough new devices came in with this Google account today. Tomorrow this one can come in too.')).toBeVisible(); await expect(button(page, 'Continue with Google')).toHaveCount(0); await expect(button(page, 'Go on')).toHaveCount(0); await expect(button(page, 'Use another account')).toBeVisible(); await seen(page, 'g12-enough');
  await page.reload(); await expect(button(page, 'Use another account')).toBeVisible(SLOW); await expect(button(page, 'Continue with Google')).toHaveCount(0); await page.evaluate(() => { localStorage.setItem('google-later', String(Date.now() - 1)); }); await page.reload(); await expect(button(page, 'Continue with Google')).toBeVisible(SLOW); await own!.close();
  // On the first device they are one line, and the list is behind it.
  const [one] = context.pages(); await one.bringToFront(); await goes(one, '#/bell'); const many = one.getByText(/^\d new devices came in/).first(); await expect(many).toBeVisible(SLOW); await expect(one.getByText(/Chrome on Linux came in/).first()).toBeHidden(); await seen(one, 'g13-bell'); await many.click(); await expect(one.getByText(/Chrome on Linux came in/).first()).toBeVisible(); await seen(one, 'g14-bell-open'); await context.close();
});
test('who came in is cleared from the bell, stands under Your devices, and the next device has its line all the same', async ({ browser }) => {
  const context = await browser.newContext(window_), f = await account(context), one = await first(context), came = (page: Page) => page.locator('main .list-row').filter({ hasText: /came in/ });
  const comes = async (door: number) => { const own = await browser.newContext(window_), g = await account(own); g.files = f.files; const page = await own.newPage(); await page.goto(at(door)); await inside(page); return { own, page }; };
  const b = await comes(TWO); await one.bringToFront(); await goes(one, '#/bell'); await expect(came(one)).toHaveCount(1, SLOW); const clear = one.getByRole('button', { name: /^(Clear all: .*|Dismiss: .* came in)$/ }).first(); await clear.click(); await expect(came(one)).toHaveCount(0); await one.reload(); await goes(one, '#/bell'); await expect(one.getByRole('heading', { name: 'Waiting on you' })).toBeVisible(SLOW); await one.waitForTimeout(3000); await expect(came(one)).toHaveCount(0);
  await goes(one, '#/devices'); await expect(came(one).first()).toBeVisible(SLOW); await seen(one, 'g15-devices'); await goes(one, '#/bell'); const c = await comes(THREE); await one.bringToFront(); await expect(came(one)).toHaveCount(1, SLOW); await expect(came(one)).not.toContainText('2 new devices'); await seen(one, 'g16-next'); for (const x of [b, c]) await x.own.close(); await context.close();
});
test('Forget everything: only an "are you sure", the key at Google opens nothing any more, and a new invite begins anew beside it', async ({ browser }) => {
  const context = await browser.newContext(window_), f = await account(context), page = await first(context); await say(page, 'Remind me to water the plants'); await goes(page, '#/you'); await button(page, 'Forget everything').click(); await page.locator('.turn, .page-in').getByRole('button', { name: /^Forget everything/ }).first().click(); await seen(page, 'g9-forget'); await button(page, 'Yes, forget it all').click(); await expect(page.getByText(/this device is empty|gone from/i).first()).toBeVisible(SLOW);
  const again = await context.newPage(); await again.goto(at(TWO)); await google(again); await expect(again.getByText('What this Google account opened was forgotten.').first()).toBeVisible(SLOW); await again.goto(at(TWO, `i#${await world<string>('invite')}`)); await inside(again); expect(f.files.size).toBe(2); await context.close();
});
