// What a page shows while its records have not answered is over in a blink, and a test that looks for it in passing finds it on one machine and not on the next (three planted faults were missed in most runs, 1 January 2027).
// So the answer is held back, and what stands on the page meanwhile is read in peace.
import type { Page } from '@playwright/test';

interface Hold { on: boolean; waits: (() => void)[]; status: { first?: Event; says: (() => void)[] } }
type Win = { __hold: Hold };
/** From the next load on, nothing that the records say reaches this page before `free`. Not at /g: there the page asks them to get in. `again`: they answer until `again` is called. */
export async function holds(page: Page, from: 'next load' | 'again' = 'next load') {
  await page.addInitScript((on) => {
    const hold: Hold = { on: on && location.pathname !== '/g', waits: [], status: { says: [] } }; (globalThis as unknown as Win).__hold = hold; const W = globalThis.Worker;
    globalThis.Worker = class extends W {
      override addEventListener(kind: string, f: EventListenerOrEventListenerObject, how?: AddEventListenerOptions | boolean) {
        if (kind !== 'message' || typeof f !== 'function') { super.addEventListener(kind, f, how); return; }
        super.addEventListener(kind, (e) => {
          if (!hold.on) { f.call(this, e); return; } hold.waits.push(() => { f.call(this, e); });
          // The state of the records as it is while they open: it is there and not yet whole (`Status.opening`). On a slow page the first word may already be a later one, so it is said here as it was before that.
          const m = (e as MessageEvent<{ k: string; out?: { sync?: string } }>).data; if (m.k !== 'draw' || m.out?.sync === undefined) return; hold.status.first ??= e; if (hold.status.first !== e) return;
          hold.status.says.push(() => { f.call(this, new MessageEvent('message', { data: { ...m, out: { ...m.out, sync: 'none', opening: true } } })); });
        }, how);
      }
    };
  }, from === 'next load');
  const drawn = () => page.evaluate(() => new Promise<void>((yes) => { requestAnimationFrame(() => { requestAnimationFrame(() => { yes(); }); }); }));
  return {
    again: () => page.evaluate(() => { (globalThis as unknown as Win).__hold.on = true; }),
    free: () => page.evaluate(() => { const h = (globalThis as unknown as Win).__hold; h.on = false; for (const f of h.waits.splice(0)) f(); }),
    /** The page has heard that its records are opening, and nothing more. */
    async opening() { await page.waitForFunction(() => (globalThis as unknown as Win).__hold.status.first); await page.evaluate(() => { for (const f of (globalThis as unknown as Win).__hold.status.says) f(); }); await drawn(); },
    /** The page knows from beside the records whether there are any (`heldBefore`). It asked first, so its answer is there before this one. */
    async knows() {
      const had = await page.evaluate(() => new Promise<boolean>((yes) => { const r = indexedDB.open('vidura', 1); r.onsuccess = () => { const q = r.result.transaction('beside').objectStore('beside').get('had'); q.onsuccess = () => { r.result.close(); yes(!!q.result); }; }; })); await drawn(); return had;
    },
  };
}
