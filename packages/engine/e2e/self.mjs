// The same checks for a browser that nothing can drive: the page walks through them by itself and reports each one to the server (apple.mjs).
import './page.mjs';
const here = new URL(location.href), n = Number(here.searchParams.get('n') ?? 0), tell = (body) => fetch('/result', { method: 'POST', body: JSON.stringify({ on: here.searchParams.get('on'), n, ...body }) });
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), next = (m = n + 1) => { here.searchParams.set('n', m); return here.href; };
const locks = async () => { const q = await Promise.race([navigator.locks.query(), wait(1500)]); return q ? { held: q.held.map((l) => l.name), waiting: q.pending.map((l) => l.name) } : 'no answer'; };
/** From the fifth second on it says what is so. The first start has ninety seconds: a Mac of GitHub's with a phone starting beside it once needed 56 only to fetch our hundred files, and thirty called that "never" (23 December). One that stands still is not waited for (apple.mjs). How fast the app opens is measured in apps/web/e2e/speed. */
const ready = async () => { const from = performance.now(); for (let said = 1; ;) { const ms = performance.now() - from; if (window.now?.ready) { if (said > 1) await tell({ slow: 'ready', ms }); return; } if (ms > (n === 0 ? 90_000 : 30_000)) break; if (ms > said * 5000) { said++; void tell({ slow: { now: window.now, faults: window.faults, threads: window.workers, locks: await locks() }, ms }); } await wait(100); } throw new Error(`never became ready: ${JSON.stringify([window.now, window.faults])}`); };
const pool = async (who, cmd, m) => { const r = await window.pool({ who: `${m.name}-${who}`, cmd, ...m }); if (r.err) throw new Error(r.err); return r.ok; }, fails = (p) => p.then(() => false, () => true);
// 0: a first start. 1 to 5: left by a link. 6 to 10: reloads. 11: Back, from 12. 13: what a failed start does to the store.
const LAST = 13;
try {
  if (n === 13) {
    const out = {};
    for (const careless of [false, true]) {
      const m = { name: careless ? 'careless' : 'careful', careless }, x = {}; await pool('one', 'open', m); await pool('one', 'fill', m); await pool('one', 'pause', m);
      if (!careless) { await pool('other', 'hold', m); x.heldFails = await fails(pool('two', 'open', m)); await pool('other', 'drop', m); x.afterHeld = await pool('three', 'open', m); await pool('three', 'pause', m); }
      await pool('four', 'load', m); await pool('four', 'fail', m); x.brokenFails = await fails(pool('four', 'open', m)); x.after = await pool('five', 'open', m); out[m.name] = x;
    }
    await tell({ pools: out, last: true });
  } else if (n === 12) { await ready(); await tell({ rows: await window.rows() }); sessionStorage.setItem('back', '1'); history.back(); }
  else {
    await ready(); const first = window.now.first; if (n === 0) for (let i = 0; i < 5; i++) if (!(await window.write(`monsoon notes ${i}`)).ok) throw new Error('not written');
    const back = n === 11 && sessionStorage.getItem('back'); await tell({ rows: await window.rows(), first, trouble: window.now.trouble, forgets: window.now.forgets, back: back ? 'drawn afresh' : undefined });
    if (n === 11 && !back) addEventListener('pageshow', async (e) => { if (!e.persisted) return; await wait(300); await ready(); await tell({ rows: await window.rows(), back: 'the page the browser kept, with a new worker', workers: window.workers }); location.href = next(LAST); });
    if (n >= 5 && n < 10) { history.replaceState(null, '', next()); location.reload(); } else location.href = next(back ? LAST : n + 1);
  }
} catch (e) { await tell({ error: `${e.name}: ${e.message}`.slice(0, 500), last: true }); }
