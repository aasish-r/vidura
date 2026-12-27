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
  row('m1', 'set', { now: now({ name: 'Telma', dose: '40 mg', times: ['09:00'] }) }),
  row('m2', 'set', { now: now({ name: 'Ecosprin', who: 'amma', whoName: 'Amma', times: ['21:00'], until: '2027-01-02' }), unsure: ['until'] }),
  row('m3', 'set', { now: now({ name: 'Xyzol' }), lacks: ['times'], unplaced: 'after the walk' }),
  row('m4', 'change', { of: 'metformin', now: now({ name: 'Metformin', dose: '500 mg', times: ['08:00', '21:00'] }), before: now({ name: 'Metformin', dose: '500 mg', times: ['14:00', '20:00'] }) }),
  row('m5', 'end', { of: 'pan', now: now({ name: 'Pan', dose: '40', times: ['07:00'] }), before: now({ name: 'Pan', dose: '40', times: ['07:00'] }) }),
];
const open = async (page: Page, rows: CardRow[]) => { await stands(page, 'turn', { id: 'one', said: 'Doctor changed everything today', at: 'Monday, 18:00', state: 'asking', became: [], question: { text: 'Is this right? Nothing changes before you say so.', options: [{ key: 'look', label: 'Look at it' }, { key: 'leave', label: 'Not now' }] }, medicines: { rows, today: '2026-12-28', people: [{ id: 'amma', name: 'Amma' }, { id: 'kiran', name: 'Kiran' }] } }); await page.goto('/?demo#/turn/one'); await expect(page.locator('.medicine-card')).toHaveCount(rows.length); };
const wide = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('a whole prescription on one card: each fact is there, what is missing stops "Right", and one tap puts it right', async ({ page }, info) => {
  await open(page, ROWS); const card = (n: number) => page.locator('.medicine-card').nth(n), right = page.getByRole('button', { name: 'Right', exact: true });
  await expect(card(0)).toContainText('Telma 40 mg'); await expect(card(0)).toContainText('Mine'); await expect(card(1)).toContainText('Amma'); await expect(card(1)).toContainText('Please look: I am not sure'); await expect(card(2)).toContainText('I could not place “after the walk”.'); await expect(card(3)).toContainText('Today: 14:00, 20:00'); await expect(card(4)).toContainText('It does not ring any more.');
  await expect(right).toBeDisabled(); await expect(page.getByText('A name and an hour are needed before it can ring.')).toBeVisible(); await page.screenshot({ path: `pictures/${info.project.name}/MedicineCard.png`, fullPage: true }); expect(await wide(page)).toBeLessThanOrEqual(0);
  await card(2).getByRole('button', { name: /Rings at/ }).click(); await card(2).getByLabel('Hour').fill('18:30'); await card(2).getByLabel('Hour').blur(); await expect(card(2)).toContainText('18:30'); await expect(right).toBeEnabled(); await page.screenshot({ path: `pictures/${info.project.name}/MedicineCardEdit.png`, fullPage: true }); expect(await wide(page)).toBeLessThanOrEqual(0);
  await card(1).getByRole('button', { name: /How long/ }).click(); await expect(card(1)).not.toContainText('Please look'); await card(4).getByRole('button', { name: 'Leave it as it is' }).click(); await expect(card(4)).toContainText('Pan 40: nothing changes.');
  await card(0).getByRole('button', { name: /Days/ }).click(); await card(0).getByRole('button', { name: 'Sunday' }).click(); await expect(card(0).getByRole('button', { name: /Days/ })).not.toContainText('Every day'); await card(0).getByRole('button', { name: /Whose/ }).click(); await card(0).getByLabel('Kiran').check(); await expect(card(0).getByRole('button', { name: /Whose/ })).toContainText('Kiran');
});
test('it is heard as well as seen, and no word lies outside', async ({ page }) => {
  await open(page, ROWS); for (const f of [/Medicine/, /Whose/, /Rings at/, /Days/, /How long/]) await page.locator('.medicine-card').first().getByRole('button', { name: f }).click();
  const r = await new AxeBuilder({ page }).include('.medicines').analyze(); expect(r.violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
});
