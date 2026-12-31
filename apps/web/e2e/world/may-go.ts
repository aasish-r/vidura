import { expect, type Page } from '@playwright/test';

/** The first sentence on a device asks whether an AI may read it, and that question comes only when the invite has been taken, which is some seconds on a busy machine. An Undo says that it was read. Once it has had its yes, nobody waits for it any more.
 *  A look after 300 milliseconds passed the question over: the sentence stayed unread, and it looked as if a second device had got no tasks, or as if a list were not understood (28 and 31 December). */
const allowed = new WeakSet<Page>();
export async function mayGo(page: Page, slow: { timeout: number }): Promise<void> {
  if (allowed.has(page)) return; const yes = page.locator('.may-go').getByRole('button', { name: 'Yes, you may' });
  await yes.or(page.locator('main').getByRole('button', { name: 'Undo' })).first().waitFor({ timeout: 45_000 }).catch(() => { /* it is neither read nor asked about, and the test goes on to say what it misses */ });
  if (await yes.isVisible()) { allowed.add(page); await yes.click(); await expect(yes).toHaveCount(0, slow); }
}
/** For a test that gives the yes at another place. */
export const mayGoAlready = (page: Page): void => { allowed.add(page); };
/** The way in by an invite alone, which is switched off online: there somebody can write before our server has taken the invite. What is said in that moment is kept as a note and never asked about, so a test that is about something else waits for it. */
export async function taken(page: Page, use: () => Promise<void>): Promise<void> { const begun = page.waitForResponse((r) => r.url().endsWith('/v1/begin') && r.ok(), { timeout: 45_000 }); await use(); await begun; await page.waitForTimeout(500); }
