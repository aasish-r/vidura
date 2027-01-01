// Every test in a browser fails on an error that nobody caught, in the page or in its worker. One such error lived for weeks because no test listened.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { neverNight } from './clock.ts';
import { type BrowserContext, expect, type Fixtures, type Page, type PlaywrightTestArgs, type PlaywrightTestOptions, type PlaywrightWorkerArgs, type PlaywrightWorkerOptions, test as base } from '@playwright/test';

export { expect, type Locator, type Page } from '@playwright/test';
/** What went wrong in any page of this context, or in a worker of one. */
export function listen(context: BrowserContext): string[] {
  const wrong: string[] = [];
  context.on('weberror', (e) => { wrong.push(e.error().message); });
  return wrong;
}
/** From an empty page WebKit changes its process because of our Cross-Origin-Opener-Policy, and on a busy machine it loses the answer to that first request and waits for ever. It is not our page:
 *  one of ten lines with that header lost 4 of 856 first openings, all of them open at the second try, and without the header none of 1,497 was lost (26 December 2026). Whoever sees nothing come opens it again, and so does a test.
 *  Only the first opening of a window, only in WebKit, and only when not even an answer has come: a page of ours that opens slowly, or not at all, still fails. */
export function opensAgain(context: BrowserContext, after = 8000): void {
  const watch = (page: Page) => {
    const goto = page.goto.bind(page);
    page.goto = async (url, how) => {
      if (page.url() !== 'about:blank') return goto(url, how);
      let answered = false; page.on('response', (r) => { if (r.request().isNavigationRequest()) answered = true; }); const first = goto(url, how); let lost = false;
      await Promise.race([first.catch(() => {}), new Promise<void>((y) => { setTimeout(() => { lost = !answered; y(); }, after); })]); if (!lost) return first;
      first.catch(() => { /* the second one took its place */ }); console.log(`WebKit lost the answer to its first request, ${url} is opened again`); return goto(url, how);
    };
  };
  context.pages().forEach(watch); context.on('page', watch);
}
/** Who stands in for the AI on the pages of a test (stand-in.ts). `yes`: the person let it long ago. `asks`: they are still asked. `nobody`: there is no way to one, as on a device with no account, and in the tests with a whole service, which bring their own. */
export type Ear = 'yes' | 'asks' | 'nobody' | 'remembers';
export const withEar = (context: BrowserContext, ear: Ear): Promise<unknown> => (ear === 'nobody' ? Promise.resolve() : context.addInitScript((how) => {
  const W = globalThis.Worker; globalThis.Worker = class extends W { constructor(at: string | URL, o?: WorkerOptions) { super(at, o?.name === 'engine' ? { ...o, name: how === 'asks' ? 'engine ear?' : how === 'remembers' ? 'engine ear+' : 'engine ear' } : o); } };
}, ear));
export const test = base.extend<{ uncaught: undefined; heard: undefined; day: undefined; ear: Ear; hour: 'by day' | 'as it is' }>({
  ear: ['yes', { option: true }],
  /** `as it is`: this page has a server beside it, and both have the same clock. See neverNight. */
  hour: ['by day', { option: true }],
  // Not where the app keeps its own files: whoever may answer for the net keeps none of them.
  day: [async ({ context, serviceWorkers, timezoneId, hour }, use) => { if (hour === 'by day' && serviceWorkers === 'block' && timezoneId === 'Asia/Kolkata') await neverNight(context); await use(undefined); }, { auto: true }],
  heard: [async ({ context, ear }, use) => { await withEar(context, ear); await use(undefined); }, { auto: true }],
  uncaught: [async ({ context, browserName }, use) => { const wrong = listen(context); if (browserName === 'webkit') opensAgain(context); await use(undefined); expect(wrong, 'no error that nobody caught').toEqual([]); }, { auto: true }],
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
