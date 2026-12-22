// The encrypted database in a browser: one file in the origin's private storage, held by one tab at a time.
// Three rules, each learned from a way to lose a life (docs/research/r1.md):
// 1. The store is opened in one place, here, with the two options that stop the library from deleting it when a start fails.
// 2. It is only opened while holding the lock. Two workers on one store would each believe their own copy.
// 3. If this device had records and they are not here, say so. An empty store is never shown as a new beginning.
import type { Database, Pool, PoolOptions, Prepared, Sqlite } from '../vendor/sqlite3.mjs';
import type { Sql } from './sql.ts';

/** By default the library removes the whole store when a start fails, for example because a closing tab has not let go yet. Never leave these out. */
export const POOL: PoolOptions = { name: 'vault', initialCapacity: 6, preserveOnInitFailure: true, forceReinitIfPreviouslyFailed: true };
const FILE = '/vault.db', SQLITE_NOTADB = 26;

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

export interface Opened { sql: Sql; close(): void; erase(): void }
export class Vault {
  private pool: Pool | undefined; private readonly lib: Sqlite;
  constructor(lib: Sqlite) { this.lib = lib; }

  /** After a reload the old page may hold the files for a moment longer, so a failed start is tried again for some seconds before it is believed. */
  async open(key: Uint8Array, o: { seconds?: number; wait?: (ms: number) => Promise<void> } = {}): Promise<Opened> {
    const wait = o.wait ?? ((ms: number) => new Promise<void>((r) => { setTimeout(r, ms); }));
    for (let left = (o.seconds ?? 8) * 20; ; left--) try { return await this.once(key); } catch (e) { if (e instanceof Unreadable || left <= 0) throw e; await wait(50); }
  }
  private async once(key: Uint8Array): Promise<Opened> {
    if (!this.pool) { const pool = await this.lib.installOpfsSAHPoolVfs(POOL); this.lib.capi.sqlite3mc_vfs_create(POOL.name, 0); this.pool = pool; } else if (this.pool.isPaused()) await this.pool.unpauseVfs();
    const pool = this.pool;
    let db: Database | undefined;
    try {
      db = new this.lib.oo1.DB({ filename: FILE, flags: 'c', vfs: `multipleciphers-${POOL.name}` });
      db.exec("PRAGMA cipher = 'chacha20'"); db.exec(`PRAGMA key = 'raw:hex:${Array.from(key, (b) => b.toString(16).padStart(2, '0')).join('')}'`);
      db.exec('PRAGMA journal_mode = TRUNCATE; PRAGMA synchronous = NORMAL'); db.selectValue('SELECT count(*) FROM sqlite_master');
    } catch (e) { db?.close(); if ((e as { resultCode?: number }).resultCode === SQLITE_NOTADB) throw new Unreadable(); throw e; }
    const open = db, close = () => { open.close(); pool.pauseVfs(); };
    return { sql: sqlOver(open), close, erase() { open.close(); pool.unlink(FILE); pool.pauseVfs(); } };
  }
}

/** What this browser keeps beside the store: the key that locks it, and that it once held records. A small database of its own, because the store cannot hold its own key. */
/** `seeds`: this device's own keys to the vault, each locked by a key that script can use and cannot read. They stay in the worker, and go with the store. */
export interface Beside { key: Uint8Array; had: boolean; seeds: { load(which: 'vault' | 'sealed'): Promise<Uint8Array<ArrayBuffer> | null>; save(which: 'vault' | 'sealed', seed: Uint8Array): Promise<void>; drop(which: 'sealed'): Promise<void> }; mark(had: boolean): Promise<void>; clear(): Promise<void> }
interface Locked { by: CryptoKey; iv: Uint8Array<ArrayBuffer>; box: ArrayBuffer }
const settle = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => { ok(r.result); }; r.onerror = () => { no(r.error ?? new Error('idb')); }; });
export async function beside(given?: Uint8Array): Promise<Beside> {
  const opening = indexedDB.open('vidura', 1); opening.onupgradeneeded = () => { opening.result.createObjectStore('beside'); };
  const db = await settle(opening), get = <T>(k: string) => settle(db.transaction('beside').objectStore('beside').get(k)) as Promise<T | undefined>;
  const put = (all: Record<string, unknown>) => new Promise<void>((ok, no) => { const t = db.transaction('beside', 'readwrite', { durability: 'strict' }); for (const [k, v] of Object.entries(all)) t.objectStore('beside').put(v, k); t.oncomplete = () => { ok(); }; t.onabort = () => { no(t.error ?? new Error('idb')); }; });
  const lock = async (raw: Uint8Array): Promise<Locked> => { const by = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']), iv = crypto.getRandomValues(new Uint8Array(12)); return { by, iv, box: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, by, new Uint8Array(raw)) }; };
  const unlock = async (x: Locked) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: x.iv }, x.by, x.box));
  const had = get('had').then((x) => !!x); had.catch(() => { /* it is waited for below, and fails there */ });      // asked for beside the key, not after it
  let key = given;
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
  return { key, seeds, had: await had, mark: (had) => put({ had }), clear: () => new Promise((ok, no) => { const t = db.transaction('beside', 'readwrite'); t.objectStore('beside').clear(); t.oncomplete = () => { ok(); }; t.onabort = () => { no(t.error ?? new Error('idb')); }; }) };
}

/** Does this window have private storage at all? A private window in Safari and Firefox does not. */
export const hasStorage = async (): Promise<boolean> => { try { await navigator.storage.getDirectory(); return true; } catch { return false; } };
