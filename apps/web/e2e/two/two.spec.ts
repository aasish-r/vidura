// Records that the version online has written, opened by the one that is to go online: in two whole apps, over one server that is moved from the old one to the new one as a deployment does it.
// The engine's own tests hold every field on the disk (packages/engine/test/saved-by-online.test.ts, beside-online.test.ts). Here it is what a person sees, and what they do.
import type { Browser, BrowserContext } from '@playwright/test';
import { expect, type Page, test } from '../errors.ts';
import { account, at, button, goes, google, inside, ONE, SLOW, THREE, TWO, window_, world } from '../world/google-played.ts';

type V = 'old' | 'new';
const serve = (door: number, v: V) => world('serve', `${door}=${v}`), all = async (v: V) => { await world('server', v); for (const d of [ONE, TWO, THREE]) await serve(d, v); };
const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' });
/** Which version this window runs: the name of its first script. */
const runs = (page: Page) => page.evaluate(() => [...document.scripts].map((x) => /index-[^.]+/.exec(x.src)?.[0]).filter(Boolean).join());
const again = async (page: Page, door: number) => { await page.goto('about:blank'); await page.goto(at(door)); await expect(bar(page)).toBeVisible(SLOW); };
/** Vidura's own day: until four in the morning it is still the one before. */
const day = (n: number) => new Date(Date.now() + 5.5 * 36e5 - 4 * 36e5 + n * 864e5).toISOString().slice(0, 10), TODAY = day(0), TOMORROW = day(1);
/** What the stand-in for the AI reads in each sentence. */
const SAID: Record<string, object[]> = {
  'Water the plants tomorrow at 9': [{ do: 'task', what: 'Water the plants', day: TOMORROW, time: '09:00' }],
  'Paint the fence': [{ do: 'task', what: 'Paint the fence' }], 'Post the letter': [{ do: 'task', what: 'Post the letter' }], 'Oil the gate': [{ do: 'task', what: 'Oil the gate' }], 'Order the cake': [{ do: 'task', what: 'Order the cake' }], 'Call the bank': [{ do: 'task', what: 'Call the bank' }],
  'Dentist tomorrow at 5 pm': [{ do: 'event', what: 'Dentist', day: TOMORROW, time: '17:00' }],
  'Paid 500 for petrol': [{ do: 'spend', what: 'Petrol', sum: '500' }], 'Paid 80 for tea': [{ do: 'spend', what: 'Tea', sum: '80' }], 'Lent Asha 2000': [{ do: 'lend', who: 'Asha', sum: '2000' }],
  'Metformin 500 mg every day at 8 am': [{ do: 'task', name: 'Metformin', dose: '500 mg', times: ['08:00'], every: 'day', medicine: 'yes' }],
  'Thyronorm every day at 7 am': [{ do: 'task', name: 'Thyronorm', times: ['07:00'], every: 'day', medicine: 'yes' }],
  'The spare key is with Kiran': [{ do: 'note', what: 'The spare key is with Kiran' }], 'Yoga every Friday at 7 am': [{ do: 'event', what: 'Yoga', time: '07:00', every: 'week', on: [5] }],
  'My weight is 71.5 kg': [{ do: 'log', kind: 'figure', what: 'Weight', n: 71.5, unit: 'kg' }],
};
async function say(page: Page, words: string) {
  await bar(page).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice, .gutter-card .voice').first()).toBeVisible(SLOW); await page.waitForTimeout(400);
  const yes = page.locator('.may-go').getByRole('button', { name: 'Yes, you may' }); if (await yes.isVisible()) { await yes.click(); await expect(yes).toBeHidden(SLOW); await page.waitForTimeout(400); }
  const right = page.locator('main').getByRole('button', { name: 'Right', exact: true }); if (await right.count()) { await right.first().click(); await expect(right).toHaveCount(0, SLOW); }
}
/** On a page that is older than the server. Where the form of the AI's answers changed between the two, the AI does not read for that page: the words are kept, that is said, and they are read once it is updated. */
async function sayOld(page: Page, words: string): Promise<'done' | 'kept'> { await say(page, words); const kept = page.getByText('Kept. This app has to be updated before I can read it.').first(); await page.waitForTimeout(2000); if (await kept.isVisible()) return 'kept'; await has(page, [words], 'old'); return 'done'; }
/** What an older page writes reaches the other one, over whichever server: a task is ticked there, and it leaves the list here. */
async function ticks(from: Page, to: Page, words: string, v: V) { await tasks(from, 'old'); await from.getByRole('checkbox', { name: new RegExp(`^Done: ${words}`) }).click(); await expect.poll(async () => (await tasks(to, v)).some((x) => x.startsWith(words)), SLOW).toBe(false); }
/** The pages as each version calls them, and what has to stand there. */
const PAGES: [name: string, old: string, now: string][] = [['today', '#/', '#/'], ['tomorrow', `#/day/${TOMORROW}`, `#/day/${TOMORROW}`], ['tasks', '#/tasks/personal', '#/tasks'], ['money', '#/entries', '#/entries'], ['body', '#/health', '#/medicines'], ['track', '#/track/body', '#/track/body'], ['owed', '#/haveOwe', '#/haveOwe'], ['notes', '#/notes', '#/notes'], ['sealed', '#/sealed', '#/sealed'], ['groups', '#/groups', '#/groups']];
const read = async (page: Page, v: V) => { const out: Record<string, string> = {}; for (const [name, was, now] of PAGES) { await goes(page, v === 'old' ? was : now); await page.waitForTimeout(1200); out[name] = await page.locator('main').innerText(); } return out; };
/** Lines that stand in the one and not in the other, for whoever reads the run. A changed page is no loss, so nothing is red for them: what may not be lost is asked for by name. */
const differ = (who: string, a: Record<string, string>, b: Record<string, string>) => { for (const [k] of PAGES) { const x = a[k].split('\n').filter(Boolean), y = b[k].split('\n').filter(Boolean), gone = x.filter((l) => !y.includes(l)), came = y.filter((l) => !x.includes(l)); if (gone.length || came.length) process.stdout.write(`${who}, ${k}\n   GONE ${JSON.stringify(gone)}\n   CAME ${JSON.stringify(came)}\n`); } };
const HOLDS: [page: string, re: RegExp][] = [['tasks', /Water the plants/], ['tasks', /Paint the fence/], ['tomorrow', /Water the plants/], ['tomorrow', /09:00/], ['tomorrow', /Dentist/], ['tomorrow', /17:00/], ['money', /Petrol/i], ['money', /500/], ['owed', /Asha/], ['owed', /2,000/], ['body', /Metformin/], ['body', /500 mg/], ['body', /08:00/], ['body', /Thyronorm/], ['body', /07:00/], ['track', /71\.5/], ['notes', /spare key is with Kiran/], ['sealed', /PAN/], ['groups', /Flat 402/]];
/** With the version of 28 December a group that a browser made stands there alone (shelf-browser.test.ts). It comes to the person's other devices once that browser has ours. */
const GROUPS = 'groups';
const holds = (who: string, x: Record<string, string>, group = false) => { for (const [k, re] of HOLDS) if (group || k !== GROUPS) expect.soft(x[k], `${who}, ${k}`).toMatch(re); };
const tasks = async (page: Page, v: V = 'new'): Promise<string[]> => { await goes(page, '#/'); await goes(page, v === 'old' ? '#/tasks/personal' : '#/tasks'); await expect(page.getByRole('checkbox', { name: /^Done: / }).first()).toBeVisible(SLOW); return (await page.getByRole('checkbox', { name: /^Done: / }).evaluateAll((xs) => xs.map((x) => (x.getAttribute('aria-label') ?? '').replace(/^Done: /, '')))).sort(); };
const has = async (page: Page, words: string[], v: V = 'new') => { await expect.poll(async () => { const t = await tasks(page, v); return words.filter((w) => !t.some((x) => x.startsWith(w))); }, SLOW).toEqual([]); };
/** The version of 28 December lists only what hangs on Work or Personal, and ours hangs nothing there any more (decision 233). So a task of ours is not in the older one's list: it is asked for by its own page, which shows that it came. */
const addressOf = async (page: Page, words: string) => { await has(page, [words]); return (await page.getByRole('link', { name: new RegExp(words) }).first().getAttribute('href'))!; };
const there = async (ours: Page, theirs: Page, words: string) => { const to = await addressOf(ours, words); await expect.poll(async () => { await goes(theirs, '#/'); await goes(theirs, to); await theirs.waitForTimeout(500); return theirs.locator('main').innerText(); }, SLOW).toContain(words); };
const copied = async (page: Page) => { await goes(page, '#/devices'); await expect(page.locator('.title p')).toHaveText(/^Last locked copy: /, SLOW); await page.waitForTimeout(1500); };
/** Each opening of the app takes fifty of the day's questions to the AI, and here it is opened often. */
async function begin(browser: Browser, words: string[]) {
  await all('old'); await world('limits', JSON.stringify({ LIMIT_READ: '5000' })); await world('says', JSON.stringify(SAID)); const c = await browser.newContext(window_), f = await account(c), page = await c.newPage();
  // The version online may be one that takes a medicine only from whom an invite opened them for.
  await page.goto(at(ONE, `i#${await world<string>('invite', 'medicines')}`)); await inside(page); for (const s of words) await say(page, s); return { c, f, page };
}
/** On a slow machine the version of 28 December sometimes sends somebody who seals something to Google, although the key lies there. Then it is answered, and sealed once more. */
const seal = async (page: Page) => {
  for (let n = 0; n < 3; n++) {
    await goes(page, '#/'); await goes(page, '#/sealed'); if (!await button(page, 'Show PAN').count()) { await page.locator('.to-lock select').selectOption({ label: 'PAN' }); await page.getByLabel('Type it here').fill('ABCPE1234F'); await button(page, 'Seal it').click(); }
    const to = button(page, 'Meera'); await expect(button(page, 'Show PAN').or(to).or(button(page, 'Continue with Google')).first()).toBeVisible(SLOW); if (await button(page, 'Show PAN').count()) return;
    if (!await to.count()) await button(page, 'Continue with Google').first().click(); await to.click(); await expect(bar(page)).toBeVisible(SLOW); await page.waitForTimeout(2500);
  }
  await expect(button(page, 'Show PAN')).toBeVisible();
};
const opens = async (page: Page) => { await goes(page, '#/sealed'); await button(page, 'Show PAN').click(); await expect(page.getByText('ABCPE1234F')).toBeVisible(SLOW); };
const second = async (c: BrowserContext, door = TWO) => { const p = await c.newPage(); await p.goto(at(door)); await inside(p); return p; };
test.afterEach(async () => { await world('google'); await all('old'); });

test('tasks, days, hours, notes, medicines, money and groups are there after the change, on two devices, one of them still old', async ({ browser }) => {
  const { c, f, page } = await begin(browser, Object.keys(SAID).filter((x) => !/letter|gate|bank|tea/i.test(x)));
  // The tablet of tomorrow is on both; the one of today is marked as taken, whatever the hour is.
  await goes(page, '#/'); await page.waitForTimeout(800); const dose = page.getByRole('checkbox', { name: /Metformin/ }).first(); if (await dose.count()) await dose.click();
  await seal(page); await goes(page, '#/groups'); await button(page, 'Make a group').click(); await page.getByLabel('What it is called').fill('Flat 402'); await page.getByLabel(/^(What the others call you|Your name, if you like)$/).fill('Meera'); await button(page, 'Make it').click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Flat 402', SLOW); await say(page, 'Add milk to the Flat 402 list'); await copied(page);
  const other = await second(c); await has(other, ['Water the plants', 'Order the cake', 'Paint the fence'], 'old'); await copied(other); const was = await read(page, 'old'), wasThere = await read(other, 'old'), v = await runs(page); holds('before', was, true); holds('before, the second', wasThere);
  const asked = f.asked.length;
  // The server goes first. Then one device gets the new page, and the other one stays as it is.
  await world('server', 'new'); const bank = await sayOld(other, 'Call the bank'); if (bank === 'done') await has(page, ['Call the bank'], 'old'); await ticks(other, page, 'Order the cake', 'old');
  await serve(ONE, 'new'); await again(page, ONE); expect(await runs(page)).not.toBe(v); const now = await read(page, 'new'); differ('the first, updated', was, now); holds('the first, updated', now, true); await opens(page); expect(f.asked.length, 'nobody is asked for Google again').toBe(asked);
  await say(page, 'Post the letter'); await there(page, other, 'Post the letter'); if (await sayOld(other, 'Oil the gate') === 'done') await has(page, ['Oil the gate']); await ticks(other, page, 'Post the letter', 'new'); expect(await runs(other)).toBe(v); holds('the second, still old', await read(other, 'old'));
  // The group goes on, and the milk is on its list.
  await goes(page, '#/groups'); await page.getByRole('link', { name: /Flat 402/ }).click(); await expect(page.locator('.shared-row')).toContainText('Milk', SLOW);
  // Then the second one too, and a third that comes in with Google alone.
  await serve(TWO, 'new'); await again(other, TWO); expect(await runs(other)).not.toBe(v); await serve(THREE, 'new'); const third = await second(c, THREE); for (const p of [other, page, third]) await has(p, ['Oil the gate', 'Call the bank', 'Paint the fence']); await opens(third);
  for (const p of [page, other, third]) await copied(p);
  // A device lets itself into the groups after its first look at the records.
  for (const p of [other, third]) await expect.poll(async () => { await goes(p, '#/'); await goes(p, '#/groups'); await p.waitForTimeout(600); return p.locator('main').innerText(); }, SLOW).toContain('Flat 402'); const lists = []; for (const [who, p] of [['one', page], ['two', other], ['three', third]] as const) { const x = await read(p, 'new'); holds(who, x, true); if (who !== 'one') differ(`one and ${who}`, now, x); lists.push(await tasks(p)); }
  expect(lists[1]).toEqual(lists[0]); expect(lists[2]).toEqual(lists[0]); expect(f.files.size, 'one key still').toBe(1); await c.close();
});
test('what was said in the old version without a connection is kept, and the new one sends it', async ({ browser }) => {
  const { c, page } = await begin(browser, ['Paint the fence', 'Metformin 500 mg every day at 8 am']); await copied(page); const other = await second(c); await copied(other); const cut = `http://localhost:${ONE}/v1/**`;
  await c.route(cut, (r) => r.abort()); await say(page, 'Order the cake'); await page.waitForTimeout(1500); await all('new'); await again(page, ONE); await expect(page.locator('body')).not.toContainText('Continue with Google'); await has(page, ['Paint the fence']);
  await c.unroute(cut); await again(page, ONE); await copied(page); await again(other, TWO);
  // Its words were kept, and once there is a connection again the AI reads them and the task is there, on both.
  for (const p of [page, other]) await has(p, ['Order the cake', 'Paint the fence']); await c.close();
});
test('the owner’s own case: a phone that is signed in, a browser with records and no account; both get the new version, the browser signs in with the same account, and both have the same list', async ({ browser }) => {
  const { c, f, page } = await begin(browser, ['Water the plants tomorrow at 9', 'Paint the fence', 'Paid 500 for petrol', 'Metformin 500 mg every day at 8 am']); await copied(page);
  // The browser, as versions before decision 240 let it happen: it holds something and belongs to nobody. The one online lets nobody in like that where Google is the way in, so here it is not, for as long as that browser writes.
  const lone = await browser.newContext(window_); await world('google'); const web = await lone.newPage(); await web.goto(at(TWO)); await expect(bar(web)).toBeVisible(SLOW); for (const s of ['Order the cake', 'Paint the fence', 'The spare key is with Kiran']) { await bar(web).fill(s); await web.keyboard.press('Enter'); const make = button(web, 'Make it a task').first(); await expect(make).toBeVisible(SLOW); if (/cake|fence/.test(s)) { await make.click(); await has(web, [s], 'old'); } }
  const mine = await tasks(web, 'old'); process.stdout.write(`the browser alone holds: ${JSON.stringify(mine)}\n`); expect(mine, 'the browser holds tasks and got in without an account').toEqual(['Order the cake', 'Paint the fence']);
  const g = await account(lone); g.files = f.files; await all('new'); await page.goto('about:blank'); await page.goto(at(ONE)); await expect(bar(page)).toBeVisible(SLOW); await web.goto('about:blank'); await web.goto(at(TWO)); await expect(button(web, 'Continue with Google')).toBeVisible(SLOW); await expect(bar(web)).toHaveCount(0); await expect(web.getByText('There are records on this device that are not in your account yet.')).toBeVisible();
  await google(web); await expect(bar(web)).toBeVisible(SLOW); await has(web, ['Order the cake', 'Paint the fence', 'Water the plants']); await has(page, ['Order the cake', 'Paint the fence', 'Water the plants']);
  await expect.poll(async () => JSON.stringify(await tasks(web)) === JSON.stringify(await tasks(page)), SLOW).toBe(true); const list = await tasks(page); process.stdout.write(`both hold: ${JSON.stringify(list)}\n`); expect(list.filter((x) => x.startsWith('Paint the fence')).length, 'one that both had stays both, and is not lost').toBeGreaterThan(0);
  for (const p of [page, web]) { const x = await read(p, 'new'); expect(x.money).toMatch(/Petrol/i); expect(x.body).toMatch(/Metformin/); expect(x.tomorrow).toMatch(/Water the plants/); await goes(p, '#/'); await expect(p.locator('main')).toContainText('The spare key is with Kiran', SLOW); }
  expect(f.files.size, 'one key for both').toBe(1); await lone.close(); await c.close();
});
test('and the way back: what the new version wrote is there in the old one, on the same device and on another, and the new one goes on afterwards', async ({ browser }) => {
  const { c, page } = await begin(browser, ['Water the plants tomorrow at 9', 'Metformin 500 mg every day at 8 am']); const other = await second(c); await copied(page); await copied(other); await all('new'); await again(page, ONE); await again(other, TWO);
  for (const s of ['Paint the fence', 'Thyronorm every day at 7 am', 'Paid 80 for tea', 'The spare key is with Kiran', 'Dentist tomorrow at 5 pm']) await say(page, s);
  const fence = await addressOf(page, 'Paint the fence'); await copied(page); await copied(other); const was = await read(page, 'new'), asked = await runs(page);
  await all('old'); await again(page, ONE); await again(other, TWO); expect(await runs(page)).not.toBe(asked); for (const p of [page, other]) { const x = await read(p, 'old'); differ('gone back', was, x); await goes(p, fence); await expect.soft(p.locator('main')).toContainText('Paint the fence', SLOW); expect.soft(x.tomorrow).toMatch(/Dentist/); expect.soft(x.tomorrow).toMatch(/Water the plants/); expect.soft(x.money).toMatch(/Tea/i); expect.soft(x.body).toMatch(/Thyronorm/); expect.soft(x.body).toMatch(/Metformin/); expect.soft(x.notes).toMatch(/spare key/); }
  await say(page, 'Post the letter'); await has(other, ['Post the letter'], 'old'); await copied(page); await all('new'); await again(page, ONE); await again(other, TWO); for (const p of [page, other]) await has(p, ['Paint the fence', 'Post the letter', 'Water the plants']); expect(await tasks(other)).toEqual(await tasks(page)); await c.close();
});
test('what is deleted in the new version is gone on the device that is still old, stays gone after its update, and Undo brings it back on both', async ({ browser }) => {
  const { c, page } = await begin(browser, ['Paint the fence', 'Order the cake', 'The spare key is with Kiran']); const other = await second(c); await has(other, ['Paint the fence', 'Order the cake'], 'old'); await copied(other); await copied(page);
  await world('server', 'new'); await serve(ONE, 'new'); await again(page, ONE); const fence = await addressOf(page, 'Paint the fence'); await goes(page, fence); await button(page, /^Delete/).first().click(); await expect(page.getByText(/Deleted|is off|gone/i).first()).toBeVisible(SLOW); const line = page.getByRole('button', { name: 'Undo' }).first(); await expect(line).toBeVisible();
  await expect.poll(async () => (await tasks(other, 'old')).join(), SLOW).toBe('Order the cake');
  await serve(TWO, 'new'); await again(other, TWO); await expect.poll(async () => (await tasks(other)).join(), SLOW).toBe('Order the cake');
  await line.click(); for (const p of [page, other]) await has(p, ['Paint the fence', 'Order the cake']); await c.close();
});

// ---- accounts from before Google (decision 270). Nobody can make one any more, so the version that made them makes them here ----

/** A page with a made-up reader for its passkeys. It stays with the page when that goes to another door, as a person's finger does. */
async function withFinger(c: BrowserContext): Promise<Page> {
  const page = await c.newPage(), cdp = await c.newCDPSession(page); await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true, hasPrf: true } }); return page;
}
const words = (page: Page, w: string | RegExp) => page.locator('main').getByText(w).first();
/** Somebody in the version online who never met Google: an invite, a passkey, a key on paper, a number that is sealed, and a second browser that came in with that key. */
async function older(browser: Browser) {
  await world('google'); await all('old'); await world('limits', JSON.stringify({ LIMIT_READ: '5000' })); await world('says', JSON.stringify(SAID)); const c = await browser.newContext(window_), page = await withFinger(c);
  await page.goto(at(ONE, `i#${await world<string>('invite')}`)); await button(page, 'I am 18 or over. Use my invite').click(); await say(page, 'Paint the fence'); const make = button(page, 'Make it a task').first(); if (await make.isVisible()) await make.click();      // said before the invite was answered, it is kept and not read
  await has(page, ['Paint the fence'], 'old'); await goes(page, '#/devices'); await button(page, 'Lock it').click(); await expect(words(page, /^Locked with/)).toBeVisible(SLOW);
  await goes(page, '#/recovery'); await button(page, 'Show my key').click(); const use = button(page, 'Use this computer’s lock'), shown = page.locator('[data-paper]'); await expect(use.or(shown).first()).toBeVisible(SLOW); if (await use.isVisible()) await use.click(); await expect(shown).toBeVisible(SLOW); const key = (await shown.textContent())!; await button(page, 'I have written it down').click(); await expect(shown).toHaveCount(0);
  await goes(page, '#/sealed'); await page.locator('.to-lock select').selectOption({ label: 'PAN' }); await page.getByLabel('Type it here').fill('ABCPE1234F'); await button(page, 'Seal it').click(); await expect(button(page, 'Show PAN')).toBeVisible(SLOW); await copied(page);
  const other = await c.newPage(); await other.goto(at(TWO, '#/enter')); const field = other.getByLabel(/our key on paper$/); await expect(field.or(button(other, 'Use my key on paper')).first()).toBeVisible(SLOW); if (!await field.isVisible()) await button(other, 'Use my key on paper').click(); await field.fill(key); await button(other, 'Open').click(); await expect(words(other, /^Back\. Everything is here/)).toBeVisible(SLOW); await has(other, ['Paint the fence'], 'old'); await copied(other);
  return { c, page, other, key };
}
const DEVICES = (page: Page) => page.locator('section').filter({ has: page.getByRole('heading', { name: 'Devices', exact: true }) }).locator('.list-row');
const WAYS = (page: Page) => page.locator('section').filter({ has: page.getByRole('heading', { name: 'Other ways in' }) }).locator('.list-row');
/** With the key on paper, where the lock is asked for. */
const typeIt = async (page: Page, key: string) => { const field = page.getByLabel(/our key on paper$/), way = button(page, 'Use my key on paper'); await expect(field.or(way).first()).toBeVisible(SLOW); if (await way.isVisible()) await way.click(); await field.fill(key); await button(page, 'Open').click(); };

for (const where of ['where Google is the way in', 'at an address without Google']) test(`an account from before Google goes on, on both its devices, ${where}: everything is there, its old lock opens what it opened, and nothing of it is touched`, async ({ browser }) => {
  const { c, page, other, key } = await older(browser), vaults = Object.keys(await world<object>('changes')).length; await all('new'); const f = where.startsWith('where') ? await account(c) : undefined;
  for (const [p, door] of [[page, ONE], [other, TWO]] as const) { await again(p, door); await has(p, ['Paint the fence']); await goes(p, '#/devices'); await expect(DEVICES(p)).toHaveCount(2, SLOW); await expect(WAYS(p)).toHaveText([/Your device’s lock/, /Key on paper/]); }
  await say(page, 'Post the letter'); await has(other, ['Post the letter', 'Paint the fence']); await say(other, 'Oil the gate'); await has(page, ['Oil the gate']);
  await goes(page, '#/sealed'); await button(page, 'Show PAN').click(); const use = button(page, 'Use this computer’s lock'); await expect(use.or(page.getByText('ABCPE1234F')).first()).toBeVisible(SLOW); if (await use.isVisible()) await use.click(); await expect(page.getByText('ABCPE1234F')).toBeVisible(SLOW);
  await goes(other, '#/sealed'); await button(other, 'Show PAN').click(); await typeIt(other, key); await expect(other.getByText('ABCPE1234F')).toBeVisible(SLOW);
  // Where such an address leads, and that no page makes a way in any more.
  for (const to of ['#/enter', '#/recovery', '#/link']) { await goes(page, '#/'); await goes(page, to); await expect(words(page, /Nothing of yours was deleted\./), to).toBeVisible(SLOW); } await goes(page, '#/devices'); for (const x of ['Lock it', 'Let another device in', 'Show my key']) await expect(button(page, x)).toHaveCount(0);
  if (f) {
    // Its lock is not opened on the way to Google, so Google's key finds no place beside it. That is said, nothing stays in the folder, and nothing is lost.
    await expect(button(page, 'Continue with Google')).toBeVisible(); await google(page); await expect(page.getByText(/These records have a lock of their own, from before Google/).first()).toBeVisible(SLOW); expect(f.files.size).toBe(0); await button(page, 'Go on').click(); await has(page, ['Paint the fence', 'Post the letter', 'Oil the gate']);
  }
  // A lost device is shut out with the old lock, and an old way in can be closed.
  await goes(page, '#/devices'); await DEVICES(page).filter({ hasNotText: 'This one' }).locator('a').click(); await button(page, 'Shut it out').click(); await expect(use.or(words(page, /^Shut out/)).first()).toBeVisible(SLOW); if (await use.isVisible()) await use.click(); await expect(words(page, /^Shut out/)).toBeVisible(SLOW);
  await say(page, 'Water the fern'); await expect.poll(async () => { await goes(other, '#/'); await goes(other, '#/devices'); await other.waitForTimeout(500); return other.locator('main').innerText(); }, { timeout: 110_000 }).toContain('This device was shut out'); await goes(other, '#/'); await expect(other.locator('main')).not.toContainText('Water the fern');
  expect(Object.keys(await world<object>('changes')), 'no vault has gone, and none has come').toHaveLength(vaults); await c.close();
});
test('an older version asks for a new key on paper without a lock: the new one says so on every page, and one tap there ends it', async ({ browser }) => {
  const { c, page, other } = await older(browser); await world('server', 'new'); await serve(ONE, 'new'); await again(page, ONE);
  await goes(other, '#/recovery'); await button(other, /^(Show my key|Make a new key)$/).click(); await button(other, 'I have neither. Ask for a new key').click(); await expect(words(other, /^A new key on paper was asked for on this device/)).toBeVisible(SLOW);
  await expect(words(page, /^A new key on paper was asked for on Chrome/)).toBeVisible({ timeout: 110_000 }); await goes(page, '#/notes'); await expect(words(page, /^A new key on paper was asked for/)).toBeVisible(); await button(page, 'Stop it').click(); await expect(words(page, /^A new key on paper was asked for/)).toHaveCount(0, SLOW);
  await goes(page, '#/bell'); await expect(words(page, 'The new key on paper was stopped')).toBeVisible(SLOW); await expect(words(other, /^A new key on paper was asked for/)).toHaveCount(0, { timeout: 110_000 }); await c.close();
});
test('whoever comes with an older account to a new device: both addresses say what to do, and nothing is used up or deleted', async ({ browser }) => {
  const { c, key } = await older(browser), before = JSON.stringify(await world('changes')); await all('new'); await account(c); const fresh = await c.newPage();
  for (const to of ['#/enter', '#/recovery', `link#${'a'.repeat(43)}`]) { await fresh.goto('about:blank'); await fresh.goto(at(THREE, to)); await expect(words(fresh, /Nothing of yours was deleted\./), to).toBeVisible(SLOW); await expect(button(fresh, 'Continue with Google')).toBeVisible(); await expect(bar(fresh)).toHaveCount(0); }
  expect(JSON.stringify(await world('changes'))).toBe(before);
  // The version online still lets that person in with the key, so nothing at the server has gone.
  await world('google'); await serve(THREE, 'old'); await fresh.goto('about:blank'); await fresh.goto(at(THREE, '#/enter')); await typeIt(fresh, key); await expect(words(fresh, /^Back\. Everything is here/)).toBeVisible(SLOW); await c.close();
});
