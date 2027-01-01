// What a source brought is taken out under "What Vidura reads" and on no other page (the owner, 1 January 2027). From an empty app, with a statement that is handed over and a phone that is played. Bank mail: mail-year.spec.ts.
import { Buffer } from 'node:buffer';
import type { Page } from '@playwright/test';
import { accountPdf } from '@vidura/money/fixtures';
import { expect, test as base, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { playShell } from './wire.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] }).extend(usualWindow);
const ago = (n: number) => new Date(Date.now() - n * 86_400_000 + 19_800_000).toISOString().slice(0, 10), OUT = /take .*out/i;
const PAPER = () => Buffer.from(accountPdf({ opening: 10_000_000, ends: '1234', from: ago(20), to: ago(2), txs: [{ day: ago(12), n: -45_000, words: 'POS SAMPLE SHOES' }, { day: ago(6), n: -128_000, words: 'POS SAMPLE BOOKS' }] }));
const to = (page: Page, hash: string) => page.evaluate((h) => { location.hash = h; }, hash), row = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name });
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'nothing runs out of the page').toBeLessThanOrEqual(0);
const noWayOut = async (page: Page) => { for (const [p, name] of [['goals', 'Goals'], ['money', 'Money'], ['body', 'Body'], ['time', 'Time']]) { await to(page, `#/track/${p}`); await expect(page.getByRole('link', { name, exact: true }).and(page.locator('[aria-current]')).first()).toBeVisible(); await expect(page.getByRole('button', { name: OUT })).toHaveCount(0); } };

test('a statement is handed over, Money shows what it brought and offers no way out, and What Vidura reads takes it out, with Undo', async ({ page }, info) => {
  const shot = (name: string) => page.screenshot({ path: `pictures/${info.project.name}/${name}.png`, fullPage: true });
  await page.goto('/#/track/money'); const window = page.waitForEvent('filechooser'); await page.getByRole('button', { name: 'Choose a statement' }).click(); await (await window).setFiles([{ name: 'december.pdf', mimeType: 'application/pdf', buffer: PAPER() }]);
  await expect(page.getByText(/2 entries/).first()).toBeVisible({ timeout: 30_000 }); await to(page, '#/track/money'); const spent = page.locator('.lane').filter({ has: page.getByText('Spending', { exact: true }) }); await expect(spent).toContainText('₹'); await shot('OutMoney'); await noWayOut(page);
  await to(page, '#/reads'); const files = row(page, 'Statements'), out = files.getByRole('button', { name: 'Take out what my statements brought' }); await expect(files).toContainText('From a statement,'); await expect(page.getByRole('button', { name: OUT })).toHaveCount(1); await fits(page); await shot('OutReads');
  await out.click(); await expect(files).toContainText('You can hand a statement over again.'); await expect(out).toHaveCount(0); await fits(page); await shot('OutDone'); await to(page, '#/track/money'); await expect(page.getByRole('button', { name: 'Choose a statement' })).toBeVisible();
  // Whoever left the page finds the way back on it no more, as with every Undo that sits where the change was made. So once more, and back at once.
  await to(page, '#/reads'); await expect(out).toHaveCount(0); await expect(files.getByRole('button', { name: 'Undo' })).toHaveCount(0);
});
test('Undo beside it brings all of it back', async ({ page, look }) => {
  test.skip(look === 'dark'); await page.goto('/#/track/money'); const window = page.waitForEvent('filechooser'); await page.getByRole('button', { name: 'Choose a statement' }).click(); await (await window).setFiles([{ name: 'december.pdf', mimeType: 'application/pdf', buffer: PAPER() }]); await expect(page.getByText(/2 entries/).first()).toBeVisible({ timeout: 30_000 });
  await to(page, '#/reads'); const files = row(page, 'Statements'), out = files.getByRole('button', { name: 'Take out what my statements brought' }); await out.click(); const undo = files.getByRole('button', { name: 'Undo' }); await undo.click(); await expect(out).toBeVisible(); await expect(undo).toHaveCount(0); await to(page, '#/track/money'); await expect(page.locator('.lane').filter({ has: page.getByText('Spending', { exact: true }) })).toContainText('₹'); await expect(page.getByRole('button', { name: 'Choose a statement' })).toHaveCount(0);
});
test('on a phone: what Health Connect brought stands on Body without a button, goes from the settings with the source, and comes back with both', async ({ page, look }, info) => {
  test.skip(look === 'laptop', 'a laptop is no phone'); await playShell(page);
  await page.addInitScript(() => {
    const c = (globalThis as unknown as { Capacitor: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }).Capacitor, before = c.nativePromise, yes = { calendar: 'ask', sleep: 'yes', steps: 'yes', weight: 'yes', cycle: 'yes', exercise: 'yes', screen: 'ask' };
    c.nativePromise = async (p, m, o) => { if (p !== 'Sources') return before(p, m, o); if (m === 'leave' || m === 'ask') return { ...yes }; if (m !== 'read') return {}; const now = Date.now(), day = 86_400_000, raw: Record<string, unknown> = { now, days: [{ day: new Date(now - day).toISOString().slice(0, 10), from: now - 2 * day, to: now - day }], refused: [] }; for (const n of (o as { names?: string[] }).names ?? []) raw[n] = n === 'weight' ? [1, 5, 9].map((d) => ({ at: now - d * day, grams: 61_500 + d * 100 })) : []; return { raw: JSON.stringify(raw) }; };
  });
  await page.goto('/'); await expect(page.getByRole('button', { name: 'By my name' })).toBeVisible({ timeout: 15_000 }); await to(page, '#/track/body'); await page.getByRole('button', { name: 'Bring them in' }).click();
  await expect(page.locator('.lane .lived').first()).toBeVisible(); await expect(page.getByText('From Health Connect')).toHaveCount(0); await page.screenshot({ path: `pictures/${info.project.name}/OutBody.png`, fullPage: true }); await noWayOut(page);
  await to(page, '#/reads'); const hub = row(page, 'Health Connect'), out = hub.getByRole('button', { name: 'Take out what Health Connect brought' }); await expect(hub).toContainText('From Health Connect,'); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}/OutReadsPhone.png`, fullPage: true });
  await out.click(); await expect(hub).toContainText('Taken out, and not read any more.'); await expect(hub.getByRole('button', { name: 'Connect', exact: true })).toBeVisible(); await expect(out).toHaveCount(0); await hub.getByRole('button', { name: 'Undo' }).click(); await expect(out).toBeVisible(); await expect(hub.getByRole('button', { name: 'Connect', exact: true })).toHaveCount(0);
});
