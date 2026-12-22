// Every test in a browser fails on an error that nobody caught, in the page or in its worker. One such error lived for weeks because no test listened.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { type BrowserContext, expect, type Fixtures, type PlaywrightTestArgs, type PlaywrightTestOptions, type PlaywrightWorkerArgs, type PlaywrightWorkerOptions, test as base } from '@playwright/test';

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
/** Playwright's WebKit windows are private ones, and those keep nothing. A person's usual window has a folder of its own: `test.extend(usualWindow)`. */
export const usualWindow: Fixtures<object, object, PlaywrightTestArgs & PlaywrightTestOptions, PlaywrightWorkerArgs & PlaywrightWorkerOptions> = {
  context: async ({ context, browserName, playwright, viewport, locale, timezoneId, colorScheme, baseURL }, use) => {
    if (browserName !== 'webkit') { await use(context); return; }
    const own = await playwright.webkit.launchPersistentContext(mkdtempSync(path.join(tmpdir(), 'usual-')), { viewport, locale, timezoneId, colorScheme, baseURL, reducedMotion: 'reduce' });
    await use(own); await own.close();
  },
};
