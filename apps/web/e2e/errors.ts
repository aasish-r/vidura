// Every test in a browser fails on an error that nobody caught, in the page or in its worker. One such error lived for weeks because no test listened.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { type BrowserContext, expect, type Fixtures, type Page, type PlaywrightTestArgs, type PlaywrightTestOptions, type PlaywrightWorkerArgs, type PlaywrightWorkerOptions, test as base } from '@playwright/test';

export { expect, type Locator, type Page } from '@playwright/test';
/** What went wrong in any page of this context, or in a worker of one. */
export function listen(context: BrowserContext): string[] {
  const wrong: string[] = [];
  context.on('weberror', (e) => { wrong.push(e.error().message); });
  return wrong;
}
export const test = base.extend<{ uncaught: undefined }>({
  uncaught: [async ({ context }, use) => { const wrong = listen(context); await use(undefined); expect(wrong, 'no error that nobody caught').toEqual([]); }, { auto: true }],
});
/** Leaves the app for a page without any script, so that the next address is opened from nothing. Not through `about:blank`: from there WebKit changes its process because of our
 *  Cross-Origin-Opener-Policy, and on a busy machine it then loses the answer to the first request and waits for ever (8 of 100 openings in a row of twelve, none without that header, none this way). */
export const leaveApp = (page: Page) => page.goto('/privacy');
/** Playwright's WebKit windows are private ones, and those keep nothing. A person's usual window has a folder of its own: `test.extend(usualWindow)`. */
export const usualWindow: Fixtures<object, object, PlaywrightTestArgs & PlaywrightTestOptions, PlaywrightWorkerArgs & PlaywrightWorkerOptions> = {
  context: async ({ context, browserName, playwright, viewport, locale, timezoneId, colorScheme, baseURL }, use) => {
    if (browserName !== 'webkit') { await use(context); return; }
    const own = await playwright.webkit.launchPersistentContext(mkdtempSync(path.join(tmpdir(), 'usual-')), { viewport, locale, timezoneId, colorScheme, baseURL, reducedMotion: 'reduce' });
    await use(own); await own.close();
  },
};
