// What the page imports: an Engine whose work happens in a worker.
import type { Engine } from './api.ts';
import { faultIn } from './fault.ts';
import { type Ask, CHANNEL, connect, nothingYet, type Port, type Shell, type Start, type Tell, WINDOWS, type Word } from './wire.ts';

export { own, ownLock } from './own-lock.ts';
export type { Start } from './wire.ts';
/** Has this browser held records before? Read from what lies beside them (`browser.ts`), without the worker. "Forget everything" takes that word away too. */
export const heldBefore = () => new Promise<boolean>((yes) => {
  const no = () => { yes(false); };
  try {
    const r = indexedDB.open('vidura', 1); r.onerror = no; r.onupgradeneeded = () => { r.transaction!.abort(); };      // nothing is made here only by looking
    r.onsuccess = () => { const db = r.result, had = db.transaction('beside').objectStore('beside').get('had'); had.onsuccess = () => { db.close(); yes(!!had.result); }; had.onerror = () => { db.close(); no(); }; };
  } catch { no(); }
});
/** What the page does when everything is forgotten, here or in another window. `letGo`: put away nothing more, and drop what is held in memory and beside the records. `gone`: no window holds anything any more, and `line` says so. `back`: this browser would not let go of the records, so all goes on as before. */
export interface Forgetting { letGo(): Promise<unknown>; gone(line: string): void; back(): void }

/**
 * Start the engine in its worker (`src/worker.ts`). `make` creates the Worker, because only the page knows its address and its policy for scripts.
 * `shell`: the phone's own place for keys, which only the page can reach. A browser has none, and its worker keeps them out of the page's sight.
 * `app`: left out where the records are not a person's own, as in the demo. Such a window takes no part in the others' forgetting.
 * `mistake`: is told the kind and the place of each mistake of ours that the worker met. It never holds a record's words.
 * Nothing else is needed from the page. Three things are done for it here:
 * - The worker ends when the page is left, and a new one starts if the page comes back with the Back button. Safari keeps the files of a page that was
 *   left by a link in its hold, and the next page could not open them, however long it tried (docs/research/r1.md).
 * - The tab a person looks at is the one that holds the records, so the worker is told when the page comes to the front.
 * - When one window forgets everything, every other lets go: its worker ends at once, so it can neither write nor start anything with what it knew,
 *   and it shows the end only when all of them have let go. Whoever was closed or asleep meanwhile finds out from the life that is there (`Start.life`).
 */
export function openEngine(make: () => Worker, given: Start, shell?: Shell, app?: Forgetting, mistake: (what: string) => void = () => {}): Engine {
  // The bundler's address counts from the page, and the worker lives elsewhere.
  const start: Start = { ...given, ...(given.papers ? { papers: new URL(given.papers, location.href).href } : {}), id: crypto.randomUUID() };
  /** The windows of one browser compare these, so they come from one clock, the page's, and not from when a worker got round to it. */
  const moment = () => performance.timeOrigin + performance.now(); let looked = document.visibilityState === 'visible' ? moment() : 0;
  let worker: Worker | undefined, life: string | undefined, leave = () => {}, going: { line: string; mine: boolean } | undefined, over = false, patience = given.patience, again = false, done: Promise<unknown> | undefined;
  const begin = () => {
    const w = make(); w.addEventListener('error', (e) => { const what = faultIn(e); if (what) mistake(what); if (w === worker) engine.broken(nothingYet(start, { trouble: 'broken' })); });
    w.addEventListener('message', ({ data: m }: MessageEvent<Tell>) => {
      if (m.k === 'mistake') mistake(m.what);
      if (w !== worker || over) return;
      // The records of before are still there, so nothing was forgotten after all: begin again with them.
      if (m.k === 'life') {
        if (going && !going.mine) { location.reload(); return; }
        if (going && m.life === life) { going = undefined; done = undefined; app?.back(); stay(); }
        life = m.life;
      }
      if (m.k === 'silent' && !going) { again = true; patience = Math.min((patience ?? 10_000) * 2, 300_000); end(); worker = begin(); engine.move(worker as unknown as Port, m.untouched); }
      if (m.k === 'gone') void letGo(m.line, false).then(() => { gone(m.line); });
    });
    w.postMessage({ k: 'open', with: { ...start, looked, ...(patience === undefined ? {} : { patience }), ...(again ? { again: true as const } : {}), ...(life === undefined ? {} : { life }) } } satisfies Ask); return w;
  };
  worker = begin(); const engine = connect(worker as unknown as Port, shell), end = () => { worker?.terminate(); worker = undefined; };
  /** This window's share of the lock. It goes with the page, however that ends. */
  const stay = () => { let here = true, free = () => {}; leave = () => { here = false; free(); }; void navigator.locks.request(WINDOWS, { mode: 'shared' }, () => (here ? new Promise<void>((r) => { free = r; }) : undefined)); };
  /** `mine`: this window's own worker does the wiping, so that one goes on. */
  const letGo = (line: string, mine: boolean) => {
    if (going) { going.mine ||= mine; return done!; }
    going = { line, mine }; if (!mine) { end(); engine.end(nothingYet(start, { trouble: 'forgetting' })); }
    done = Promise.resolve(app?.letGo()).catch(() => {}).then(() => { leave(); }); return done;
  };
  const gone = (line: string) => { if (over) return; over = true; if (!going?.mine) end(); app?.gone(going?.line ?? line); };
  /** The window that asked may be closed before it is done. When its lock is free and nobody has said the end, a worker of ours looks how it ended, and finishes it. */
  const look = async () => { await navigator.locks.request(WINDOWS, { mode: 'shared' }, () => {}); await new Promise((r) => { setTimeout(r, 300); }); if (!over && !worker) worker = begin(); };
  if (app) {
    stay();
    new BroadcastChannel(CHANNEL).onmessage = ({ data: m }: MessageEvent<Word>) => {
      if (typeof m === 'string' || over) return;
      if (m.is === 'forget') { const mine = m.by === start.id, was = !!going; life ??= m.life; void letGo(m.line, mine).then(() => { if (!mine && !was) void look(); }); }
      if (m.is === 'held' && going && !going.mine) engine.end(nothingYet(start, { trouble: 'held' }));
      if (m.is === 'gone' && going) void done!.then(() => { gone(m.line); });
    };
  }
  addEventListener('pagehide', () => { leave(); end(); if (going) going.mine = false; if (!going) engine.move(undefined); });
  addEventListener('pageshow', () => { if (worker || over) return; if (app && !going) stay(); worker = begin(); if (!going) engine.move(worker as unknown as Port); });
  // A phone puts a page to sleep soon after it is covered. What was just said is sent before that, and not when it wakes.
  const front = () => { const seen = document.visibilityState === 'visible'; if (seen) looked = moment(); worker?.postMessage((seen ? { k: 'front', at: looked } : { k: 'away' }) satisfies Ask); };
  document.addEventListener('visibilitychange', front); addEventListener('focus', front);
  return engine;
}
