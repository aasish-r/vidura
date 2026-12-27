// The card of a medicine (#192): what was understood is seen, put right and confirmed before anything rings. Invented people.
import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import type { CardRow } from '@vidura/assistant';
import { expect, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { grow, isBig } from './screens.ts';
import { stands } from './track.ts';

const test = base.extend<{ wide: undefined }, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }], wide: [async ({ page, look }, use) => { if (look === 'narrow') await page.setViewportSize({ width: 320, height: 740 }); if (isBig(look)) await grow(page, look); await use(undefined); }, { auto: true }] });
const now = (more: Partial<CardRow['now']>): CardRow['now'] => ({ name: '', dose: '', who: '', whoName: '', times: [], on: [], from: '2026-12-28', ...more });
const row = (key: string, how: CardRow['how'], more: Partial<CardRow>): CardRow => ({ key, how, now: now({}), unsure: [], lacks: [], ...more });
const ROWS: CardRow[] = [
  row('m1', 'set', { now: now({ name: 'Telma 40 mg', times: ['09:00'] }) }),
  row('m2', 'set', { now: now({ name: 'Ecosprin', who: 'amma', whoName: 'Amma', times: ['21:00'], until: '2027-01-02' }), unsure: ['until'] }),
  row('m3', 'set', { now: now({ name: 'Xyzol' }), lacks: ['times'], unplaced: 'after the walk' }),
  row('m4', 'change', { of: 'metformin', now: now({ name: 'Metformin 500 mg', times: ['08:00', '21:00'] }), before: now({ name: 'Metformin 500 mg', times: ['14:00', '20:00'] }) }),
  row('m5', 'end', { of: 'pan', now: now({ name: 'Pan 40', times: ['07:00'] }), before: now({ name: 'Pan 40', times: ['07:00'] }) }),
];
const open = async (page: Page, rows: CardRow[]) => { await stands(page, 'turn', { id: 'one', said: 'Doctor changed everything today', at: 'Monday, 18:00', state: 'asking', became: [], question: { text: 'Is this right? Nothing changes before you say so.', options: [{ key: 'look', label: 'Look at it' }, { key: 'leave', label: 'Not now' }] }, medicines: { rows, today: '2026-12-28', people: [{ id: 'amma', name: 'Amma' }, { id: 'kiran', name: 'Kiran' }] } }); await page.goto('/?demo#/turn/one'); await expect(page.locator('.medicine-card')).toHaveCount(1); await expect(page.locator('.medicine-one')).toHaveCount(rows.length); };
const wide = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

const line = (page: Page, n: number) => page.locator('.medicine-one').nth(n), shoot = async (page: Page, project: string, name: string, whole = true) => { await page.screenshot({ path: `pictures/${project}/${name}.png`, fullPage: whole }); expect(await wide(page), name).toBeLessThanOrEqual(0); };
test('a whole prescription in lines: only what is missing or not sure is open, and with it "Right" waits', async ({ page, look }, info) => {
  await open(page, ROWS); const right = page.getByRole('button', { name: 'Right', exact: true }), at = (n: number) => line(page, n);
  await expect(at(0)).toHaveText('Telma 40 mg · 09:00, every day'); await expect(at(1)).toContainText('Amma: Ecosprin · 21:00, every day, until'); await expect(at(1)).toContainText('Please look: I am not sure'); await expect(at(2)).toContainText('I could not place “after the walk”.'); await expect(at(3)).toHaveText('Metformin 500 mg · 08:00, 21:00, every dayUntil now 14:00, 20:00.'); await expect(at(4)).toContainText('Pan 40 stops'); await expect(at(4)).toContainText('Until now 07:00, every day.');
  // All of it on one screen of an ordinary phone, "Right" with it.
  await expect(right).toBeDisabled(); if (look === 'light' || look === 'dark') { const [b, bar] = [await right.boundingBox(), await page.locator('.say').boundingBox()]; expect(b!.y + b!.height, '"Right" stands above the bar').toBeLessThanOrEqual(bar!.y); } await expect(at(0).getByRole('button')).toHaveCount(1); await shoot(page, info.project.name, 'MedicineCard');
  await at(2).getByLabel('Rings at').fill('18:30'); await at(2).getByLabel('Rings at').blur(); await expect(at(2)).toContainText('Xyzol · 18:30'); await expect(right).toBeEnabled();
  await at(1).getByRole('button', { name: /How long/ }).click(); await expect(at(1)).not.toContainText('Please look'); await at(1).getByRole('button', { name: /How long/ }).click(); await shoot(page, info.project.name, 'MedicineCardReady', false);
  await at(0).getByRole('button').first().click(); for (const f of [/Medicine/, /Whose/, /Rings at/, /Days/, /How long/]) await expect(at(0).getByRole('button', { name: f })).toBeVisible(); await at(0).getByRole('button', { name: /Days/ }).click(); await at(0).getByRole('button', { name: 'Sun', exact: true }).click(); await expect(at(0).locator('.medicine-line')).not.toContainText('every day'); await shoot(page, info.project.name, 'MedicineCardOpen');
  await at(0).getByRole('button', { name: /Whose/ }).click(); await at(0).getByLabel('Kiran').check(); await expect(at(0).locator('.medicine-line')).toContainText('Kiran: Telma 40 mg'); await at(4).getByRole('button').first().click(); await at(4).getByRole('button', { name: 'Leave it as it is' }).click(); await expect(at(4)).toContainText('Pan 40 stays as it is.');
});
test('a single medicine is one line and two buttons', async ({ page }, info) => {
  await open(page, [ROWS[0]]); await expect(line(page, 0)).toHaveText('Telma 40 mg · 09:00, every day'); await expect(page.getByRole('button', { name: 'Right', exact: true })).toBeEnabled(); await shoot(page, info.project.name, 'MedicineCardOne', false);
});
test('one for when it is needed asks for no hour, and says that it never rings; two amounts of one medicine are two lines', async ({ page }) => {
  await open(page, [row('m1', 'set', { now: now({ name: 'Dolo 650', needed: true }) }), row('m2', 'set', { now: now({ name: 'Warfarin', dose: '3 mg', times: ['20:00'], on: [1, 3, 5] }) }), row('m3', 'set', { now: now({ name: 'Warfarin', dose: '2 mg', times: ['20:00'], on: [0, 2, 4, 6] }) })]);
  await expect(line(page, 0)).toHaveText('Dolo 650 · only when needed, never rings'); await expect(line(page, 1)).toHaveText('Warfarin, 3 mg · 20:00, Mon, Wed, Fri'); await expect(line(page, 2)).toHaveText('Warfarin, 2 mg · 20:00, Tue, Thu, Sat, Sun'); await expect(page.getByRole('button', { name: 'Right', exact: true })).toBeEnabled();
});
test('a change for some days says what comes afterwards, and one of two hours says which', async ({ page }, info) => {
  const old = now({ name: 'Telma', times: ['09:00', '21:00'] }); await open(page, [row('m1', 'change', { of: 'telma', now: now({ ...old, times: ['09:00', '22:30'], from: '2026-12-30', until: '2026-12-30' }), before: old }), row('m2', 'change', { of: 'x', now: now({ name: 'Metformin', dose: '2 tablets', times: ['08:00'], until: '2027-01-02' }), before: now({ name: 'Metformin', dose: '1 tablet', times: ['08:00'] }) }), row('m3', 'pause', { of: 'y', now: old, before: old, pause: { first: '2026-12-29', last: '2026-12-30', at: ['21:00'] } })]);
  await expect(line(page, 0)).toContainText(/Telma · 09:00, 22:30, every day, only on .*30.*Until now 09:00, 21:00, and again after .*30/); await expect(line(page, 1)).toContainText(/Until now Metformin, 1 tablet, and again after/); await expect(line(page, 2)).toContainText('Only the one at 21:00.'); await shoot(page, info.project.name, 'MedicineCardSomeDays', false);
});
test('it is heard as well as seen, shut and open', async ({ page }) => {
  await open(page, ROWS); const all = async () => (await new AxeBuilder({ page }).include('.medicines').analyze()).violations.map((v) => `${v.id}: ${v.nodes[0].html}`); expect(await all()).toEqual([]);
  await line(page, 0).getByRole('button').first().click(); for (const f of [/Medicine/, /Whose/, /Rings at/, /Days/, /How long/]) { await line(page, 0).getByRole('button', { name: f }).click(); expect(await all()).toEqual([]); }
});
