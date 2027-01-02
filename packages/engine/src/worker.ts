// The engine's own thread. It holds the lock, the open database and the records, and answers the page through messages.
import { wallAt } from '@vidura/core';
import init from '../vendor/sqlite3.mjs';
import type { Status } from './api.ts';
import { type Beside, beside, hasStorage, type Opened, program, Unreadable, Vault } from './browser.ts';
import { faultOf } from './fault.ts';
import { createEngine, type Host, type Joins } from './host.ts';
import { everyMinute } from './minute.ts';
import { posted } from './post.ts';
import { readFirst } from './look-first.ts';
import { L } from './lines.ts';
import { patient } from './patience.ts';
import { Newer, type Rows } from './saved.ts';
import type { Place } from './views/types.ts';
import { type Ask, CHANNEL, nothingYet, type Port, serve, type Start, type Tell, WINDOWS, type Word } from './wire.ts';

const LOCK = 'vidura-db', PATIENCE = 10_000, port = self as unknown as Port, page = serve(port), between = new BroadcastChannel(CHANNEL), random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
/** Lets the messages in that came meanwhile. A timer would wait four milliseconds each time. */
const breath = () => new Promise<void>((go) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); go(); }; c.port2.postMessage(0); });
/** How far the opening is. Only `npm run speed` looks, from outside. */
const at = (what: string) => { performance.mark(what); };
/** looked: when somebody last looked at this window. The records belong where that was last. theirs: the same of the window whose word comes next; undefined: it is of a version that does not say. wipe: everything is to be forgotten before the next start, and whoever asked waits for the answer. */
/** over: everything is forgotten, and this window shows the end. It holds nothing and asks for nothing, or it would take the records from a window that begins afresh. */
let host: Host | undefined, letGo: (() => void) | undefined, asked = false, looked = 0, theirs: number | undefined, over = false, wipe: { line: string; gone(yes: boolean): void } | undefined;
const tell = (m: Tell) => port.postMessage(m), others = (m: Word) => between.postMessage(m),
  /** A window that has ended asks for nothing any more. */
  word = (m: 'please' | 'have') => { if (over) return; others({ is: 'looked', at: looked }); others(m); };
/** One part that will not go must not keep the others. */
const went = async (part: () => unknown) => { try { await part(); return true; } catch { return false; } };

/** SQLite as the page made it ready, or nothing when it could not. */
let give: (m: WebAssembly.Module | undefined) => void; const made = new Promise<WebAssembly.Module | undefined>((yes) => { give = yes; });

/** Each step to a file of the store is a question of its own, so that many slow ones are not one that is lost. The library asks them, and tells nobody. */
function watchFiles(asked: <T>(p: Promise<T>) => Promise<T>): void {
  const watched = <K extends string>(on: { prototype: Record<K, (...a: never[]) => Promise<unknown>> } | undefined, ...names: K[]) => { for (const n of names) { const was = on?.prototype[n]; if (was) on.prototype[n] = function (this: unknown, ...a: never[]) { return asked(was.apply(this, a)); }; } };
  const all = globalThis as unknown as Record<string, { prototype: Record<string, (...a: never[]) => Promise<unknown>> } | undefined>;
  watched(all.FileSystemDirectoryHandle, 'getDirectoryHandle', 'getFileHandle'); watched(all.FileSystemFileHandle, 'createSyncAccessHandle');
}
async function run(start: Start): Promise<void> {
  const zoneHere = () => new Intl.DateTimeFormat().resolvedOptions().timeZone, began = zoneHere(), zoneNow = () => { const z = zoneHere(); return z && z !== began ? z : start.zone; };   // the page's own zone until this phone's changes
  const { papers } = start, life = { ...(start.mail ? { mail: {} } : {}), ...(start.files ? { files: true } : {}), ...(papers ? { papers: { thread: () => ({ at: papers }) } } : {}), clock: Date.now, open: () => performance.now(), random, ...(start.made ? { made: start.made } : {}), ...(start.shelves ? { shelves: true } : {}), ...(start.labs ? { labs: start.labs } : {}), ...(start.someDays ? { someDays: start.someDays } : {}), ...(start.names ? { names: start.names } : {}), zone: start.zone, zoneNow, locale: start.locale, place: (): Place => ({ kind: start.key ? 'phone' : 'web', ...(start.own ? { own: start.own } : {}) }) };
  everyMinute(() => host?.tick());
  // The other ways of storing files start threads of their own and need headers that this page does not send.
  (globalThis as { sqlite3ApiConfig?: unknown }).sqlite3ApiConfig = { disable: { vfs: { opfs: true, 'opfs-wl': true, kvvfs: true } }, warn() {}, error() {}, log() {}, debug() {} };
  // Made ready by the page while this thread read its own code (`Start.sqlite`), or fetched here.
  const from = new URL('../vendor/sqlite3.wasm', import.meta.url).href, store = start.sqlite ? made.then((m) => m ?? program(from)) : program(from), sqlite = Promise.all([init({ print() {}, printErr() {}, instantiateWasm(imports, done) { void store.then(async (m) => { done(await WebAssembly.instantiate(m, imports), m); }).catch(() => { /* said by `sqlite` */ }); } }), store]).then(([lib]) => lib);
  sqlite.catch(() => { /* it is waited for below, and fails there */ });
  /** A browser may leave a question about its own store without an answer, for ever. A new thread that asks again may get one, so the client begins again with a new one, and that one waits twice as long (patience.ts). */
  let ever = false; const silence = () => { page.say(nothingYet(start, { trouble: 'silent' })); }, watch = patient({ patience: start.patience ?? PATIENCE, now: () => performance.now(), query: () => navigator.locks.query(), every: (ms, f) => { const t = setInterval(f, ms); return () => { clearInterval(t); }; }, waiting: silence, lost: () => { tell({ k: 'silent', untouched: !ever }); } });
  watchFiles(watch.asked);
  // For the second thread it is said soon, but not at once: for a moment it would only frighten.
  const saying = start.again ? setTimeout(silence, 2000) : undefined;
  const keeps = watch.asked(hasStorage()); let vault: Vault | undefined, knew = start.life, way: Joins | undefined;
  /** The disk went away under the engine, and this window is about to open the records again. `last`: when that was, `whole`: they are read at once from now on. */
  let lost = false, last = -Infinity, whole = false, slow: ReturnType<typeof setTimeout> | undefined;
  /** Not said of a moment that nobody notices. The pages stand meanwhile as they were drawn, and what is asked waits. */
  const back = () => { clearTimeout(slow); slow = undefined; clearTimeout(saying); };
  /** The first day is on its way to the page. What only a sentence or another page needs is fetched now, bit by bit, also in a private window, where no file is kept: whoever loses the connection a minute later can open Notes all the same. What is asked for before that fetches for itself what it needs. */
  const comesAhead = (shown = () => {}) => { setTimeout(() => { shown(); void host?.ready(breath).catch(() => { /* the sentence that needs it fetches it again, and says so if it does not come */ }); }, 500); };

  // On the phone the shell keeps the seeds, in the hardware. In a browser they stay here, where no script of the page can read them.
  const { joins } = start, seedsOf = (k: Beside) => (joins?.keeps ? page.shell : k.seeds) as Joins['seeds'], roads: Omit<Joins, 'seeds'> | undefined = joins && {
    base: joins.base, host: joins.host, name: joins.name, transport: async () => (await import('@vidura/sync')).httpTransport(joins.base),
    reaches: () => navigator.onLine, post: (body, signal) => posted(`${joins.base}/v1/ask`, body, signal),
    async send(to, body) { const r = await fetch(`${joins.base}/v1/${to}`, { method: 'POST', body, headers: { 'content-type': 'application/json' }, cache: 'no-store', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error('no answer'); return r.json(); },
  };
  /** Everything goes, in every window, while nobody else can hold the records. `kept`: what lies beside them. false: this browser let go of nothing. */
  const wiping = async (kept: Beside, line: string): Promise<boolean> => {
    // First the key goes, and that this was asked for is written down. A stop at any moment after it leaves work for whoever comes next, and no store that nobody can open.
    const key = await went(() => kept.forget(line)); if (!key) await went(() => kept.mark(false));      // so that an empty store is not called a loss
    // Asked for before the others are told, so nobody who comes later gets a share before this is over.
    let free = () => {}; const alone = new Promise<void>((yes) => { void navigator.locks.request(WINDOWS, () => { yes(); return new Promise<void>((r) => { free = r; }); }); });
    await navigator.locks.query(); others({ is: 'forget', by: start.id ?? '', life: kept.life, line });
    const files = await went(async () => { vault ??= new Vault(await sqlite); await vault.empty(); });
    const slow = setTimeout(() => { page.say(nothingYet(start, { trouble: 'held' })); others({ is: 'held' }); }, 6000);
    await alone; clearTimeout(slow);
    if (files) await went(() => kept.forgotten());
    // Without its key a file cannot be opened, so either of the two is enough. On the phone the shell empties the rest.
    const gone = files || key || !!start.key; if (gone) over = true; page.drop(gone);
    if (gone) others({ is: 'gone', line });
    free(); return gone;
  };
  /** Hold the records for as long as nobody else asks for them. Then wait for our next turn. `alone`: this window keeps nothing. `over`: what it held was forgotten, and it begins nothing by itself. */
  const hold = async (): Promise<'next' | 'alone' | 'over'> => {
    let kept: Beside; const near = watch.asked(beside(start.key, knew)); near.catch(() => { /* it is waited for below, and fails there */ });
    try { if (!await keeps) return 'alone'; kept = await near; } catch { if (!vault) return 'alone'; back(); page.say(nothingYet(start, { trouble: lost ? 'broken' : 'elsewhere' })); await new Promise((r) => { setTimeout(r, 3000); }); return 'next'; }
    try {
      if (!kept.over) return await held(kept);
      const line = kept.over.unfinished; if (line === undefined) { tell({ k: 'gone', line: L.allForgotten('web', false) }); return 'over'; }
      back(); page.say(nothingYet(start, { trouble: 'forgetting' })); if (await wiping(kept, line)) return 'over';
      await new Promise((r) => { setTimeout(r, 3000); }); return 'next';
    } finally { kept.close(); }
  };
  const held = async (kept: Beside): Promise<'next' | 'over'> => {
    let db: Opened; knew = kept.life; tell({ k: 'life', life: knew }); way = roads && { ...roads, seeds: seedsOf(kept) };
    if (!vault) { vault = new Vault(await sqlite.catch((e: unknown) => { back(); page.say(nothingYet(start, { trouble: 'broken' })); throw e; })); at('sqlite'); }
    try { db = await vault.open(kept.key); } catch (e) {
      if (e instanceof Unreadable) { back(); page.say(nothingYet(start, { trouble: 'unreadable' })); throw e; }
      back(); page.say(nothingYet(start, { trouble: lost ? 'broken' : 'elsewhere' })); await new Promise((r) => { setTimeout(r, 3000); }); return 'next';      // never an empty store instead: try again
    }
    back(); at('file'); const { had } = kept; let marked = had;
    const about = (): Partial<Status> => ((had || db.beside) && host && !host.store.recs.size && !host.store.forgotten.size ? { trouble: db.beside ? 'unreadable' : 'lost', first: false } : {});
    const saved = () => { if (marked) return; marked = true; void kept.mark(true); };
    let rows: Rows | undefined;
    try { rows = await readFirst(db.sql, life, (s, day) => { page.look(nothingYet(start, s), day); at('look'); }, breath, whole); at('read'); } catch { rows = undefined; /* said below, if the records cannot be read at all */ }
    let shown = () => {}; const day = new Promise<void>((yes) => { shown = yes; });
    lost = false; try { host = createEngine({ ...life, shown: day, ...(way ? { joins: way } : {}), sql: db.sql, rows: () => { const r = rows; rows = undefined; return r; }, about, saved, lost: (why) => { lost = true; whole ||= why === 'old'; letGo?.(); }, wipe: (line) => new Promise<boolean>((gone) => { wipe = { line, gone }; letGo?.(); }) }); }
    catch (e) { try { db.close(); } catch { /* the words below are said all the same */ } page.say(nothingYet(start, { trouble: e instanceof Newer ? 'newer' : 'unreadable' })); throw e; }
    ever = true; page.attach(host); at('engine'); word('have');
    comesAhead(shown);
    await new Promise<void>((done) => { letGo = done; if (asked || wipe || lost) done(); });
    if (lost && !wipe) slow = setTimeout(() => { page.say(nothingYet(start, { trouble: 'broken' })); }, 1500);
    letGo = undefined; asked = false; page.detach(); host.stop(); shown();
    // One that is lost writes nothing any more, so nobody waits for what it still asks of a model. The sentence is sent again.
    if (!lost) await host.idle(); host = undefined;
    // A disk that answers nothing may not answer to this either. Then it is opened again all the same.
    try { db.close(); } catch (e) { if (!lost) throw e; }
    // "Gone" is said when it is gone. Whoever closes the window after reading it leaves nothing behind.
    if (wipe) { const { line, gone } = wipe; wipe = undefined; const yes = await wiping(kept, line); gone(yes); if (yes) return 'over'; }
    else if (!lost) page.say(nothingYet(start, { trouble: 'elsewhere' }));
    // A second time within a minute: not at once again.
    else { const now = performance.now(); if (now - last < 60_000) await new Promise((r) => { setTimeout(r, 3000); }); last = now; }
    return 'next';
  };
  // A window asks, and the one that has the records lets go if the other was looked at later. If not, it says that it has them. A tab that was waiting longer may get them first, and is then asked in turn.
  between.onmessage = ({ data }: MessageEvent<Word>) => {
    if (typeof data !== 'string') { if (data.is === 'looked') theirs = data.at; return; }
    const newer = theirs === undefined || theirs > looked; theirs = undefined;
    if (data === 'please') { if (newer) { asked = !!host; letGo?.(); } else if (host) word('have'); }
    else if (data === 'have' && !host) { back(); if (newer && !over) { back(); page.say(nothingYet(start, { trouble: 'elsewhere' })); } else word('please'); }
  };
  looked = start.looked ?? 0; word('please');
  const turn = () => { const given = watch.lock(LOCK); return navigator.locks.request(LOCK, () => { given(); return hold(); }); };
  let first: ReturnType<typeof turn> | undefined = turn();
  // The first question about a zone makes the browser fetch what it knows of zones, a good part of a tenth of a second on a slow phone. The thread has nothing to do now, and the first day needs it.
  try { wallAt(0, start.zone); } catch { /* a zone it does not know is met where it matters */ }
  for (;;) {
    const end = await (first ?? turn()); first = undefined;
    if (end === 'over') return;
    // A private window keeps nothing after it closes. It works, and says so.
    if (end === 'alone') { back(); host = createEngine({ ...life, place: () => ({ ...life.place(), forgets: true }), about: () => ({ forgets: true }) }); page.attach(host); comesAhead(); return; }
  }
}
// No origin to ask for: only the page that started this thread holds the other end, and it can start none but our own (trusted.ts).
port.addEventListener('message', (e) => {
  const m = e.data as Ask;
  if (m.k === 'sqlite') give(m.module);
  if (m.k === 'open') void run(m.with).catch((e: unknown) => { if (!(e instanceof Unreadable || e instanceof Newer)) tell({ k: 'mistake', what: faultOf(e) }); /* the page has been told what is wrong, and nothing on disk was touched */ });
  if (m.k === 'front') { looked = m.at; if (host) { host.tick(); void host.wake(); } else word('please'); }
  if (m.k === 'away') void host?.wake();
  // Somebody spoke while the records are still being read. The rules are fetched meanwhile, and not only when the records stand. If they do not come, the engine asks again.
  if (m.k === 'say' && !host) void import('./reading.ts').catch(() => {});
});
// A phone comes out of a tunnel: send, take in, and read what waits, without waiting for the next minute.
addEventListener('online', () => { void host?.wake(); });
