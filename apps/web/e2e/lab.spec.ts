// A lab's report in the page: handed over with a sentence, looked at, put right, kept, and found again. The report is invented.
import type { Page } from '@playwright/test';
import { BIG, LABS, labReport } from '@vidura/money/fixtures';
import { expect, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { grow, isBig } from './screens.ts';

/** On the narrow one it is 320 wide, the least that anybody has. Nothing reaches out of the page at the side, on any of them. */
const test = base.extend<{ wide: undefined }, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }], wide: [async ({ page, look }, use) => { if (look === 'narrow') await page.setViewportSize({ width: 320, height: 740 }); if (isBig(look)) await grow(page, look); await use(undefined); }, { auto: true }] });

const bar = (page: Page) => page.locator('.say textarea'), picture = async (page: Page, name: string, project: string) => { await page.screenshot({ path: `pictures/${project}/${name}.png` }); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name} is as wide as the page`).toBeLessThanOrEqual(0); };
const choose = async (page: Page, bytes: Uint8Array, name = 'report.pdf') => { await bar(page).click(); const [c] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Hand over a statement, a lab report or a picture' }).click()]); await c.setFiles({ name, mimeType: 'application/pdf', buffer: Buffer.from(bytes) }); };
const start = async (page: Page) => { await page.goto('/?labs'); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await expect(page.getByText('People say things like')).toBeVisible(); await page.goto('/?labs#/track'); };

test('a report and a sentence in one breath: the rows are seen first, one is put right, and both are answered', async ({ page }, info) => {
  await start(page);
  await choose(page, BIG.pdf); const card = page.locator('.handed .question'); await expect(card).toContainText('This report is made out to Meera Sample. Whose is it?', { timeout: 20_000 });
  await card.getByRole('button', { name: 'Mine' }).click(); await expect(card).toContainText('I have read 24 results of'); await expect(card).toContainText('What they mean is for your doctor.'); await expect(card.locator('.read-value')).toHaveCount(24); await picture(page, 'LabRows', info.project.name);
  const hb = card.locator('.read-value').first(); await hb.getByRole('button').first().click(); await hb.getByRole('textbox').fill('1120'); await hb.getByRole('button', { name: 'This is right' }).click(); await expect(hb).toContainText('That cannot be haemoglobin in g/dL'); await picture(page, 'LabPutRight', info.project.name); expect((await hb.getByRole('button').first().boundingBox())!.height, 'a name is not squeezed to one letter a line').toBeLessThan(220);
  await hb.getByRole('textbox').fill('12.1'); await hb.getByRole('button', { name: 'This is right' }).click(); await expect(hb).toContainText('12.1 g/dL'); await expect(hb).toContainText('put right by you');
  await bar(page).fill("I was tired, so I had some tests done. Let's track my health"); await page.keyboard.press('Enter');
  await expect(page.locator('.turn .voice').last()).toContainText('I have read report.pdf: 24 results of'); await expect(page.getByText('Shall I count the tired days?')).toBeVisible(); if (info.project.name.endsWith('light')) await expect(page.getByRole('button', { name: 'Count them' })).toBeInViewport(); await picture(page, 'LabAnswer', info.project.name);
  await page.getByRole('button', { name: 'Look them over' }).click(); await card.getByRole('button', { name: 'Keep these 24' }).click(); await expect(page.locator('.handed-one')).toContainText('24 values are on Track, under Body.');
  await page.goto('/?labs#/track/body'); await expect(page.locator('.labs-card')).toContainText('Lab report, 19 December'); await picture(page, 'LabBody', info.project.name);
  await page.locator('.labs-card').getByRole('link', { name: /Lab report/ }).click(); await expect(page.getByRole('heading', { name: 'Lab report' })).toBeVisible(); await expect(page.locator('.row-card .list-row')).toHaveCount(24); await picture(page, 'LabReport', info.project.name);
});
test('two reports make a line with the lab\'s own range behind it, and the paper opens', async ({ page }, info) => {
  await start(page); const card = page.locator('.handed .question');
  for (const [day, hb, tsh, chol] of [['14/08/2025', '10.4', '6.10', '231'], ['19/02/2026', '10.9', '5.02', '219'], ['19/12/2026', '11.2', '4.25', '198']]) {
    await choose(page, labReport(day, [['Haemoglobin', hb, 'g/dL', '12.0 - 15.0'], ['TSH', tsh, 'µIU/mL', '0.55 - 4.78'], ['Cholesterol, Total', chol, 'mg/dL', '< 200']], 'Ms. MEERA SAMPLE')); await card.getByRole('button', { name: 'Mine' }).click({ timeout: 20_000 }); await card.getByRole('button', { name: 'Keep these 3' }).click(); await expect(card).toHaveCount(0);
  }
  await page.goto('/?labs#/track/body'); await expect(page.locator('.labs-card .lane')).toHaveCount(3); await expect(page.locator('.lab-band')).toHaveCount(3); await picture(page, 'LabLanes', info.project.name);
  await page.locator('.labs-card').getByRole('link', { name: /Haemoglobin/ }).click(); await expect(page.getByRole('heading', { name: 'Haemoglobin' })).toBeVisible(); await expect(page.locator('.chart .lab-band')).toHaveCount(1); await expect(page.locator('.row-card .list-row')).toHaveCount(3); await picture(page, 'LabLine', info.project.name);
  await page.getByRole('link', { name: /Lab report, 19 December/ }).click(); // A PDF opens in a tab of its own, and the button beside it saves it. That one names the paper, for whoever hears the page.
  const [tab] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Open the paper', exact: true }).click()]); await tab.close(); const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save: Lab report', exact: true }).click()]); expect(d.suggestedFilename()).toBe('Lab report.pdf');
});
test('what the lab marked as critical stands first, with no colour of alarm', async ({ page }, info) => {
  await start(page); await choose(page, LABS.find((x) => x.name === 'the mark in a column of its own')!.pdf); const card = page.locator('.handed .question'); await card.getByRole('button', { name: 'Mine' }).click({ timeout: 20_000 });
  await expect(card).toContainText('Potassium 6.9 mmol/L, “Critical High”, on page 1 of the paper. The lab marked this. Please call the lab or your doctor today.'); await expect(card.locator('.read-value').first()).toContainText('Potassium'); await picture(page, 'LabMarked', info.project.name);
  const colours = await card.locator('.read-value .name').evaluateAll((all) => new Set(all.map((e) => getComputedStyle(e).color)).size); expect(colours).toBe(1);
});
