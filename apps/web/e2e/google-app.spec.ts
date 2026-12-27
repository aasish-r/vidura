// "Continue with Google" in the phone's own app (#171, decision 208): Google's sheet asks, and the phone does what is to be done in the folder. The phone and Google are invented here.
import { test as base, expect, type Page } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { playShell, wire } from './wire.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look !== 'light', 'behaviour does not change with the look'));
interface Google { says: { is: string; code?: number }; files: Record<string, string>; down?: string; asked: string[] }
/** The app with this way in switched on, on a phone whose Google answers so. What was asked for is kept over a new start of the page. */
async function app(page: Page, google: Partial<Google>) {
  await wire(page); await playShell(page);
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
const go = (page: Page) => page.getByRole('button', { name: 'Continue with Google', exact: true });

for (const [what, google, line, asked] of [
  ['somebody closes the sheet', { says: { is: 'no' } }, 'You said no at Google. Nothing was changed.', ['ask']],
  ['there is no connection', { says: { is: 'offline' } }, 'Google did not answer. Nothing was changed. Please try again.', ['ask']],
  ['Google does not know the app', { says: { is: 'cannot', code: 10 } }, 'This phone could not ask Google, with the number 10. Nothing was changed.', ['ask']],
  ['the folder is empty and there is no invite', {}, 'There are no records for this Google account yet. Was it another account?', ['ask', 'list']],
  ['the folder could not be read, which is not an empty one', { down: 'offline' }, 'Google did not answer. Nothing was changed. Please try again.', ['ask', 'list']],
] as const) test(`in the app: ${what}, and they stand where they stood`, async ({ page }) => {
  const now = await app(page, google as Partial<Google>), at = page.url(); await expect(go(page)).toBeVisible({ timeout: 15_000 }); await go(page).click();
  await expect(page.getByRole('heading', { name: line })).toBeVisible({ timeout: 15_000 }); expect(new URL(page.url()).origin, 'the page never leaves for Google').toBe(new URL(at).origin);
  const g = await now(); expect(g.asked).toEqual(asked); expect(g.files).toEqual({});
  await page.getByRole('button', { name: /^(Go on|Not now)$/ }).click(); await expect(go(page)).toBeVisible();
});

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
test('the wrong one of four accounts: "Use another account" asks the phone again, looks into the folder again, and says what is there now', async ({ page }) => {
  const now = await app(page, {}); await go(page).click(); await expect(button(page, 'Use another account')).toBeVisible({ timeout: 15_000 });
  await button(page, 'Use another account').click(); await expect.poll(async () => (await now()).asked.join()).toBe('ask,list,ask,list'); await expect(button(page, 'Use another account')).toBeVisible();
  // The other account has something in its folder by now. It is read, and the old line is gone.
  await page.evaluate(() => { const g = JSON.parse(localStorage.getItem('invented-google')!) as Google; g.files = { f1: 'no key of ours' }; localStorage.setItem('invented-google', JSON.stringify(g)); });
  await button(page, 'Use another account').click(); await expect.poll(async () => (await now()).asked.slice(4).join()).toBe('ask,list,read');
});
test('an invite is given to the app by hand: its link or its code, and what is none is said so', async ({ page }) => {
  const now = await app(page, { says: { is: 'no' } }); await button(page, 'I have an invite').click(); const field = page.getByRole('textbox', { name: 'The link of your invite, or its code' }); await expect(field).toBeFocused();
  await field.fill('https://vidura.day/privacy'); await button(page, 'Continue with it').click(); await expect(page.getByText('That is no invite.').first()).toBeVisible(); expect((await now()).asked).toEqual([]);
  await field.fill(' https://vidura.day/i#ABCDEFGHJK '); await button(page, 'Continue with it').click(); await expect(page.getByRole('heading', { name: 'You said no at Google.' })).toBeVisible({ timeout: 15_000 }); expect((await now()).asked).toEqual(['ask']);
  // It is kept, and goes along with the next try.
  expect(await page.evaluate(() => new Promise((ok) => { const o = indexedDB.open('vidura-page'); o.onsuccess = () => { const r = o.result.transaction('kept').objectStore('kept').getAllKeys(); r.onsuccess = () => { ok((r.result as string[]).includes('invite')); o.result.close(); }; }; }))).toBe(true);
});
