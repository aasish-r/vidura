// The encrypted database in a browser: one file in the origin's private storage, held by one tab at a time.
// Four rules, each learned from a way to lose a life (docs/research/r1.md):
// 1. The store is opened in one place, here, with the two options that stop the library from deleting it when a start fails.
// 2. It is only opened while holding the lock. Two workers on one store would each believe their own copy.
// 3. The key is read, and made, only while holding that lock, and again at each turn: another window may have forgotten everything meanwhile.
// 4. If this device had records and they are not here, say so. An empty store is never shown as a new beginning.
import type { Database, Pool, PoolOptions, Prepared, Sqlite } from '../vendor/sqlite3.mjs';
import type { Sql } from './sql.ts';

/** By default the library removes the whole store when a start fails, for example because a closing tab has not let go yet. Never leave these out. */
export const POOL: PoolOptions = { name: 'vault', initialCapacity: 6, preserveOnInitFailure: true, forceReinitIfPreviouslyFailed: true };
/** A file that will not open is left as it is and tried again at each start. Records that come back meanwhile stand in the next one. */
const fileOf = (n: number) => (n === 1 ? '/vault.db' : `/vault-${n}.db`), MOST = 9, SQLITE_NOTADB = 26;

/** The file is there and this key does not open it. It is left as it is. */
export class Unreadable extends Error { override name = 'Unreadable'; }

export function sqlOver(db: Database): Sql {
  const ready = new Map<string, Prepared>();                                  // a change repeats a handful of statements many times
  return {
    all: <T>(sql: string, args?: unknown[]) => db.exec({ sql, ...(args?.length ? { bind: args } : {}), rowMode: 'object', returnValue: 'resultRows' }) as T[],
    run: (sql, args) => { db.exec({ sql, ...(args?.length ? { bind: args } : {}) }); },
    transaction(statements) {
      db.exec('BEGIN IMMEDIATE');
      try {
        for (const { sql, args } of statements) { if (!args) { db.exec(sql); continue; } let p = ready.get(sql); if (!p) { p = db.prepare(sql); ready.set(sql, p); } p.bind(args).stepReset(); }
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; } finally { for (const p of ready.values()) p.finalize(); ready.clear(); }
    },
  };
}

/** `beside`: there is a file that this key does not open, and these are records beside it. */
export interface Opened { sql: Sql; close(): void; beside: boolean }
export class Vault {
  private pool: Pool | undefined; private readonly lib: Sqlite;
  constructor(lib: Sqlite) { this.lib = lib; }

  /** After a reload the old page may hold the files for a moment longer, so a failed start is tried again for some seconds before it is believed. */
  async open(key: Uint8Array, o: { seconds?: number; wait?: (ms: number) => Promise<void> } = {}): Promise<Opened> {
    const wait = o.wait ?? ((ms: number) => new Promise<void>((r) => { setTimeout(r, ms); }));
    for (let left = (o.seconds ?? 8) * 20; ; left--) try { return await this.once(key); } catch (e) { if (e instanceof Unreadable || left <= 0) throw e; await wait(50); }
  }
  /** Removes every file of the store, whether a key opens it or not. Only for a wiping that somebody asked for, and only while holding the lock. */
  async empty(): Promise<void> {
    for (let left = 100; ; left--) try { const pool = await this.files(); await pool.wipeFiles(); const still = pool.getFileNames().length; pool.pauseVfs(); if (still) throw new Error('still there'); return; } catch (e) { if (left <= 0) throw e; await new Promise((r) => { setTimeout(r, 50); }); }
  }
  private async files(): Promise<Pool> {
    if (!this.pool) { const pool = await this.lib.installOpfsSAHPoolVfs(POOL); this.lib.capi.sqlite3mc_vfs_create(POOL.name, 0); this.pool = pool; } else if (this.pool.isPaused()) await this.pool.unpauseVfs();
    // The library lays out its places only where there is none. A first start that ended after one of them would leave the records without room for their journal, for good.
    await this.pool.reserveMinimumCapacity(POOL.initialCapacity!);
    return this.pool;
  }
  private async once(key: Uint8Array): Promise<Opened> {
    const pool = await this.files();
    for (let n = 1; n <= MOST; n++) { if (n > 1) await pool.reserveMinimumCapacity(2 * n + 2); try { return this.one(pool, fileOf(n), key); } catch (e) { if (!(e instanceof Unreadable)) throw e; } }
    pool.pauseVfs(); throw new Unreadable();
  }
  private one(pool: Pool, file: string, key: Uint8Array): Opened {
    let db: Database | undefined;
    try {
      db = new this.lib.oo1.DB({ filename: file, flags: 'c', vfs: `multipleciphers-${POOL.name}` });
      db.exec("PRAGMA cipher = 'chacha20'"); db.exec(`PRAGMA key = 'raw:hex:${Array.from(key, (b) => b.toString(16).padStart(2, '0')).join('')}'`);
      db.exec('PRAGMA journal_mode = TRUNCATE; PRAGMA synchronous = NORMAL'); db.selectValue('SELECT count(*) FROM sqlite_master');
    } catch (e) { db?.close(); if ((e as { resultCode?: number }).resultCode === SQLITE_NOTADB) throw new Unreadable(); throw e; }
    const open = db, close = () => { try { open.close(); } finally { pool.pauseVfs(); } };
    return { sql: sqlOver(open), close, beside: file !== fileOf(1) };
  }
}

/** What this browser keeps beside the store: the key that locks it, and that it once held records. A small database of its own, because the store cannot hold its own key. */
/** `seeds`: this device's own keys to the vault, each locked by a key that script can use and cannot read. They stay in the worker, and go with the store. */
/** `life`: which records these are. It is made with the key and goes with it, so a window can tell whether what it held is still what is here.
 *  `over`: nothing was read or made, because the records are being forgotten (`unfinished`: with the words for the end) or are not the ones this window held. */
export interface Beside { key: Uint8Array; life: string; over?: { unfinished?: string }; had: boolean; seeds: { load(which: 'vault' | 'sealed'): Promise<Uint8Array<ArrayBuffer> | null>; save(which: 'vault' | 'sealed', seed: Uint8Array): Promise<void>; drop(which: 'sealed'): Promise<void> }; mark(had: boolean): Promise<void>; close(): void;
  /** The key and all that lies with it go, and in their place stands that a wiping was asked for. It stays until `forgotten`, so whoever comes next finishes it. */
  forget(line: string): Promise<void>; forgotten(): Promise<void> }
interface Locked { by: CryptoKey; iv: Uint8Array<ArrayBuffer>; box: ArrayBuffer }
const settle = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => { ok(r.result); }; r.onerror = () => { no(r.error ?? new Error('idb')); }; });
/** Only while holding the lock. `knew`: the life this window held before. */
export async function beside(given?: Uint8Array, knew?: string): Promise<Beside> {
  const opening = indexedDB.open('vidura', 1); opening.onupgradeneeded = () => { opening.result.createObjectStore('beside'); };
  const db = await settle(opening), get = <T>(k: string) => settle(db.transaction('beside').objectStore('beside').get(k)) as Promise<T | undefined>;
  const write = (work: (s: IDBObjectStore) => void) => new Promise<void>((ok, no) => { const t = db.transaction('beside', 'readwrite', { durability: 'strict' }); work(t.objectStore('beside')); t.oncomplete = () => { ok(); }; t.onabort = () => { no(t.error ?? new Error('idb')); }; });
  const put = (all: Record<string, unknown>) => write((s) => { for (const [k, v] of Object.entries(all)) s.put(v, k); });
  const lock = async (raw: Uint8Array): Promise<Locked> => { const by = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']), iv = crypto.getRandomValues(new Uint8Array(12)); return { by, iv, box: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, by, new Uint8Array(raw)) }; };
  const unlock = async (x: Locked) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: x.iv }, x.by, x.box));
  const had = get('had').then((x) => !!x); had.catch(() => { /* it is waited for below, and fails there */ });      // asked for beside the key, not after it
  const [was, unfinished] = await Promise.all([get<string>('life'), get<string>('forgetting')]);
  const over = unfinished !== undefined ? { unfinished } : knew !== undefined && was !== knew ? {} : undefined, life = was ?? crypto.randomUUID();
  let key = over ? new Uint8Array() : given;
  if (!over && was === undefined) await put({ life });
  if (!key) {
    // The key that locks the key never leaves the browser's own store: script can use it and cannot read it.
    const saved = await get<Locked>('key');
    if (saved) key = await unlock(saved);
    else { const raw = crypto.getRandomValues(new Uint8Array(32)); await put({ key: await lock(raw) }); key = raw; }
  }
  const seeds: Beside['seeds'] = {
    async load(which) { const x = await get<Locked | null>(`seed.${which}`); return x ? unlock(x) : null; },
    async save(which, seed) { await put({ [`seed.${which}`]: await lock(seed) }); },
    async drop(which) { await put({ [`seed.${which}`]: null }); },
  };
  return { key, life, ...(over ? { over } : {}), seeds, had: await had, close: () => { db.close(); }, mark: (had) => put({ had }), forget: (line) => write((s) => { s.clear(); s.put(line, 'forgetting'); }), forgotten: () => write((s) => { s.delete('forgetting'); }) };
}

/** The store's program. A line that breaks for a moment is met by asking again. The library's own way of fetching it neither tries twice nor ever says that it failed: whoever waited for it waited for good. */
export async function program(at: string, pauses = [500, 2000]): Promise<WebAssembly.Module> {
  for (const pause of [...pauses, undefined]) try { return await WebAssembly.compileStreaming(fetch(at, { credentials: 'same-origin' })); } catch (e) { if (pause === undefined) throw e; await new Promise((r) => { setTimeout(r, pause); }); }
  throw new Error('no program');
}

/** A little room, kept by a file that holds nothing: for the one line that has to be written also when the disk is full. Only while holding the lock. */
const ROOM = 'room', ROOMY = 1 << 19;
export const room = {
  /** false: there is no place for it now. What was there of it stays. */
  async keep(): Promise<boolean> {
    const file = await (await navigator.storage.getDirectory()).getFileHandle(ROOM, { create: true }), on = await file.createSyncAccessHandle();
    // Not zeros, because a disk may keep those for nothing.
    try { const some = crypto.getRandomValues(new Uint8Array(1 << 16)); for (let at = on.getSize(); at < ROOMY; at += some.length) if (on.write(some, { at }) < some.length) return false; on.flush(); return true; } catch { return false; } finally { on.close(); }
  },
  async give(): Promise<void> { await (await navigator.storage.getDirectory()).removeEntry(ROOM).catch((e: unknown) => { if ((e as Error).name !== 'NotFoundError') throw e; }); },
};

/** Does this window have private storage at all? A private window in Safari and Firefox does not. */
export const hasStorage = async (): Promise<boolean> => { try { await navigator.storage.getDirectory(); return true; } catch { return false; } };
