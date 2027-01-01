// Where sync keeps things on the device. The engine gives one of these. Everything is synchronous, because the database runs
// beside the core in the same worker, and because a write that can be interrupted half-way is the bug this avoids.
import type { Bytes } from '@vidura/crypto';

/** A locked box the server has not acknowledged. The very same bytes are sent until it does. */
export interface Sent { n: number; box: Bytes }

/** What sync wants kept. Parts apply in the order they are listed here. */
export interface Write {
  /** Small things sync keeps for itself, by name. null takes one away. */
  slots?: Record<string, Bytes | null>;
  /** Take this many off the front of `pending`, then add these at its end. */
  took?: number; pend?: Bytes[];
  /** Drop boxes up to and with this number, then add these. */
  done?: number; boxes?: Sent[];
  /** It has to outlast a power cut before anything else happens. Without this the last step may be undone by one, which costs nothing elsewhere: what was written is sent or asked for again. */
  firm?: true;
}

export interface Store {
  slot(name: string): Bytes | undefined;
  /** Changes made here and not in a box yet, oldest first. */
  pending(limit?: number): Bytes[];
  boxes(limit?: number): Sent[];
  /** How many of both there are. */
  waiting(): number;
  /**
   * One step, all or nothing, together with everything the merge has taken in since the last write (in the core: `drain`).
   * That is the whole safety of a crash: a row counts as read only when what it held is on the disk. If this throws, nothing may
   * have changed on the disk, and what the merge took in must be offered again at the next write.
   */
  write(w: Write): void;
}

/** For tests and the demo, and for a window that keeps nothing. */
export class MemoryStore implements Store {
  #slots: Map<string, Bytes>; #pending: Bytes[]; #boxes: Sent[];
  /** `from`: start with what another one holds, as a restored backup does. */
  constructor(from?: MemoryStore) { this.#slots = new Map(from ? from.#slots : []); this.#pending = from ? [...from.#pending] : []; this.#boxes = from ? [...from.#boxes] : []; }
  slot(name: string): Bytes | undefined { return this.#slots.get(name); }
  pending(limit?: number): Bytes[] { return this.#pending.slice(0, limit); }
  boxes(limit?: number): Sent[] { return this.#boxes.slice(0, limit); }
  waiting(): number { return this.#pending.length + this.#boxes.length; }
  write(w: Write): void {
    for (const [k, v] of Object.entries(w.slots ?? {})) if (v) this.#slots.set(k, v); else this.#slots.delete(k);
    this.#pending = [...this.#pending.slice(w.took ?? 0), ...(w.pend ?? [])];
    this.#boxes = [...this.#boxes.filter((b) => b.n > (w.done ?? 0)), ...(w.boxes ?? [])];
  }
}

export interface Statement { sql: string; args?: unknown[] }
export const SYNC_TABLES = [
  'CREATE TABLE IF NOT EXISTS sync_slot (name TEXT PRIMARY KEY, body BLOB NOT NULL) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS sync_pending (i INTEGER PRIMARY KEY, body BLOB NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sync_box (n INTEGER PRIMARY KEY, box BLOB NOT NULL)',
];
const statements = (w: Write): Statement[] => [
  ...Object.entries(w.slots ?? {}).map(([k, v]) => v ? { sql: 'INSERT INTO sync_slot VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET body = excluded.body', args: [k, v] } : { sql: 'DELETE FROM sync_slot WHERE name = ?', args: [k] }),
  ...(w.took ? [{ sql: 'DELETE FROM sync_pending WHERE i IN (SELECT i FROM sync_pending ORDER BY i LIMIT ?)', args: [w.took] }] : []),
  ...(w.pend ?? []).map((c) => ({ sql: 'INSERT INTO sync_pending VALUES ((SELECT ifnull(max(i), 0) + 1 FROM sync_pending), ?)', args: [c] })),
  ...(w.done === undefined ? [] : [{ sql: 'DELETE FROM sync_box WHERE n <= ?', args: [w.done] }]),
  ...(w.boxes ?? []).map((b) => ({ sql: 'INSERT INTO sync_box VALUES (?, ?)', args: [b.n, b.box] })),
];
/** `save` runs these statements in one transaction, with those for everything the merge took in since the last time. */
export function sqlStore(all: <T>(sql: string, args?: unknown[]) => T[], save: (mine: Statement[], firm?: boolean) => void): Store {
  save(SYNC_TABLES.map((sql) => ({ sql })));
  const bytes = (b: unknown) => new Uint8Array(b as Uint8Array);
  return {
    slot: (name) => { const r = all<{ body: unknown }>('SELECT body FROM sync_slot WHERE name = ?', [name])[0]; return r && bytes(r.body); },
    pending: (limit = -1) => all<{ body: unknown }>('SELECT body FROM sync_pending ORDER BY i LIMIT ?', [limit]).map((r) => bytes(r.body)),
    boxes: (limit = -1) => all<{ n: number; box: unknown }>('SELECT n, box FROM sync_box ORDER BY n LIMIT ?', [limit]).map((r) => ({ n: r.n, box: bytes(r.box) })),
    waiting: () => all<{ n: number }>('SELECT (SELECT count(*) FROM sync_pending) + (SELECT count(*) FROM sync_box) AS n')[0].n,
    write: (w) => save(statements(w), w.firm),
  };
}
