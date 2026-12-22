// The engine's own thread. It holds the lock, the open database and the records, and answers the page through messages.
import { wallAt } from '@vidura/core';
import { pdfThread } from '@vidura/money';
import init from '../vendor/sqlite3.mjs';
import type { Status } from './api.ts';
import { type Beside, beside, hasStorage, type Opened, Unreadable, Vault } from './browser.ts';
import { createEngine, type Host, type Joins } from './host.ts';
import { readFirst } from './look-first.ts';
import { Newer, type Rows } from './saved.ts';
import type { Place } from './views/types.ts';
import { type Ask, nothingYet, type Port, serve, type Start } from './wire.ts';

const LOCK = 'vidura-db', port = self as unknown as Port, page = serve(port), between = new BroadcastChannel(LOCK), random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
/** Lets the messages in that came meanwhile. A timer would wait four milliseconds each time. */
const breath = () => new Promise<void>((go) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); go(); }; c.port2.postMessage(0); });
/** How far the opening is. Only `npm run speed` looks, from outside. */
const at = (what: string) => { performance.mark(what); };
/** want: a person is looking at this tab and it does not have the records yet. wipe: everything is to be forgotten before the next start, and whoever asked waits for the answer. */
let host: Host | undefined, letGo: (() => void) | undefined, asked = false, want = true, wipe: ((gone: boolean) => void) | undefined;

async function run(start: Start): Promise<void> {
  const { papers } = start, life = { ...(papers ? { papers: { thread: () => pdfThread(papers) } } : {}), clock: Date.now, random, zone: start.zone, locale: start.locale, place: (): Place => ({ kind: start.key ? 'phone' : 'web' }) };
  setInterval(() => host?.tick(), 60_000);
  // The other ways of storing files start threads of their own and need headers that this page does not send.
  (globalThis as { sqlite3ApiConfig?: unknown }).sqlite3ApiConfig = { disable: { vfs: { opfs: true, 'opfs-wl': true, kvvfs: true } }, warn() {}, error() {}, log() {}, debug() {} };
  const sqlite = init({ print() {}, printErr() {}, locateFile: () => new URL('../vendor/sqlite3.wasm', import.meta.url).href }); sqlite.catch(() => { /* it is waited for below, and fails there */ });
  let safe: Beside | undefined; const keeps = hasStorage(), near = beside(start.key); near.catch(() => { /* so here */ });
  // The first question about a zone makes the browser fetch what it knows of zones, a good part of a tenth of a second on a slow phone. The thread has nothing to do now, and the first day needs it.
  try { wallAt(0, start.zone); } catch { /* a zone it does not know is met where it matters */ }
  try { if (await keeps) safe = await near; } catch { /* no place to keep a key: the same as a private window */ }
  // A private window keeps nothing after it closes. It works, and says so.
  if (!safe) { host = createEngine({ ...life, about: () => ({ forgets: true }) }); page.attach(host); return; }
  const lib = await sqlite, vault = new Vault(lib); let kept = safe; at('sqlite');

  // On the phone the shell keeps the seeds, in the hardware. In a browser they stay here, where no script of the page can read them.
  const { joins } = start, way: Joins | undefined = joins && {
    base: joins.base, host: joins.host, name: joins.name, transport: async () => (await import('@vidura/sync')).httpTransport(joins.base), seeds: (joins.keeps ? page.shell : kept.seeds) as Joins['seeds'],
    async post(body, signal) { const r = await fetch(`${joins.base}/v1/ask`, { method: 'POST', body: JSON.stringify(body), signal, headers: { 'content-type': 'application/json' }, cache: 'no-store', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error('no answer'); return r.json(); },
  };
  /** Hold the records for as long as nobody else asks for them. Then wait for our next turn. */
  const hold = async (): Promise<void> => {
    let db: Opened;
    try { db = await vault.open(kept.key); } catch (e) {
      if (e instanceof Unreadable) { page.say(nothingYet(start, { trouble: 'unreadable' })); throw e; }
      page.say(nothingYet(start, { trouble: 'elsewhere' })); await new Promise((r) => { setTimeout(r, 3000); }); return;      // never an empty store instead: try again
    }
    at('file'); const { had } = kept; let marked = had;
    const about = (): Partial<Status> => (had && host && !host.store.recs.size && !host.store.forgotten.size ? { trouble: 'lost', first: false } : {});
    const saved = () => { if (marked) return; marked = true; void kept.mark(true); };
    let rows: Rows | undefined;
    try { rows = await readFirst(db.sql, life, (s, day) => { page.look(nothingYet(start, s), day); at('look'); }, breath); at('read'); } catch { rows = undefined; /* said below, if the records cannot be read at all */ }
    try { host = createEngine({ ...life, ...(way ? { joins: way } : {}), sql: db.sql, rows: () => { const r = rows; rows = undefined; return r; }, about, saved, wipe: () => new Promise<boolean>((gone) => { wipe = gone; letGo?.(); }) }); }
    catch (e) { db.close(); page.say(nothingYet(start, { trouble: e instanceof Newer ? 'newer' : 'unreadable' })); throw e; }
    want = false; page.attach(host); at('engine'); between.postMessage('have');
    await new Promise<void>((done) => { letGo = done; if (asked || wipe) done(); });
    letGo = undefined; asked = false; page.detach(); host.stop(); await host.idle(); host = undefined;
    // The note that there were records goes first: a stop after it leaves nothing that looks like a loss.
    if (wipe) {
      const gone = wipe; wipe = undefined; want = true;
      // One part that will not go must not keep the others. Without its key the file cannot be opened, so either of the two is enough. On the phone the shell empties the rest.
      const went = async (part: () => unknown) => { try { await part(); return true; } catch { return false; } };
      await went(() => kept.mark(false)); const file = await went(() => { db.erase(); }), key = await went(() => kept.clear());
      // "Gone" is said when it is gone. Whoever closes the window after reading it leaves nothing behind.
      gone(file || key || !!start.key); kept = await beside(start.key); if (way && joins && !joins.keeps) way.seeds = kept.seeds as Joins['seeds'];
    } else { db.close(); page.say(nothingYet(start, { trouble: 'elsewhere' })); }
  };
  // The tab in front asks; the one that has the records lets go. A tab that was waiting longer may get them first, and is then asked in turn.
  between.onmessage = (e) => { if (e.data === 'please') { asked = !!host; letGo?.(); } else if (want && !host) between.postMessage('please'); };
  between.postMessage('please');
  for (;;) await navigator.locks.request(LOCK, hold);
}
// No origin to ask for: only the page that started this thread holds the other end, and it can start none but our own (trusted.ts).
port.addEventListener('message', (e) => {
  const m = e.data as Ask;
  if (m.k === 'open') void run(m.with).catch(() => { /* the page has been told what is wrong, and nothing on disk was touched */ });
  if (m.k === 'front') { if (host) { host.tick(); void host.wake(); } else { want = true; between.postMessage('please'); } }
  if (m.k === 'away') void host?.wake();
});
// A phone comes out of a tunnel: send, take in, and read what waits, without waiting for the next minute.
addEventListener('online', () => { void host?.wake(); });
