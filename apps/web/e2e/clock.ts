// A clock that a test can set, for the page and for its worker. The page has to be in Asia/Kolkata and without a service worker.
import type { BrowserContext, Page } from '@playwright/test';

/** The page and its worker both read this clock, and it goes on from where it is put. */
export async function playedClock(page: Page, at: string) {
  let by = until(at); await reads(page, () => by);
  return async (to: string) => { by = until(to); await page.evaluate((by) => new Promise<void>((yes) => { (globalThis as unknown as { __by: number }).__by = by; const all = new BroadcastChannel('clock'); all.onmessage = (e) => { if (e.data === 'heard') { all.close(); yes(); } }; all.postMessage(by); }), by); };   // the worker has it too, or a page asked for at once would be drawn by the old clock
}
const until = (at: string) => Date.parse(`${at}${at.length > 16 ? '' : ':00'}+05:30`) - Date.now();
/** For a page that has this clock and a server too: without it Chromium shuts the live line, because it does not know where a script that a test answered has come from. */
export const LIVE_TOO = { args: ['--disable-features=LocalNetworkAccessChecks,LocalNetworkAccessChecksWebSockets'] };
/** Every window of a context has this clock, so many milliseconds ahead. */
export const movedBy = (context: BrowserContext, by: number) => reads(context, () => by);
/** Every script of ours reads a clock that is `by()` milliseconds ahead, in this page or in all pages of a window. */
async function reads(where: Page | BrowserContext, by: () => number) {
  await where.route(/\/assets\/[^/]+\.js$/, async (route) => {
    // A page that is left, or a site that a test has closed at its end, asks for nothing any more. What does not come is missing for the page, as it would be without this.
    const r = await route.fetch().catch(() => undefined), its = await r?.text().catch((e: Error) => { if (/disposed/.test(e.message)) return undefined; throw e; }); if (!r || its === undefined) { await route.abort().catch(() => {}); return; }
    const set = `{ const R = globalThis.__real ??= Date; if (globalThis.__by === undefined) { globalThis.__by = ${by()}; (globalThis.__hears = new BroadcastChannel('clock')).onmessage = (e) => { if (typeof e.data !== 'number') return; globalThis.__by = e.data; if (!globalThis.document) globalThis.__hears.postMessage('heard'); }; const now = () => R.now() + globalThis.__by; globalThis.Date = new Proxy(R, { construct: (t, a, n) => Reflect.construct(t, a.length ? a : [now()], n), apply: () => new R(now()).toString(), get: (t, k) => (k === 'now' ? now : Reflect.get(t, k)) }); } }`;
    await route.fulfill({ response: r, body: `${set}\n${its}` }).catch((e: Error) => { if (!/already handled|has been closed/.test(e.message)) throw e; });
  });
}
/** The person's date as it is, so what a test dates with today fits. */
export const dateHere = (ms = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(ms);
/** Today at eleven, whenever it is played. Between midnight and four Vidura still counts the day before, and four walks were red for that on the first night of 2027. */
export const atEleven = (page: Page) => playedClock(page, `${dateHere()}T11:00`);
/** Between midnight and four every page of a test has eleven o'clock. Three times tests were mended one by one that had a date of their own in them and were red only at night (docs/learned.md). Whoever plays another clock, or brings a window of their own, has that.
 *  Not where a server stands beside the page (e2e/world): Chromium does not let a page whose script a test has answered open its live line to this machine, whatever the clock says, so nothing that another device did was heard of (2 January 2027). Whoever needs both there takes `LIVE_TOO`. */
export async function neverNight(context: BrowserContext, now = Date.now()) { const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hourCycle: 'h23' }).format(now)); if (hour >= 4) return false; const by = Date.parse(`${dateHere(now)}T11:00:00+05:30`) - now; await reads(context, () => by); return true; }
