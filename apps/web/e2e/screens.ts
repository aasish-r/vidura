// How to reach every screen, and which drawn one it stands beside.
import { expect, type Page } from '@playwright/test';
import type { Look } from './playwright.config.ts';

/** Text at twice the size, set before the page draws anything. The html element is not there yet when this runs, so it waits for it. */
export const grow = (page: Page, which: Look) => page.addInitScript((zoomed) => {
  new MutationObserver((_, watcher) => {
    if (!document.documentElement) return;
    watcher.disconnect();
    if (zoomed) document.documentElement.style.setProperty('-webkit-text-size-adjust', '200%');
    else document.documentElement.style.fontSize = '200%';
  }).observe(document, { childList: true });
}, which === 'zoomed');
export const isBig = (which: Look) => which === 'large' || which === 'zoomed';

export const say = async (page: Page, words: string) => {
  await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words);
  await page.keyboard.press('Enter');
  await expect(page.locator('.turn .voice')).toBeVisible();
};
/** Somebody who has just begun has the real clock, so the last day is the last of a month that is still to come. */
export const MERIDIAN = `Take on the Meridian website, 14 hours, due ${new Date(Date.now() + 20 * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })}`;
/** Their days before and after something is taken on. */
export const ahead = async (page: Page, words = 'Take on the Meridian website, 44 hours, due the 24th') => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.look-ahead')).toBeVisible(); };
/** The day of somebody whose first sentence made nothing: the first minute is over, and the day is empty. */
export const emptyDay = async (page: Page) => { await say(page, 'What can you do?'); await page.goto('/#/'); await expect(page.locator('.day')).toBeVisible(); };
/** `own`: a new person's records, which are empty, in place of the demo. `before`: done before the page is opened. */
export interface Shot { name: string; own?: true; at?: string; moment?: string; act?: (page: Page) => Promise<unknown>; before?: (page: Page) => Promise<unknown> }

export const PHONE: Shot[] = [
  { name: 'Main' },
  { name: 'DayWeek', act: (p) => p.locator('.rest-head button').click() },
  { name: 'Week', at: '#/week/2026-12-17' },
  { name: 'DayCalendar', moment: 'calendar' },
  { name: 'WeekCalendar', moment: 'calendar', at: '#/week/2026-12-17' },
  { name: 'Night', moment: '2026-12-18T07:10', at: '#/night/2026-12-17' },
  { name: 'Said', moment: '2026-12-18T07:10', at: '#/words/2026-12-17' },
  { name: 'Say', act: (p) => p.getByRole('textbox', { name: 'Tell Vidura, or ask' }).click() },
  { name: 'Ask', act: (p) => say(p, 'Asha wants to see a film tonight. Should I say yes?') },
  { name: 'Fit', act: async (p) => { await say(p, 'Asha wants to see a film tonight. Should I say yes?'); await p.getByRole('button', { name: /^Go/ }).click(); await expect(p.getByText('Moved off today')).toBeVisible(); } },
  { name: 'BeforeYes', act: (p) => ahead(p) },
  { name: 'BeforeYesNew', own: true, act: async (p) => { await emptyDay(p); await ahead(p, MERIDIAN); } },
  { name: 'BeforeYesNewTold', own: true, act: async (p) => { await emptyDay(p); await ahead(p, MERIDIAN); await p.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(`Ravi's draft, 4 hours, by ${new Date(Date.now() + 6 * 864e5).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'Asia/Kolkata' })}`); await p.keyboard.press('Enter'); await expect(p.getByText('Room is kept for')).toBeVisible(); } },
  { name: 'BeforeYesLonger', act: async (p) => { await ahead(p, 'Take on the Meridian website, 40 hours, due the 24th'); } },
  { name: 'BeforeYesLongerTaken', act: async (p) => { await ahead(p, 'Take on the Meridian website, 40 hours, due the 24th'); await p.locator('button.look-longer').click(); await expect(p.locator('button.look-longer[aria-pressed="true"]')).toBeVisible(); } },
  { name: 'BeforeYesLimit', own: true, act: async (p) => { await emptyDay(p); const say_ = async (w: string) => { await p.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(w); await p.keyboard.press('Enter'); }; await say_('I work Monday to Friday, 9 to 5'); await expect(p.locator('main').getByText('Work, Monday to Friday')).toBeVisible(); await p.goto('/#/task/hours'); await p.getByRole('button', { name: 'Change the limits' }).click(); await p.getByLabel('At most a day').fill('8'); await p.getByRole('button', { name: 'Use these limits' }).click(); await expect(p.locator('main')).toContainText('8 hours'); await p.goto('/#/'); await ahead(p, MERIDIAN.replace(/\d+ hours/, '130 hours')); await p.getByRole('button', { name: 'Change the limits' }).click(); } },
  { name: 'BeforeYesNotCounted', own: true, act: async (p) => { await emptyDay(p); await ahead(p, MERIDIAN); await p.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill('The audit thing with Meera, you know'); await p.keyboard.press('Enter'); await expect(p.locator('.look-ahead .voice')).toContainText('I did not count'); } },
  { name: 'BeforeYesNewHours', own: true, act: async (p) => { await emptyDay(p); await ahead(p, MERIDIAN); await p.getByRole('button', { name: 'Change', exact: true }).click(); } },
  { name: 'BeforeYesHours', act: async (p) => { await ahead(p); await p.getByRole('button', { name: 'Change the hours' }).click(); } },
  { name: 'BeforeYesAsks', act: (p) => ahead(p, 'Take on the Meridian website, due the 24th') },
  { name: 'BeforeYesKept', act: async (p) => { await ahead(p); await p.getByRole('button', { name: 'Keep this plan' }).click(); await expect(p.locator('.look-kept')).toBeVisible(); } },
  { name: 'TakesAsk', own: true, act: async (p) => { await emptyDay(p); await say(p, 'Buy a stamp'); await say(p, 'Fix the shelf'); await expect(p.locator('.takes')).toContainText('How long will it take?'); } },
  { name: 'TakesDid', own: true, act: async (p) => { await emptyDay(p); await say(p, 'Buy a stamp'); await say(p, 'Fix the shelf'); await p.locator('.takes').getByRole('button', { name: '1h', exact: true }).click(); await expect(p.locator('.takes-did')).toBeVisible(); } },
  { name: 'TasksByTag', at: '#/tasks', act: async (p) => { await p.evaluate(() => { localStorage.setItem('tags', 'try'); }); await p.reload(); await expect(p.getByRole('navigation', { name: 'Show' }).getByRole('link', { name: /^All/ })).toBeVisible(); } },
  { name: 'WhatNow', act: (p) => say(p, 'What now?') },
  { name: 'PlanWeek', act: async (p) => { await say(p, 'Plan my week.'); await expect(p.locator('.placed')).toBeVisible(); } },
  { name: 'AskAgain', act: (p) => say(p, 'Team drinks tonight. Should I go?') },
  { name: 'SealCatch', act: (p) => say(p, 'My PAN is AAAAA0000A') },
  { name: 'Care', act: (p) => say(p, 'I need to talk to someone') },
  { name: 'Tasks', at: '#/tasks' },
  { name: 'TasksWork', at: '#/tasks/tag:work' },
  { name: 'Task', at: '#/task/electricity' },
  { name: 'Bell', at: '#/bell' },
  { name: 'Guess', at: '#/bell', act: (p) => p.getByRole('button', { name: 'Let it lapse' }).click() },
  { name: 'Sealed', at: '#/sealed' },
  { name: 'SealedTyped', at: '#/sealed', act: (p) => p.locator('.to-lock input').fill('Meera K') },
  { name: 'Recovery', at: '#/recovery' },
  { name: 'Devices', at: '#/devices' },
  { name: 'Lost', at: '#/device/phone' },
  { name: 'New', own: true, act: emptyDay },
  { name: 'NewSealed', own: true, at: '#/sealed' },
  { name: 'NewRecovery', own: true, at: '#/recovery' },
  { name: 'NewDevices', own: true, at: '#/devices' },
  { name: 'Enter', own: true, at: '#/enter' },
  // Playwright's WebKit windows are private ones: there it is the page that says so.
  { name: 'LinkCode', own: true, at: '#/link', act: async (p) => { await p.route('**/v1/**', () => {}); await p.reload(); await expect(p.locator('svg.code').or(p.getByText(/^This window keeps nothing/)).first()).toBeVisible(); } },
  { name: 'NewWeek', own: true, at: '#/week/2026-12-17' },
  { name: 'NewTasks', own: true, at: '#/tasks' },
  { name: 'NewBell', own: true, at: '#/bell' },
];
export const LAPTOP: Shot[] = [
  { name: 'WebBeforeYes', act: (p) => ahead(p) },
  { name: 'WebWeek' },
  { name: 'WebCalendar', moment: 'calendar' },
  { name: 'WebTasks', at: '#/tasks' },
  { name: 'WebAsk', act: (p) => say(p, 'Asha wants to see a film tonight. Should I say yes?') },
  { name: 'WebTask', at: '#/task/electricity' },
  { name: 'WebBell', at: '#/bell' },
  { name: 'WebSealed', at: '#/sealed' },
  { name: 'WebNew', own: true, act: emptyDay },
];

export async function open(page: Page, s: Shot) {
  await s.before?.(page);
  await page.goto(`/${s.own ? '' : `?demo${s.moment ? `=${s.moment}` : ''}`}${s.at ?? ''}`);
  // A page whose records have not come is a picture of nothing.
  const filled = () => expect(page.locator('[aria-busy=true]')).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator('.page-in > :nth-child(2), .page-in > .first').first()).toBeVisible();
  await filled();
  await s.act?.(page);
  await filled();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
}
