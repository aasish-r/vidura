// "Asha is getting married in Jaipur on Friday. I'm going, Thursday to Saturday, 40,000.", walked by two people (the drawing "The wedding week"): Meera's week is said line by line, the view opens, she asks Arjun for the pickup, keeps the plan,
// he finds it in the family group, and her Undo takes it off his phone. Then once more, and he has taken one day by then.
import { AxeBuilder } from '@axe-core/playwright';
import type { Browser } from '@playwright/test';
import { expect, type Page, test } from '../errors.ts';
import { account, at, button, goes, inside, isLetIn, joinsAs, ONE, say, says, SLOW, window_, world } from './google-played.ts';

const DAY = 864e5, today = new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10), plus = (n: number) => new Date(Date.parse(today) + n * DAY).toISOString().slice(0, 10);
/** The first Thursday that has three days before it, so that there is room for what comes forward. */
const THU = [3, 4, 5, 6, 7, 8, 9].map(plus).find((d) => new Date(d).getUTCDay() === 4)!, on = (n: number) => new Date(Date.parse(THU) + n * DAY).toISOString().slice(0, 10), FRI = on(1), SAT = on(2), year = +THU.slice(0, 4) + (THU.slice(5) > '05' ? 1 : 0), month = (n: number) => `${new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 10)}`;
const SAID = "Asha is getting married in Jaipur on Friday. I'm going, Thursday to Saturday, 40,000.";
/** What the stand-in for the AI reads in each. The real one has not read them. */
const WEEK: Record<string, object[]> = {
  'I work Monday to Friday, 9 to 5': [{ do: 'work_hours', on: [1, 2, 3, 4, 5], time: '09:00', end: '17:00' }],
  'School pickup every Thursday and Friday at 3:30': [{ do: 'task', what: 'School pickup', every: 'week', on: [4, 5], time: '15:30', n: 30, unit: 'minutes' }],
  'Launch page on Thursday at 12, 3 hours, promised for Friday': [{ do: 'task', what: 'Launch page', kind: 'work', day: THU, time: '12:00', n: 3, unit: 'hours', until: FRI }],
  'Invoices on Friday at 9, 2 hours': [{ do: 'task', what: 'Invoices', kind: 'work', day: FRI, time: '09:00', n: 2, unit: 'hours' }],
  'Team call on Thursday at 11, 1 hour': [{ do: 'event', what: 'Team call', day: THU, time: '11:00', n: 1, unit: 'hours' }],
  'Run every Thursday at 7, 45 minutes': [{ do: 'task', what: 'Run', every: 'week', on: [4], time: '07:00', n: 45, unit: 'minutes' }],
  'I want 1,20,000 for Goa by 31 December': [{ do: 'goal', what: 'Goa', sum: '120000', until: `${year}-12-31` }], 'There is 1,00,000 in the Goa fund': [{ do: 'log', of: 'Goa', what: 'Goa', sum: '100000' }], 'I put 20,000 into Goa on the 1st of every month': [{ do: 'goal', what: 'Goa', sum: '20000', every: 'month', on: [1], day: month(1) }],
};
test.beforeEach(async () => { await world('shipped'); await world('says', JSON.stringify({ ...WEEK, [SAID]: [{ do: 'event', what: "Asha's wedding in Jaipur", day: FRI }, { do: 'event', kind: 'go', what: 'Jaipur', sum: '40000', day: THU, until: SAT }] })); });
test.afterEach(async () => { await world('google'); await world('limits', JSON.stringify({ JOIN: 'invite', OPEN_FOR_ALL: 'choices' })); });
const shot = async (page: Page, name: string) => { if (!process.env.SHOTS) return; await page.waitForTimeout(400); await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true }); };
const wellMade = async (page: Page, name: string) => {
  const all = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze(); expect.soft(all.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), name).toEqual([]);
  const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); expect.soft(await over(), `${name}: cut off`).toBeLessThanOrEqual(0); await shot(page, name);
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; }); expect.soft(await over(), `${name}, twice as large: cut off`).toBeLessThanOrEqual(0); await shot(page, `${name}-large`); await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
};
const newcomer = async (browser: Browser, more: object = {}) => { const context = await browser.newContext({ ...window_, ...(process.env.SHOTS ? { deviceScaleFactor: 2 } : {}), ...more }); await account(context); return { context, page: await context.newPage() }; };
const sent = async (page: Page): Promise<string> => { await page.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: async (x: { url: string }) => { (window as unknown as { sent: string }).sent = x.url; } }); }); await button(page, 'Send the link').click(); return page.evaluate(() => (window as unknown as { sent: string }).sent); };
const head = (p: Page) => p.getByRole('heading', { level: 1 }).last(), look = (p: Page) => p.locator('.look-ahead'), row = (p: Page, what: string) => look(p).locator('.look-lines li').filter({ hasText: what }), group = async (p: Page) => { await goes(p, '#/'); await goes(p, '#/groups'); await p.getByRole('link', { name: /Family/ }).click(); await expect(head(p)).toHaveText('Family', SLOW); };
/** Copies come when the app is looked at again, as on a phone that is picked up. */
const again = async (p: Page) => { await p.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('online')); }); };

const LOOKS = [['phone, light', { hasTouch: true, isMobile: true }], ['phone, dark', { hasTouch: true, isMobile: true, colorScheme: 'dark' }], ['laptop, light', { viewport: { width: 1280, height: 800 } }], ['laptop, dark', { viewport: { width: 1280, height: 800 }, colorScheme: 'dark' }]] as const;
for (const [where, how] of LOOKS) test(`on a ${where}: the sentence, "Ask Arjun", Keep, his phone, and Undo`, async ({ browser }) => {
  test.setTimeout(300_000); const name = where.replace(', ', '-'), touch = 'hasTouch' in how, press = async (p: Page, label: string | RegExp) => { const b = look(p).getByRole('button', { name: label, ...(typeof label === 'string' ? { exact: true } : {}) }).first(); await (touch ? b.tap() : b.click()); };
  const a = await newcomer(browser, how), b = await newcomer(browser), meera = a.page, arjun = b.page; await meera.goto(at(ONE)); await inside(meera);
  await goes(meera, '#/groups'); await button(meera, 'Make a group').click(); await meera.getByLabel('What it is called').fill('Family'); await meera.getByLabel('Your name, if you like').fill('Meera'); await button(meera, 'Make it').click(); await expect(head(meera)).toHaveText('Family', SLOW);
  await button(meera, 'Invite somebody').click(); await expect(meera.locator('.code')).toBeVisible(SLOW); const link = await sent(meera); await arjun.goto('about:blank'); await arjun.goto(link); await button(arjun, 'Continue with Google').click(); await button(arjun, 'Meera').click(); await joinsAs(arjun, 'Arjun'); await isLetIn(meera, arjun, 'Arjun'); await expect(head(arjun)).toHaveText('Family', SLOW);
  for (const x of Object.keys(WEEK)) { await goes(meera, '#/'); await say(meera, x); await expect(meera.locator('.turn .said')).toHaveText(x, SLOW); await expect(button(meera, 'Undo').first()).toBeVisible(SLOW); }
  await goes(meera, '#/'); await meera.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(SAID); await meera.keyboard.press('Enter'); await expect(look(meera).getByText('Nothing is saved yet')).toBeVisible(SLOW); await expect(row(meera, 'School pickup')).toContainText('Home'); await expect(look(meera).getByRole('button', { name: 'Keep this plan', exact: true })).toBeVisible(); await wellMade(meera, `${name}-1-shown`);
  await press(meera, 'Ask Arjun'); await expect(look(meera).getByRole('button', { name: 'Ask Arjun', exact: true })).toHaveAttribute('aria-pressed', 'true'); await expect(look(meera).getByRole('button', { name: 'Keep this plan and ask Arjun' })).toBeVisible(); await press(meera, /^Join on the way/); await press(meera, /School pickup/); await expect(row(meera, 'School pickup')).toContainText('not why'); await wellMade(meera, `${name}-2-asked`);
  await group(arjun); await again(arjun); await expect(arjun.locator('main')).not.toContainText('School pickup');
  const place = meera.url(); await press(meera, 'Keep this plan and ask Arjun'); await expect(meera.locator('.look-kept')).toBeVisible(SLOW); await expect(row(meera, 'School pickup')).toContainText('Arjun is asked'); await wellMade(meera, `${name}-3-kept`);
  await expect(async () => { await again(arjun); await expect(arjun.locator('.shared-row').filter({ hasText: 'School pickup' })).toHaveCount(2, { timeout: 3000 }); }).toPass(SLOW); await expect(arjun.locator('.shared-row').first()).toContainText('15:30'); await expect(arjun.locator('body')).not.toContainText(/Jaipur|wedding|Goa|40,000/); await shot(arjun, `${name}-4-arjun`);
  await goes(meera, `#/day/${THU}`); await expect(meera.locator('main')).toContainText('Arjun is asked', SLOW); await expect(meera.locator('main')).toContainText('Jaipur'); await shot(meera, `${name}-5-her-thursday`); await meera.goto(place); await press(meera, 'Undo'); await expect(look(meera).getByText('Nothing is saved yet')).toBeVisible(SLOW); await shot(meera, `${name}-6-undone`);
  await expect(async () => { await again(arjun); await expect(arjun.locator('.shared-row').filter({ hasText: 'School pickup' })).toHaveCount(0, { timeout: 3000 }); }).toPass(SLOW);
  // Once more, and he has taken one day before she changes her mind.
  await press(meera, 'Keep this plan and ask Arjun'); await expect(async () => { await again(arjun); await expect(arjun.locator('.shared-row').filter({ hasText: 'School pickup' })).toHaveCount(2, { timeout: 3000 }); }).toPass(SLOW); await arjun.locator('.shared-row').filter({ hasText: 'Thursday' }).locator('.row-in').click(); await arjun.getByRole('button', { name: 'I’ll take it' }).click();
  await expect(async () => { await again(meera); await expect(row(meera, 'School pickup')).toContainText('Arjun has it', { timeout: 3000 }); }).toPass(SLOW); await wellMade(meera, `${name}-7-taken`); await press(meera, 'Undo'); await expect(meera.getByText(/Arjun has already taken “School pickup/).first()).toBeVisible(SLOW); await shot(meera, `${name}-8-stays-with-him`);
  await a.context.close(); await b.context.close();
});
