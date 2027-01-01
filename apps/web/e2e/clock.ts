// A clock that a test can set, for the page and for its worker. The page has to be in Asia/Kolkata and without a service worker.
import type { Page } from './errors.ts';

/** The page and its worker both read this clock, and it goes on from where it is put. */
export async function playedClock(page: Page, at: string) {
  let by = Date.parse(`${at}${at.length > 16 ? '' : ':00'}+05:30`) - Date.now();
  await page.route(/\/assets\/[^/]+\.js$/, async (route) => {
    const r = await route.fetch(), its = await r.text().catch((e: Error) => { if (/disposed/.test(e.message)) return undefined; throw e; }); if (its === undefined) return; /* the page that asked for it has been left meanwhile */ const set = `{ const R = globalThis.__real ??= Date; if (globalThis.__by === undefined) { globalThis.__by = ${by}; (globalThis.__hears = new BroadcastChannel('clock')).onmessage = (e) => { if (typeof e.data !== 'number') return; globalThis.__by = e.data; if (!globalThis.document) globalThis.__hears.postMessage('heard'); }; const now = () => R.now() + globalThis.__by; globalThis.Date = new Proxy(R, { construct: (t, a, n) => Reflect.construct(t, a.length ? a : [now()], n), apply: () => new R(now()).toString(), get: (t, k) => (k === 'now' ? now : Reflect.get(t, k)) }); } }`;
    await route.fulfill({ response: r, body: `${set}\n${its}` });
  });
  return async (to: string) => { by = Date.parse(`${to}:00+05:30`) - Date.now(); await page.evaluate((by) => new Promise<void>((yes) => { (globalThis as unknown as { __by: number }).__by = by; const all = new BroadcastChannel('clock'); all.onmessage = (e) => { if (e.data === 'heard') { all.close(); yes(); } }; all.postMessage(by); }), by); };   // the worker has it too, or a page asked for at once would be drawn by the old clock
}
/** The person's date as it is, so what a test dates with today fits. */
export const dateHere = (ms = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(ms);
/** Today at eleven, whenever it is played. Between midnight and four Vidura still counts the day before, and four walks were red for that on the first night of 2027. */
export const atEleven = (page: Page) => playedClock(page, `${dateHere()}T11:00`);
