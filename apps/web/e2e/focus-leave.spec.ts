// What a focus asks of the phone (#191, decision 223): two leaves, one after the other, with a reason each. The phone is invented.
import type { Page } from '@playwright/test';
import { playedClock } from './clock.ts';
import { expect, test } from './errors.ts';
import { say } from './screens.ts';
import { playShell } from './wire.ts';

test.use({ timezoneId: 'Asia/Kolkata', serviceWorkers: 'block' });
test.afterEach(({ page }) => page.unrouteAll({ behavior: 'wait' }));
interface Phone { see: 'yes' | 'ask'; over: 'yes' | 'ask'; opened: string[]; given: { id: string; apps: unknown[] } | null | undefined }
/** `gives`: Android says yes on the page of its settings. */
async function app(page: Page, gives = true) {
  await playShell(page);
  await page.addInitScript((gives) => {
    const read = (): Phone => JSON.parse(localStorage.getItem('invented-focus') ?? '{"see":"ask","over":"ask","opened":[]}') as Phone, put = (o: Partial<Phone>) => { localStorage.setItem('invented-focus', JSON.stringify({ ...read(), ...o })); };
    const c = (globalThis as unknown as { Capacitor: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }).Capacitor, was = c.nativePromise, names = ['calendar', 'sleep', 'steps', 'weight', 'cycle', 'exercise', 'screen'];
    const leave = () => Object.fromEntries(names.map((n) => [n, n === 'screen' ? read().see : 'ask'])), open = (what: 'see' | 'over') => { put({ opened: [...read().opened, what], ...(gives ? { [what]: 'yes' } : {}) }); };
    c.nativePromise = async (p, m, o = {}) => {
      const x = o as { of?: string; names?: string[]; focus?: string };
      if (p === 'Focus') { if (m === 'leave') return { see: read().see, over: read().over }; put({ given: x.focus ? JSON.parse(x.focus) as Phone['given'] : null }); return {}; }
      if (p === 'Sources' && m === 'leave') return leave(); if (p === 'Sources' && m === 'ask') { if (x.names?.includes('screen')) open('see'); return leave(); }
      if (p === 'Shell' && m === 'settings') { if (x.of === 'over') open('over'); else put({ opened: [...read().opened, x.of!] }); return {}; }
      return was(p, m, o);
    };
  }, gives);
  await playedClock(page, '2026-12-22T10:00'); await page.goto('/'); await say(page, 'Finish the Meridian deck by Friday'); await page.goto('/#/tasks/personal');
  await page.getByRole('main').getByRole('link', { name: /Meridian deck/ }).or(page.getByRole('main').getByRole('button', { name: /^Finish the Meridian deck/ })).first().click(); await page.getByRole('button', { name: 'Start focus' }).click(); await page.goto('/#/');
  return () => page.evaluate(() => JSON.parse(localStorage.getItem('invented-focus') ?? '{"opened":[]}') as Phone);
}
const button = (page: Page, name: string) => page.locator('.focus-leave').getByRole('button', { name, exact: true });

test('in the app the first focus asks for the two leaves, one after the other, and the phone is given the focus', async ({ page }, info) => {
  const now = await app(page), card = page.locator('.focus-leave'); await expect(card).toContainText('which app is in front'); expect((await now()).opened, 'nothing is opened without a tap').toEqual([]); await page.screenshot({ path: `pictures/${info.project.name}/FocusLeave.png` });
  for (const b of await card.getByRole('button').all()) expect((await b.boundingBox())!.height, 'a finger finds it').toBeGreaterThanOrEqual(44); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await button(page, 'Allow it').click(); await expect(card).toContainText('right over that app'); await button(page, 'Allow it').click(); await expect(card).toHaveCount(0); expect((await now()).opened).toEqual(['see', 'over']);
  await expect.poll(async () => (await now()).given?.id ?? '').toMatch(/./); await page.getByRole('button', { name: 'I am done' }).click(); await expect.poll(async () => (await now()).given).toBeNull();
});
test('"Not now" is not asked about again, and the focus runs all the same', async ({ page }) => {
  const now = await app(page), card = page.locator('.focus-leave'); await button(page, 'Not now').click(); await expect(card).toHaveCount(0); await page.reload(); await expect(page.locator('.focus-card')).toContainText('Meridian deck'); await page.waitForTimeout(500); await expect(card).toHaveCount(0); expect((await now()).opened).toEqual([]);
});
test('where Android holds the setting back, the steps are said, with the way there', async ({ page }) => {
  const now = await app(page, false), card = page.locator('.focus-leave'); await expect(card).not.toContainText('restricted'); await button(page, 'Allow it').click(); await expect(card).toContainText('Allow restricted settings'); await button(page, 'Open Vidura’s settings').click(); await expect.poll(async () => (await now()).opened).toEqual(['see', 'app']);
});
test('words that nobody should be left alone with, written over another app, are answered with the page of numbers', async ({ page }) => {
  await playShell(page); await playedClock(page, '2026-12-22T10:00'); await page.goto('/'); await say(page, 'Finish the Meridian deck by Friday'); await page.goto('/#/tasks'); await expect(page.getByRole('main')).toBeVisible();
  await page.evaluate(() => { (globalThis as unknown as { shell: { opened(how: object): void } }).shell.opened({ by: 'care', words: 'I want to die' }); }); await expect(page.locator('.care a[href^="tel:"]').first()).toBeVisible({ timeout: 10_000 });
});
