// What a source gives is said, and not what somebody switched on. The phone is played: what it allows, what it refuses all the same, and what lies there.
import { expect, type Page, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { playShell } from './wire.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look !== 'light' && look !== 'dark' && look !== 'large', 'behaviour does not change with the rest'));
type Played = { leave: Record<string, string>; refused: string[]; there: string[]; answers: string; asked: string[]; opened: string[] };
const HEALTH = ['sleep', 'steps', 'weight', 'cycle', 'exercise'];
async function phone(page: Page, more: Partial<Played> = {}) {
  await playShell(page);
  await page.addInitScript((more) => {
    const c = (globalThis as unknown as { Capacitor: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }).Capacitor, before = c.nativePromise, HEALTH = ['sleep', 'steps', 'weight', 'cycle', 'exercise'];
    const played: Played = { leave: Object.fromEntries(['calendar', ...HEALTH, 'screen'].map((n) => [n, 'ask'])), refused: [], there: [], answers: 'yes', asked: [], opened: [], ...more }; Object.assign(globalThis, { played });
    c.nativePromise = async (p, m, o) => {
      const names = (o as { names?: string[] } | undefined)?.names ?? [];
      if (p === 'Shell' && m === 'settings') { played.opened.push((o as { of: string }).of); return {}; }
      if (p !== 'Sources') return before(p, m, o);
      if (m === 'ask') { played.asked.push(...names); for (const n of names) played.leave[n] = played.answers; }
      if (m === 'leave' || m === 'ask') return { ...played.leave };
      if (m !== 'read') return {};
      const now = Date.now(), day = 86_400_000, raw: Record<string, unknown> = { now, days: [{ day: new Date(now - day).toISOString().slice(0, 10), from: now - 2 * day, to: now - day }], refused: names.filter((n) => played.leave[n] !== 'yes' || played.refused.includes(n)) };
      for (const n of names) if (played.leave[n] === 'yes' && !played.refused.includes(n)) raw[n] = n === 'weight' ? played.there.includes(n) ? [{ at: now - day, grams: 61_500 }] : [] : n === 'calendar' ? { from: 0, to: now, rows: [] } : [];
      return { raw: JSON.stringify(raw) };
    };
  }, more);
  await page.goto('/'); await expect(page.getByRole('button', { name: 'By my name' })).toBeVisible({ timeout: 15_000 });
  await page.evaluate(() => { location.hash = '#/reads'; }); await expect(row(page, 'Health Connect')).toBeVisible();
}
const row = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name }), connect = (page: Page) => row(page, 'Health Connect').getByRole('button', { name: 'Connect', exact: true }), health = (page: Page) => row(page, 'Health Connect');
const now = (page: Page, more: Partial<Played>) => page.evaluate((more) => { Object.assign((globalThis as unknown as { played: Played }).played, more); }, more), played = (page: Page) => page.evaluate(() => (globalThis as unknown as { played: Played }).played);
const come = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

test('the phone allows it and hands nothing over: the row says so, never "On", and a look later finds what came', async ({ page }, info) => {
  await phone(page, { refused: HEALTH, there: ['weight'] }); await connect(page).click();
  await expect(health(page)).toContainText('Your phone allows it, and does not hand it over yet.'); await expect(health(page)).toContainText('Not yet'); await expect(health(page).getByText('On', { exact: true })).toHaveCount(0);
  await expect(health(page).getByRole('button', { name: 'Look again' }), 'and not cut off').toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: `pictures/${info.project.name}/SourceRefused.png` });
  await now(page, { refused: [] }); await health(page).getByRole('button', { name: 'Look again' }).click();
  await expect(health(page).getByText('On', { exact: true })).toBeVisible(); await expect(health(page)).not.toContainText('does not hand it over'); expect((await played(page)).asked, 'it was asked once').toEqual(HEALTH);
});

test('allowed, and nothing lies there: it says that nothing has come', async ({ page }) => {
  await phone(page); await connect(page).click(); await expect(health(page)).toContainText('Allowed. Nothing has come from it yet.'); await expect(health(page)).toContainText('Not yet');
  await page.evaluate(() => { location.hash = '#/you'; }); await expect(page.getByText('None on')).toBeVisible();
  await page.evaluate(() => { location.hash = '#/reads'; }); await health(page).getByRole('button', { name: 'Nothing has come from Health Connect yet. Turn it off' }).click(); await expect(connect(page)).toBeVisible();
});

test('after a no on the phone the row offers Connect again, which leads to the phone’s own page, and who comes back from the settings sees what is true', async ({ page }) => {
  await phone(page, { answers: 'no', there: ['weight'] }); await connect(page).click(); await expect.poll(async () => (await played(page)).asked.length).toBe(5); await expect(connect(page)).toBeVisible(); await expect(health(page).getByText('On', { exact: true })).toHaveCount(0);
  await connect(page).click(); await expect.poll(async () => (await played(page)).opened).toEqual(['health']); expect((await played(page)).asked, 'and it does not ask into the void').toHaveLength(5);
  await now(page, { leave: { calendar: 'ask', screen: 'ask', ...Object.fromEntries(HEALTH.map((n) => [n, n === 'weight' ? 'yes' : 'no'])) } }); await come(page);
  await expect(health(page).getByText('On', { exact: true })).toBeVisible(); await expect(health(page)).toContainText('Weight so far');
  await now(page, { leave: Object.fromEntries(['calendar', ...HEALTH, 'screen'].map((n) => [n, 'no'])) }); await come(page); await expect(health(page)).toContainText('Your phone stopped this.'); await expect(connect(page)).toBeVisible();
});

test('a phone without a health hub says that it has none', async ({ page }) => {
  await phone(page, { answers: 'cannot' }); await connect(page).click(); await expect(health(page)).toContainText('This phone has none.'); await expect(health(page).getByText('On', { exact: true })).toHaveCount(0);
});

test('in the app the line on the week asks for the phone’s own calendar, and goes once it was asked', async ({ page }) => {
  await phone(page, { there: ['calendar'] }); await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill('Dinner tomorrow at 8 pm'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice, .gutter-card .voice').first()).toBeVisible(); await page.evaluate(() => { location.hash = '#/'; }); const line = page.getByRole('region', { name: /See the meetings/ }); await expect(line).toContainText('See the meetings from your phone’s calendar here too.'); await expect(line).not.toContainText('Google');
  await line.getByRole('button', { name: 'Connect' }).click(); await expect.poll(async () => (await played(page)).asked).toEqual(['calendar']); await expect(line).toHaveCount(0); await expect(page.locator('.calendar-read')).toHaveCount(0);
});
