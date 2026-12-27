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
  await page.goto('/'); return async () => (JSON.parse(await page.evaluate(() => localStorage.getItem('invented-google') ?? '{"asked":[],"files":{}}')) as Google);
}
const go = (page: Page) => page.getByRole('button', { name: 'Continue with Google', exact: true });

for (const [what, google, line, asked] of [
  ['somebody closes the sheet', { says: { is: 'no' } }, 'You said no at Google. Nothing was changed.', ['ask']],
  ['there is no connection', { says: { is: 'offline' } }, 'Google did not answer. Nothing was changed. Please try again.', ['ask']],
  ['Google does not know the app', { says: { is: 'cannot', code: 10 } }, 'This phone could not ask Google, with the number 10. Nothing was changed.', ['ask']],
  ['the folder is empty and there is no invite', {}, 'There are no records for this Google account yet. An invite begins them.', ['ask', 'list']],
  ['the folder could not be read, which is not an empty one', { down: 'offline' }, 'Google did not answer. Nothing was changed. Please try again.', ['ask', 'list']],
] as const) test(`in the app: ${what}, and they stand where they stood`, async ({ page }) => {
  const now = await app(page, google as Partial<Google>), at = page.url(); await expect(go(page)).toBeVisible({ timeout: 15_000 }); await go(page).click();
  await expect(page.getByRole('heading', { name: line })).toBeVisible({ timeout: 15_000 }); expect(new URL(page.url()).origin, 'the page never leaves for Google').toBe(new URL(at).origin);
  const g = await now(); expect(g.asked).toEqual(asked); expect(g.files).toEqual({});
  await page.getByRole('button', { name: 'Go on', exact: true }).click(); await expect(go(page)).toBeVisible();
});
