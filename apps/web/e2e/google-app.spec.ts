// "Continue with Google" in the phone's own app (#171, decision 247): Google's page asks in the phone's browser, and the phone does what is to be done in the folder. The phone and Google are invented here.
import { test as base, expect, type Page } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { playShell, wire } from './wire.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look !== 'light', 'behaviour does not change with the look'));
interface Google { says: { is: string }; files: Record<string, string>; down?: string; asked: string[] }
/** The app with this way in switched on, on a phone whose Google answers so. What was asked for is kept over a new start of the page. */
async function app(page: Page, google: Partial<Google>) {
  // Our server's word that the door is closed (decision 244) is played too: no server is here. The open door is walked in world/open-door.spec.ts.
  await wire(page, { keys: { invite: { ok: false, shut: true } } }); await playShell(page);
  await page.addInitScript((given) => {
    const read = () => JSON.parse(localStorage.getItem('invented-google') ?? JSON.stringify({ says: { is: 'yes' }, files: {}, asked: [], ...given })) as Google, c = (globalThis as unknown as { Capacitor: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }).Capacitor, was = c.nativePromise;
    c.nativePromise = async (p, m, o = {}) => {
      if (p !== 'Google') return was(p, m, o); const g = read(), { id = '', text = '' } = o as { id?: string; text?: string }; g.asked.push(m); if (m === 'write') g.files[`f${g.asked.length}`] = text; if (m === 'remove') delete g.files[id]; localStorage.setItem('invented-google', JSON.stringify(g));
      if (m === 'ask') return g.says; if (g.down) throw Object.assign(new Error(g.down), { code: g.down });
      return m === 'list' ? { ids: Object.keys(g.files) } : m === 'read' ? { text: g.files[id] } : m === 'write' ? { id: `f${g.asked.length}` } : {};
    };
  }, google);
  await page.route((u) => u.pathname === '/', async (r) => { const a = await r.fetch(), html = await a.text(); await r.fulfill({ response: a, body: html.replace('<meta name="google-way" content="" />', '<meta name="google-way" content="1-a.apps.googleusercontent.com" data-at="https://vidura.example" />') }); });
  await page.goto('/'); const read = () => page.evaluate(() => localStorage.getItem('invented-google') ?? '{"asked":[],"files":{}}');
  // The way through Google changes the page. Asked in that very moment, the old page is gone and the new one not there yet: once more, then.
  return async () => (JSON.parse(await read().catch(async (e: Error) => { if (!/navigation/.test(e.message)) throw e; await page.waitForLoadState(); return read(); })) as Google);
}
const TRY = ['ask', 'list', 'write', 'list', 'read', 'remove'];
const go = (page: Page) => page.getByRole('button', { name: 'Continue with Google', exact: true });

for (const [what, google, line, asked] of [
  ['somebody closes the browser', { says: { is: 'no' } }, 'You said no at Google. Nothing was changed.', ['ask']],
  ['Google says neither yes nor no', { says: { is: 'failed' } }, 'Google did not answer. Nothing was changed. Please try again.', ['ask']],
  ['the phone has no browser', { says: { is: 'cannot' } }, 'This phone has no browser that could ask Google. Nothing was changed.', ['ask']],
  // It says in the folder that it begins, looks whether another device was quicker, asks our server, and takes its word away again.
  ['the folder is empty, there is no invite and the door is closed', {}, 'There are no records for this Google account yet, and nobody new can come in without an invite just now. Was it another account?', TRY],
  ['the folder could not be read, which is not an empty one', { down: 'offline' }, 'Google did not answer. Nothing was changed. Please try again.', ['ask', 'list']],
] as const) test(`in the app: ${what}, and they stand where they stood`, async ({ page }) => {
  const now = await app(page, google as Partial<Google>), at = page.url(); await expect(go(page)).toBeVisible({ timeout: 15_000 }); await go(page).click();
  await expect(page.getByRole('heading', { name: line })).toBeVisible({ timeout: 15_000 }); expect(new URL(page.url()).origin, 'the page never leaves for Google').toBe(new URL(at).origin);
  const g = await now(); expect(g.asked).toEqual(asked); expect(g.files).toEqual({});
  await page.getByRole('button', { name: /^(Go on|Not now)$/ }).click(); await expect(go(page)).toBeVisible();
});

test('in the app: the phone would give the answer to a browser. The page says which setting, opens it, and the way goes on from there', async ({ page }) => {
  const now = await app(page, { says: { is: 'link' } }); await page.evaluate(() => { const c = (globalThis as unknown as { Capacitor: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }).Capacitor, was = c.nativePromise; c.nativePromise = async (p, m, o) => { if (m !== 'settings') return was(p, m, o); (globalThis as unknown as { opened: unknown }).opened = o; return {}; }; });
  await go(page).click(); await expect(page.getByRole('heading', { name: /tick vidura\.example\. Come back after that\.$/ })).toBeFocused({ timeout: 15_000 });
  await button(page, 'Open the settings').click(); await expect.poll(() => page.evaluate(() => (globalThis as unknown as { opened: unknown }).opened)).toEqual({ of: 'links' }); await expect(button(page, 'Use another account')).toHaveCount(0);
  await page.evaluate(() => { const g = JSON.parse(localStorage.getItem('invented-google')!) as Google; g.says = { is: 'yes' }; localStorage.setItem('invented-google', JSON.stringify(g)); }); await button(page, 'It is switched on').click();
  await expect(page.getByRole('heading', { name: 'There are no records for this Google account yet.' })).toBeVisible({ timeout: 15_000 }); expect((await now()).asked).toEqual(['ask', 'ask', 'list']);
});
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
test('the wrong one of four accounts: "Use another account" asks the phone again, looks into the folder again, and says what is there now', async ({ page }) => {
  const now = await app(page, {}); await go(page).click(); await expect(button(page, 'Use another account')).toBeVisible({ timeout: 15_000 });
  await button(page, 'Use another account').click(); await expect.poll(async () => (await now()).asked.join()).toBe([...TRY, ...TRY].join()); await expect(button(page, 'Use another account')).toBeVisible();
  // The other account has something in its folder by now. It is read, and the old line is gone.
  await page.evaluate(() => { const g = JSON.parse(localStorage.getItem('invented-google')!) as Google; g.files = { f1: 'no key of ours' }; localStorage.setItem('invented-google', JSON.stringify(g)); });
  await button(page, 'Use another account').click(); await expect.poll(async () => (await now()).asked.slice(12).join()).toBe('ask,list,read,write,list,read,read,remove');
});
test('an invite is given to the app by hand: its link or its code, and what is none is said so', async ({ page }) => {
  // Nobody needs one on the first page. It is offered where the way without one did not work.
  const now = await app(page, { says: { is: 'no' } }); await expect(button(page, 'I have an invite')).toHaveCount(0); await go(page).click(); await button(page, 'I have an invite').click({ timeout: 15_000 }); const field = page.getByRole('textbox', { name: 'The link of your invite, or its code' }); await expect(field).toBeFocused();
  await field.fill('https://vidura.day/privacy'); await button(page, 'Continue with it').click(); await expect(page.getByText('That is no invite.').first()).toBeVisible(); expect((await now()).asked).toEqual(['ask']);
  await field.fill(' https://vidura.day/i#ABCDEFGHJK '); await button(page, 'Continue with it').click(); await expect(page.getByRole('heading', { name: 'You said no at Google.' })).toBeVisible({ timeout: 15_000 }); await expect.poll(async () => (await now()).asked).toEqual(['ask', 'ask']);
  // It is kept, and goes along with the next try.
  // The page is loaded anew on the way back, and may be just then.
  await expect.poll(() => page.evaluate(() => new Promise((ok) => { const o = indexedDB.open('vidura-page'); o.onsuccess = () => { const r = o.result.transaction('kept').objectStore('kept').getAllKeys(); r.onsuccess = () => { ok((r.result as string[]).includes('invite')); o.result.close(); }; }; })).catch(() => false)).toBe(true);
});
test('Google’s answer for the app comes to a browser: it is kept nowhere, asks nobody for anything, and the page says what to do', async ({ page }) => {
  const LEAVE = 'a-leave-for-the-app', out: string[] = []; await wire(page); page.on('request', (r) => { out.push(`${r.url()} ${r.postData() ?? ''} ${JSON.stringify(r.headers())}`); });
  await page.route((u) => ['/', '/ga'].includes(u.pathname), async (r) => { const at = new URL(r.request().url()), a = await r.fetch({ url: `${at.origin}/` }); await r.fulfill({ response: a, body: (await a.text()).replace('<meta name="google-way" content="" />', `<meta name="google-way" content="1-a.apps.googleusercontent.com" data-at="${at.origin}" />`) }); });
  await page.goto(`/ga#state=app-x&access_token=${LEAVE}&token_type=Bearer&scope=https://www.googleapis.com/auth/drive.appdata`);
  await expect(page.getByRole('heading', { name: /^Google’s answer was for the Vidura app on this phone/ })).toBeVisible({ timeout: 15_000 }); expect(new URL(page.url()).pathname + new URL(page.url()).hash).not.toContain('ga');
  expect(await page.evaluate(() => JSON.stringify([location.href, history.state, document.body.innerText, { ...localStorage }, { ...sessionStorage }]))).not.toContain(LEAVE); expect(out.filter((x) => /googleapis|accounts\.google/.test(x) || x.slice(x.indexOf(' ')).includes(LEAVE))).toEqual([]);
  await button(page, 'Go on').click(); await expect(go(page)).toBeVisible();
});

interface Phone { opened(how: object): void; share(id: string, text: string): void; waiting(): number; tile(): void }
/** What the phone does to the page, by name. */
const phone = (page: Page, what: 'opened' | 'share' | 'tile', ...a: unknown[]) => page.evaluate(([w, args]) => { ((globalThis as unknown as { shell: Record<string, (...x: unknown[]) => void> }).shell[w])(...args); }, [what, a] as const);
test('somebody with records who is not signed in: a reminder, a link, the tile and shared words open the one button and nothing else, the words are kept, and what is to ring still goes to the phone (decision 240)', async ({ page }) => {
  // What the page hands the phone to ring, over every start of the page.
  await page.addInitScript(() => {
    const at = globalThis as unknown as { rang: number; Capacitor?: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }; at.rang = 0;
    const wait = setInterval(() => { const c = at.Capacitor; if (!c) return; clearInterval(wait); const was = c.nativePromise; c.nativePromise = (p, m, o) => { if (p === 'Reminders' && m === 'set') at.rang++; return was(p, m, o); }; });
  });
  await page.addInitScript(() => { if (!localStorage.getItem('begun')) { localStorage.setItem('begun', 'yes'); localStorage.setItem('ways-before', 'yes'); } });
  await app(page, {}); const bar = page.getByRole('textbox', { name: 'Tell Vidura, or ask' }); await bar.fill('Paint the fence'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice, .gutter-card .voice').first()).toBeVisible(); const make = button(page, 'Make it a task').first(); if (await make.isVisible()) await make.click(); await page.evaluate(() => { location.hash = '#/tasks'; }); await expect(page.getByRole('checkbox', { name: 'Done: Paint the fence' })).toBeVisible();
  await page.evaluate(() => { localStorage.removeItem('ways-before'); }); await page.reload();
  const shut = async (what: string) => { await expect(go(page), what).toBeVisible({ timeout: 15_000 }); await page.waitForTimeout(300); await expect(bar, what).toHaveCount(0); await expect(page.locator('body'), what).not.toContainText(/paint the fence/i); await expect(page.getByText('There are records on this device that are not in your account yet.'), what).toBeVisible(); };
  await shut('at the start'); await phone(page, 'opened', { by: 'reminder', entry: 'x', go: '{"to":"tasks"}' }); await shut('a reminder'); await phone(page, 'tile'); await shut('the tile'); await phone(page, 'share', 's1', 'Book the train for Friday'); await expect.poll(() => page.evaluate(() => (globalThis as unknown as { shell: Phone }).shell.waiting())).toBe(0); await shut('shared words'); await expect(page.locator('body')).not.toContainText('Book the train');
  await expect.poll(() => page.evaluate(() => (globalThis as unknown as { rang: number }).rang)).toBeGreaterThan(0);
  // Words that nobody should be left alone with have their numbers, whoever is signed in. Nothing else comes with them.
  await phone(page, 'opened', { by: 'care', words: 'I want to die' }); await expect(page.locator('.care a[href^="tel:"]').first()).toBeVisible({ timeout: 10_000 }); await expect(bar).toHaveCount(0); await expect(page.getByRole('navigation', { name: 'Places' })).toHaveCount(0); await expect(button(page, 'Stay here a while'), 'it leads to the bar, which is not there').toHaveCount(0); await page.evaluate(() => { location.hash = '#/tasks'; }); await shut('after the numbers');
  // And all of it is there once somebody is in.
  await page.evaluate(() => { localStorage.setItem('ways-before', 'yes'); }); await page.reload(); await expect(bar).toHaveValue(/Book the train for Friday/); await page.evaluate(() => { location.hash = '#/tasks'; }); await expect(page.getByRole('checkbox', { name: 'Done: Paint the fence' })).toBeVisible();
});
test('whoever only looks at the page with the button gets no key on the phone (decision 240)', async ({ page }) => {
  await page.addInitScript(() => { const at = globalThis as unknown as { seeds: number; Capacitor?: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }; at.seeds = 0; const wait = setInterval(() => { const c = at.Capacitor; if (!c) return; clearInterval(wait); const was = c.nativePromise; c.nativePromise = (p, m, o) => { if (p === 'Keys' && m === 'save') at.seeds++; return was(p, m, o); }; }); });
  await app(page, {}); await expect(go(page)).toBeVisible(); await page.waitForTimeout(1500); expect(await page.evaluate(() => (globalThis as unknown as { seeds: number }).seeds)).toBe(0);
});
