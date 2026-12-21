// Where sync keeps things on the device. The engine gives one of these. Everything is synchronous, because the database runs
// beside the core in the same worker, and because a write that can be interrupted half-way is the bug this avoids.
import type { Bytes } from '@vidura/crypto';
import { changeBytes, readChange, readRec, recBytes } from './format.ts';
import type { Change, Rec, Stamp } from './merge.ts';

/** A locked box the server has not acknowledged. The very same bytes are sent until it does. `last` is its newest stamp. */
export interface Sent { n: number; box: Bytes; last: Stamp }

/** One step, all or nothing. If it throws, nothing may have changed. Parts apply in the order they are listed here. */
export interface Write {
  /** Small things sync keeps for itself, by name. null takes one away. */
  slots?: Record<string, Bytes | null>;
  /** Records as they now are. */
  recs?: [id: string, rec: Rec][];
  /** Take this many off the front of `pending`, then add these at its end. */
  took?: number; pend?: Change[];
  /** Drop boxes up to and with this number, then add these. */
  done?: number; boxes?: Sent[];
  /** For the app only: the changes behind this write, mine and other devices', oldest first. A snapshot brings records without changes. */
  applied?: Change[];
  /** For the app only: this device had to take a new number, so these stamps of its own have new names. */
  renamed?: ReadonlyMap<Stamp, Stamp>;
}

export interface Store {
  slot(name: string): Bytes | undefined;
  rec(id: string): Rec | undefined;
  recs(): Iterable<[id: string, rec: Rec]>;
  /** Changes made here and not in a box yet, oldest first. */
  pending(limit?: number): Change[];
  boxes(limit?: number): Sent[];
  /** How many of both there are. */
  waiting(): number;
  write(w: Write): void;
}

/** For tests and the demo, and for a window that keeps nothing. */
export class MemoryStore implements Store {
  #slots = new Map<string, Bytes>(); #recs = new Map<string, Rec>(); #pending: Change[] = []; #boxes: Sent[] = [];
  slot(name: string): Bytes | undefined { return this.#slots.get(name); }
  rec(id: string): Rec | undefined { return this.#recs.get(id); }
  recs(): Iterable<[string, Rec]> { return this.#recs; }
  pending(limit?: number): Change[] { return this.#pending.slice(0, limit); }
  boxes(limit?: number): Sent[] { return this.#boxes.slice(0, limit); }
  waiting(): number { return this.#pending.length + this.#boxes.length; }
  write(w: Write): void {
    for (const [k, v] of Object.entries(w.slots ?? {})) if (v) this.#slots.set(k, v); else this.#slots.delete(k);
    for (const [id, r] of w.recs ?? []) this.#recs.set(id, r);
    this.#pending = [...this.#pending.slice(w.took ?? 0), ...(w.pend ?? [])];
    this.#boxes = [...this.#boxes.filter((b) => b.n > (w.done ?? 0)), ...(w.boxes ?? [])];
  }
  /** What a backup of this device would hold. */
  copy(): MemoryStore {
    const c = new MemoryStore();
    c.#slots = new Map(this.#slots); c.#recs = new Map(this.#recs); c.#pending = [...this.#pending]; c.#boxes = [...this.#boxes];
    return c;
  }
}

/** The part of the engine's database door that this needs. */
export interface Sql {
  all<T = Record<string, unknown>>(sql: string, args?: unknown[]): T[];
  transaction(statements: { sql: string; args?: unknown[] }[]): void;
}
export const SYNC_TABLES = [
  'CREATE TABLE IF NOT EXISTS sync_slot (name TEXT PRIMARY KEY, body BLOB NOT NULL) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS sync_rec (id TEXT PRIMARY KEY, body BLOB NOT NULL) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS sync_pending (i INTEGER PRIMARY KEY, body BLOB NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sync_box (n INTEGER PRIMARY KEY, last TEXT NOT NULL, box BLOB NOT NULL)',
];
/** `also` turns a write into the app's own statements, so that its tables move in the same transaction or not at all. */
export function sqlStore(db: Sql, also: (w: Write) => { sql: string; args?: unknown[] }[] = () => []): Store {
  db.transaction(SYNC_TABLES.map((sql) => ({ sql })));
  const bytes = (b: unknown) => new Uint8Array(b as Uint8Array);
  return {
    slot: (name) => { const r = db.all<{ body: unknown }>('SELECT body FROM sync_slot WHERE name = ?', [name])[0]; return r && bytes(r.body); },
    rec: (id) => { const r = db.all<{ body: unknown }>('SELECT body FROM sync_rec WHERE id = ?', [id])[0]; return r && readRec(bytes(r.body))[1]; },
    *recs() {
      for (let after = ''; ;) {                       // in pages, so that a large life is never in memory twice
        const page = db.all<{ id: string; body: unknown }>('SELECT id, body FROM sync_rec WHERE id > ? ORDER BY id LIMIT 2000', [after]);
        if (!page.length) return;
        for (const r of page) yield readRec(bytes(r.body));
        after = page[page.length - 1].id;
      }
    },
    pending: (limit = -1) => db.all<{ body: unknown }>('SELECT body FROM sync_pending ORDER BY i LIMIT ?', [limit]).map((r) => readChange(bytes(r.body))),
    boxes: (limit = -1) => db.all<{ n: number; last: string; box: unknown }>('SELECT n, last, box FROM sync_box ORDER BY n LIMIT ?', [limit]).map((r) => ({ n: r.n, last: r.last, box: bytes(r.box) })),
    waiting: () => db.all<{ n: number }>('SELECT (SELECT count(*) FROM sync_pending) + (SELECT count(*) FROM sync_box) AS n')[0].n,
    write: (w) => db.transaction([
      ...Object.entries(w.slots ?? {}).map(([k, v]) => v ? { sql: 'INSERT INTO sync_slot VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET body = excluded.body', args: [k, v] } : { sql: 'DELETE FROM sync_slot WHERE name = ?', args: [k] }),
      ...(w.recs ?? []).map(([id, r]) => ({ sql: 'INSERT INTO sync_rec VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET body = excluded.body', args: [id, recBytes(id, r)] })),
      ...(w.took ? [{ sql: 'DELETE FROM sync_pending WHERE i IN (SELECT i FROM sync_pending ORDER BY i LIMIT ?)', args: [w.took] }] : []),
      ...(w.pend ?? []).map((c) => ({ sql: 'INSERT INTO sync_pending VALUES ((SELECT ifnull(max(i), 0) + 1 FROM sync_pending), ?)', args: [changeBytes(c)] })),
      ...(w.done === undefined ? [] : [{ sql: 'DELETE FROM sync_box WHERE n <= ?', args: [w.done] }]),
      ...(w.boxes ?? []).map((b) => ({ sql: 'INSERT INTO sync_box VALUES (?, ?, ?)', args: [b.n, b.last, b.box] })),
      ...also(w),
    ]),
  };
}
