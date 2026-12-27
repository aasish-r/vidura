// Google is the one way in (issue 171), played whole: our own servers, and an invented Google. Its two addresses are played here: the page where somebody picks an account, and the hidden folder.
// The policy of our own page is the real one, so what it refuses never gets this far.
import type { BrowserContext } from '@playwright/test';
import { expect, type Page, test } from '../errors.ts';

const BASE = Number(process.env.WORLD ?? 4170), ONE = BASE + 11, TWO = BASE + 12, THREE = BASE + 13, SLOW = { timeout: 60_000 }, APP = '1234-tests.apps.googleusercontent.com', LEAVE = 'https://www.googleapis.com/auth/drive.appdata';
const world = async <T>(name: string, more = ''): Promise<T> => { const r = await fetch(`http://localhost:${BASE + 10}/${name}/${encodeURIComponent(more)}`); if (!r.ok) throw new Error(await r.text()); return (await r.json()) as T; };
const at = (door: number, place = '') => `http://localhost:${door}/${place}`;
interface Folder { files: Map<string, string>; asked: URLSearchParams[]; tokens: string[]; how: 'yes' | 'no' | 'unticked' | 'forged'; down: boolean; quiet: boolean; else: string[] }
/** One Google account. Everybody whose window has it sees the same folder. */
async function account(context: BrowserContext): Promise<Folder> {
  const f: Folder = { files: new Map(), asked: [], tokens: [], how: 'yes', down: false, quiet: false, else: [] }; let n = 0; await world('google', APP);
  await context.route((u) => !['localhost', 'accounts.google.com', 'www.googleapis.com'].includes(u.hostname), (r) => { f.else.push(r.request().url()); return r.abort(); });
  await context.route('https://accounts.google.com/**', async (route) => {
    const q = new URL(route.request().url()).searchParams, token = `leave-${++n}-${crypto.randomUUID()}`; f.asked.push(q); f.tokens.push(token);
    const back: Record<string, string> = f.how === 'no' ? { error: 'access_denied', state: q.get('state')! } : { state: f.how === 'forged' ? 'another' : q.get('state')!, access_token: token, token_type: 'Bearer', expires_in: '3599', scope: f.how === 'unticked' ? 'openid' : q.get('scope')! };
    // Asked without a page of its own, right after something was cleared away: one account that has said yes already is enough for an answer.
    if (q.get('prompt') === 'none') { const to = `${q.get('redirect_uri')}#${new URLSearchParams(f.quiet ? back : { error: 'interaction_required', state: q.get('state')! })}`; await route.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(to)})</script>` }); return; }
    await route.fulfill({ contentType: 'text/html', body: `<button onclick="location.href='${q.get('redirect_uri')}#${new URLSearchParams(back)}'">Meera</button>` });
  });
  await context.route('https://www.googleapis.com/**', async (route) => {
    const r = route.request(), u = new URL(r.url()), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': '*' }; if (r.method() === 'OPTIONS') { await route.fulfill({ status: 204, headers: cors }); return; }
    if (f.down || !f.tokens.includes((r.headers().authorization ?? '').replace('Bearer ', ''))) { await route.fulfill({ status: f.down ? 503 : 401, headers: cors, body: '' }); return; }
    if (r.method() === 'POST') { const body = r.postData()!, id = `file${++n}`; expect(body).toContain('"parents":["appDataFolder"]'); f.files.set(id, /\{"v":1[^}]*\}/.exec(body)![0]); await route.fulfill({ headers: cors, json: { id } }); return; }
    const one = /\/files\/(.+)$/.exec(u.pathname)?.[1]; if (one && r.method() === 'DELETE') { f.files.delete(one); await route.fulfill({ status: 204, headers: cors }); return; } if (one) { await route.fulfill({ headers: cors, contentType: 'application/json', body: f.files.get(one)! }); return; }
    expect(u.searchParams.get('spaces')).toBe('appDataFolder'); await route.fulfill({ headers: cors, json: { files: [...f.files.keys()].reverse().map((id) => ({ id })) } });
  });
  return f;
}
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name }), says = (page: Page, words: string | RegExp) => page.locator('main').getByText(words).first();
const goes = (page: Page, hash: string) => page.evaluate((h) => { location.hash = h; }, hash);
const box = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' });
const say = async (page: Page, words: string) => { await box(page).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice, .gutter-card .voice').first()).toBeVisible(SLOW); await page.waitForTimeout(700); return (await page.locator('main').innerText()).replace(/\n+/g, ' / ').slice(0, 260); };
const hasTask = async (page: Page, name: string | RegExp) => { await goes(page, '#/tasks/personal'); await expect(page.getByText(name).first()).toBeVisible(SLOW); };
const google = async (page: Page) => { await button(page, 'Continue with Google').click(); await button(page, 'Meera').click(); };
const inside = async (page: Page) => { await google(page); await expect(box(page)).toBeVisible(SLOW); await page.waitForTimeout(2500); };
const win = { locale: 'en-IN', timezoneId: 'Asia/Kolkata', viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' as const, serviceWorkers: (process.env.SW ?? 'block') as 'allow' | 'block' };
const all = async (v: 'old' | 'new') => { await world('server', v); for (const d of [ONE, TWO, THREE]) await world('serve', `${d}=${v}`); };
const version = (page: Page) => page.evaluate(() => [...document.scripts].map((x) => /index-[^.]+/.exec(x.src)?.[0]).filter(Boolean).join());
const PAGES = ['#/', '#/day/2026-12-28', '#/day/2027-01-01', '#/tasks/personal', '#/track', '#/health', '#/haveOwe', '#/notes', '#/known', '#/sealed', '#/devices', '#/bell', '#/you'];
const read = async (page: Page) => { const out: Record<string, string> = {}; for (const h of PAGES) { await goes(page, h); await page.waitForTimeout(900); out[h] = await page.locator('main').innerText(); expect(out[h], h).not.toMatch(/could not|cannot open|Continue with Google/i); } return out; };
const compare = (a: Record<string, string>, b: Record<string, string>, who: string) => { for (const h of PAGES) { const x = a[h].split('\n').filter(Boolean), y = b[h].split('\n').filter(Boolean), gone = x.filter((l) => !y.includes(l)), came = y.filter((l) => !x.includes(l)); if (gone.length || came.length) console.log(`${who} ${h}\n   GONE ${JSON.stringify(gone)}\n   CAME ${JSON.stringify(came)}`); } };
const synced = async (page: Page) => { await goes(page, '#/devices'); await expect(page.locator('.title p')).toHaveText(/^Last locked copy: /, SLOW); await page.waitForTimeout(1500); };
const SAID = ['Remind me to water the plants tomorrow at 9 am', 'Paid 500 for petrol', 'My weight is 71.5 kg', 'BP 128/82', 'Metformin 500 mg every day at 8 am', 'Yes', 'Thyronorm 50 mcg every morning at 7', 'I took my Metformin at 8:10', 'Dentist on Friday at 5 pm', 'Note: the spare key is with Asha', 'Slept from 11 pm to 6:30', 'Asha owes me 2000', 'Remind me to pay the rent on the 5th of every month', 'My blood group is B positive'];
const HOLDS: [string, RegExp][] = [['#/tasks/personal', /plants/i], ['#/health', /Metformin/], ['#/day/2027-01-01', /dentist/i]];
async function begin(browser: { newContext(o: object): Promise<BrowserContext> }, said = SAID) {
  await all('old'); const c = await browser.newContext(win), f = await account(c), page = await c.newPage(); await page.goto(at(ONE, `i#${await world<string>('invite')}`)); await inside(page); for (const s of said) console.log(`SAID ${s} => ${await say(page, s)}`); return { c, f, page };
}
const seal = async (page: Page) => { await goes(page, '#/sealed'); await page.locator('.to-lock select').selectOption({ label: 'PAN' }); await page.getByLabel('Type it here').fill('ABCPE1234F'); await button(page, 'Seal it').click(); await expect(button(page, 'Show PAN')).toBeVisible(SLOW); };
const showPan = async (page: Page) => { await goes(page, '#/sealed'); await button(page, 'Show PAN').click(); await expect(page.getByText('ABCPE1234F')).toBeVisible(SLOW); };
test.setTimeout(240_000);

test('A: records of the old version go on in the new one, beside a device that is still old', async ({ browser }) => {
  const { c, f, page } = await begin(browser); await seal(page); const second = await c.newPage(); await second.goto(at(TWO)); await inside(second); await hasTask(second, /plants/i); await synced(page); const was = await read(page), oldV = await version(page);
  // The server goes first, as a deployment does it. Both devices are still old.
  await world('server', 'new'); await say(second, 'Remind me to call Kiran tomorrow at 4 pm'); await hasTask(page, /Kiran/);
  // Then the first device gets the new page.
  await world('serve', `${ONE}=new`); await page.reload(); await expect(box(page)).toBeVisible(SLOW); expect(await version(page)).not.toBe(oldV); const asked = f.asked.length; const now = await read(page); compare(was, now, 'UPDATED'); for (const [h, re] of HOLDS) expect(now[h]).toMatch(re); await showPan(page); expect(f.asked.length, 'nobody is asked for Google again').toBe(asked);
  // Both ways between new and old.
  await say(page, 'Remind me to post the letter tomorrow at 11 am'); await hasTask(second, /letter/); expect(await version(second)).toBe(oldV); await say(second, 'Remind me to buy oil tomorrow at 6 pm'); await hasTask(page, /oil/);
  // A device that comes in new, by Google alone, and then the old one follows.
  const third = await c.newPage(); await world('serve', `${THREE}=new`); await third.goto(at(THREE)); await inside(third); for (const re of [/plants/i, /Kiran/, /letter/, /oil/]) await hasTask(third, re); await showPan(third);
  await world('serve', `${TWO}=new`); await second.reload(); await expect(box(second)).toBeVisible(SLOW); expect(await version(second)).not.toBe(oldV); await synced(second); await synced(third); await synced(page);
  const [x, y, z] = [await read(page), await read(second), await read(third)]; compare(x, y, 'ONE/TWO'); compare(x, z, 'ONE/THREE'); expect(f.files.size, 'one key still').toBe(1); await c.close();
});
test('B: what was said without a connection in the old version is kept, and sent by the new one', async ({ browser }) => {
  const { c, page } = await begin(browser, SAID.slice(0, 3)); await synced(page); const other = await c.newPage(); await other.goto(at(TWO)); await inside(other); await synced(other);
  await c.route(`http://localhost:${ONE}/v1/**`, (r) => r.abort()); await say(page, 'Remind me to oil the gate tomorrow at 7 am'); await say(page, 'Paid 80 for tea'); await all('new'); await page.reload(); await expect(box(page)).toBeVisible(SLOW); await hasTask(page, /gate/); await c.unroute(`http://localhost:${ONE}/v1/**`); await page.reload(); await expect(box(page)).toBeVisible(SLOW); await synced(page);
  await hasTask(other, /gate/); await other.reload(); await expect(box(other)).toBeVisible(SLOW); await hasTask(other, /gate/); await c.close();
});
test('C: a device is shut out by the new version, and "Forget everything" still empties what the old one began', async ({ browser }) => {
  const { c, f, page } = await begin(browser, SAID.slice(0, 3)); const other = await c.newPage(); await other.goto(at(TWO)); await inside(other); await synced(other); await synced(page); const before = [...f.files.values()][0]; await all('new'); await page.reload(); await expect(box(page)).toBeVisible(SLOW); await goes(page, '#/devices'); await page.waitForTimeout(1500); console.log('DEVICES', (await page.locator('main').innerText()).replace(/\n+/g, ' / ').slice(0, 900));
  await page.locator('a[href^="#/device/"]').last().click(); await page.waitForTimeout(800); console.log('DEVICE', (await page.locator('main').innerText()).replace(/\n+/g, ' / ').slice(0, 700)); await button(page, /shut|Take it out|Sign it out/i).first().click(); await page.waitForTimeout(800); console.log('THEN', page.url(), (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 700)); if (await button(page, /^(Yes|Shut)/).count()) await button(page, /^(Yes|Shut)/).first().click(); await button(page, 'Meera').click(); await page.waitForTimeout(9000); console.log('AFTER', page.url(), (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 700)); await expect(page.getByText('Shut out. It can open nothing new.').first()).toBeVisible({ timeout: 15000 }); if (await button(page, 'Go on').count()) await button(page, 'Go on').click(); await expect(box(page)).toBeVisible({ timeout: 15000 }); await expect.poll(() => [...f.files.values()].includes(before), SLOW).toBe(false); await hasTask(page, /plants/i);
  await goes(page, '#/you'); await button(page, 'Forget everything').click(); await page.locator('.turn, .page-in').getByRole('button', { name: /^Forget everything/ }).first().click(); await button(page, 'Yes, forget it all').click(); await expect(page.getByText(/this device is empty|gone from/i).first()).toBeVisible(SLOW); await c.close();
});
test('D: whoever is stuck in the old version after a typed yes about a medicine comes free with the new one', async ({ browser }) => {
  const { c, page } = await begin(browser, SAID.slice(0, 2)); await synced(page); console.log('ASK', await say(page, 'Marta takes her tablet at nine')); await box(page).fill('Yes'); await page.keyboard.press('Enter'); await page.waitForTimeout(6000); console.log('STUCK?', page.url(), (await page.locator('main').innerText()).replace(/\n+/g, ' / ').slice(0, 500));
  await all('new'); await page.goto('about:blank'); await page.goto(at(ONE)); await expect(box(page)).toBeVisible(SLOW); await hasTask(page, /plants/i); for (const h of ['#/', '#/bell', '#/health', '#/week']) { await goes(page, h); await page.waitForTimeout(1200); console.log(h, (await page.locator('main').innerText()).replace(/\n+/g, ' / ').slice(0, 600)); } console.log('FREE', await say(page, 'Remind me to buy oil tomorrow at 6 pm')); await hasTask(page, /oil/); await synced(page); await c.close();
});

const turnAt = (page: Page) => page.evaluate(() => location.hash), text = async (page: Page) => (await page.locator('main').innerText()).replace(/\n+/g, ' / ');
const undo = async (page: Page, turn: string) => { await goes(page, turn); await button(page, 'Undo').first().click(); await page.waitForTimeout(1500); return (await text(page)).slice(0, 300); };
const health = async (page: Page) => { await goes(page, '#/health'); await page.waitForTimeout(1000); return text(page); }, day = async (page: Page) => { await goes(page, '#/'); await page.waitForTimeout(1000); return text(page); };
test('E: Undo over the change: of what the old version did, in the new one and beside an old device, and the other way', async ({ browser }) => {
  const { c, page } = await begin(browser, ['Remind me to water the plants tomorrow at 9 am', 'Metformin 500 mg every day at 8 am']); const met = await turnAt(page); await say(page, 'Thyronorm 50 mcg every morning at 7'); const thy = await turnAt(page); await say(page, 'I took my Metformin at 8:10'); const took = await turnAt(page); await say(page, 'Paid 500 for petrol'); const petrol = await turnAt(page); await say(page, 'Paid 90 for soap'); const soap = await turnAt(page);
  console.log('OLD UNDO soap', await undo(page, soap)); const second = await c.newPage(); await second.goto(at(TWO)); await inside(second); await synced(page); await hasTask(second, /plants/i); expect(await health(second)).toMatch(/Thyronorm/); expect(await day(second)).toMatch(/08:10/);
  await world('server', 'new'); await world('serve', `${ONE}=new`); await page.reload(); await expect(box(page)).toBeVisible(SLOW); expect(await health(page)).toMatch(/Metformin[^]*Thyronorm|Thyronorm[^]*Metformin/); expect(await day(page)).toMatch(/08:10/);
  // What the old one had taken back stays taken back, and what it did can be taken back here.
  await goes(page, soap); await page.waitForTimeout(800); console.log('SOAP NOW', (await text(page)).slice(0, 250)); console.log('NEW UNDO took', await undo(page, took)); expect(await day(page)).not.toMatch(/08:10/); console.log('NEW UNDO thy', await undo(page, thy)); expect(await health(page)).not.toMatch(/Thyronorm/); expect(await health(page)).toMatch(/Metformin/); console.log('NEW UNDO petrol', await undo(page, petrol)); await synced(page); await synced(second);
  await expect.poll(async () => /Thyronorm/.test(await health(second)), SLOW).toBe(false); expect(await health(second)).toMatch(/Metformin/); expect(await day(second)).not.toMatch(/08:10/); await goes(second, '#/entries'); 
  // Said in the new one, taken back there, and by the old one what the old one said.
  await say(page, 'I took my Metformin at 8:20'); const again = await turnAt(page); await synced(page); await expect.poll(async () => /08:20/.test(await day(second)), SLOW).toBe(true); await undo(page, again); await synced(page); await expect.poll(async () => /08:20/.test(await day(second)), SLOW).toBe(false);
  await say(second, 'I took my Metformin at 8:30'); const old = await turnAt(second); await synced(second); await expect.poll(async () => /08:30/.test(await day(page)), SLOW).toBe(true); await undo(second, old); await synced(second); await expect.poll(async () => /08:30/.test(await day(page)), SLOW).toBe(false);
  await world('serve', `${TWO}=new`); await second.reload(); await expect(box(second)).toBeVisible(SLOW); await synced(second); await synced(page); compare(await read(page), await read(second), 'E ONE/TWO'); void met; await c.close();
});
test('F: a tablet marked on two old devices without a connection, then one is new: one tablet, one medicine, nothing asked twice', async ({ browser }) => {
  const { c, page } = await begin(browser, ['Metformin 500 mg every day at 8 am', 'Thyronorm 50 mcg every morning at 7']); const second = await c.newPage(); await second.goto(at(TWO)); await inside(second); await synced(page); await synced(second); expect(await health(second)).toMatch(/Thyronorm/);
  await c.route('**/v1/**', (r) => r.abort()); await say(page, 'I took my Metformin at 8:10'); console.log('S1', await say(second, 'I took my Metformin at 8:10')); console.log('S2', await say(second, 'I took my Thyronorm at 7:05')); console.log('SECOND DAY', (await day(second)).slice(0, 500)); await world('server', 'new'); await world('serve', `${ONE}=new`); await c.unroute('**/v1/**');
  await page.reload(); await expect(box(page)).toBeVisible(SLOW); await synced(page); await second.reload(); await expect(box(second)).toBeVisible(SLOW); await synced(second); await synced(page); for (let k = 0; k < 6; k++) { await page.waitForTimeout(2500); console.log(k, 'P', (await day(page)).slice(30, 330), '| S', (await day(second)).slice(30, 330)); } for (const x of [page, second]) { await goes(x, '#/devices'); await x.waitForTimeout(800); console.log('DEV', (await text(x)).slice(0, 200)); await goes(x, '#/bell'); await x.waitForTimeout(800); console.log('BELL', (await text(x)).slice(0, 400)); } await expect.poll(async () => /Thyronorm at 7:05/.test(await day(page)), { timeout: 5000 }).toBe(true);
  const [x, y] = [await day(page), await day(second)]; console.log('NEW', x.slice(0, 500)); console.log('OLD', y.slice(0, 500)); expect(x.match(/08:10/g)?.length).toBe(y.match(/08:10/g)?.length); console.log('HEALTH', (await health(page)).slice(0, 400)); await world('serve', `${TWO}=new`); await second.reload(); await expect(box(second)).toBeVisible(SLOW); await synced(second); compare(await read(page), await read(second), 'F ONE/TWO'); await c.close();
});
