// The records on disk. Everything a change touched is written in one transaction, so a stop at any moment leaves the state before it or after it.
// The store in memory answers every question; the tables exist to start again from, and to search.
import { type Change, fold, type Id, isThing, type Joining, type Rec, type Reg, type Snapshot, type Stamp, Store } from '@vidura/core';
import type { Sql } from './sql.ts';

export interface Statement { sql: string; args?: unknown[] }
/** Each step is run once, in order, and never edited after it has shipped: a later version adds a step. */
const STEPS: string[][] = [[
  // One row a record: the whole record as JSON with its effects inside, and who wrote each field. A removed record keeps its row, so that it can come back.
  'CREATE TABLE rec (n INTEGER PRIMARY KEY, id TEXT NOT NULL UNIQUE, body TEXT, stamps TEXT NOT NULL)',
  'CREATE TABLE log (key TEXT PRIMARY KEY, body TEXT NOT NULL) WITHOUT ROWID',
  'CREATE TABLE forgotten (id TEXT PRIMARY KEY) WITHOUT ROWID',
  'CREATE TABLE kept (k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID',
  'CREATE TABLE file (id TEXT PRIMARY KEY, bytes BLOB NOT NULL)',
  // secure-delete: a word that is forgotten leaves the index at once. An index without its own copy of the text only marks a row as deleted, and
  // pieces of three letters stay readable in the file until some later tidy-up (measured), so the words are stored here a second time.
  "CREATE VIRTUAL TABLE words USING fts5(text, fold, tokenize = 'trigram')",
  "INSERT INTO words(words, rank) VALUES ('secure-delete', 1)",
]];
export const VERSION = STEPS.length;

/** A later Vidura wrote these records. This one must not touch them. */
export class Newer extends Error { override name = 'Newer'; }

export function prepare(sql: Sql): void {
  sql.run('PRAGMA secure_delete = ON');
  const at = sql.all<{ user_version: number }>('PRAGMA user_version')[0].user_version;
  if (at > VERSION) throw new Newer();
  for (let v = at; v < VERSION; v++) sql.transaction([...STEPS[v].map((s) => ({ sql: s })), { sql: `PRAGMA user_version = ${v + 1}` }]);
}

/** What a search may find in a record. A sealed one shows its name only; the value is not in the record at all. */
export const searchable = (r: Rec): string => r.gone ? '' : isThing(r) ? [r.name, r.sealed ? undefined : r.text].filter(Boolean).join('\n') : r.text ?? '';

/** `joining`: another device's state that is only half here. */
export interface Life { store: Store; joining?: Joining }
/** A whole table, a thousand rows at a time and in order: the text of fifty thousand records at once is more memory than the records take. */
function* all<T extends object>(sql: Sql, table: string, by: string, columns: string, first: string | number): Generator<T> {
  for (let after = first; ;) { const rows = sql.all<T>(`SELECT ${columns} FROM ${table} WHERE ${by} > ? ORDER BY ${by} LIMIT 1000`, [after]); yield* rows; if (rows.length < 1000) return; after = (rows.at(-1) as Record<string, string | number>)[by]; }
}
/** Everything as it was left. The device's tag is made once and stays, because each device's changes are ordered by it. */
export function load(sql: Sql, clock: () => number, tag: () => string): Life {
  prepare(sql);
  const kept = new Map(sql.all<{ k: string; v: string }>('SELECT k, v FROM kept').map((x) => [x.k, x.v])), read = <T>(k: string): T | undefined => kept.has(k) ? JSON.parse(kept.get(k)!) as T : undefined;
  let device = read<string>('device'); if (!device) { device = tag(); sql.run('INSERT INTO kept VALUES (?, ?)', ['device', JSON.stringify(device)]); }
  const store = new Store(device, clock), recs: Rec[] = [], regs: [Id, Record<string, Reg>][] = [];
  for (const r of all<{ n: number; id: Id; body: string | null; stamps: string }>(sql, 'rec', 'n', 'n, id, body, stamps', 0)) { if (r.body) recs.push(JSON.parse(r.body) as Rec); regs.push([r.id, JSON.parse(r.stamps) as Record<string, Reg>]); }
  const snap: Snapshot = { recs, regs, forgotten: sql.all<{ id: Id }>('SELECT id FROM forgotten').map((x) => x.id), seen: read<[string, Stamp][]>('seen') ?? [], floor: read<[string, Stamp][]>('floor') ?? [] };
  store.restore(snap, Array.from(all<{ key: string; body: string }>(sql, 'log', 'key', 'key, body', ''), (x) => JSON.parse(x.body) as Change));
  const joining = read<Joining>('joining'); return { store, ...(joining ? { joining } : {}) };
}

/** The statements that bring the disk up to the store. `more` goes in the same transaction: a file's bytes, or what sync must remember with it. */
export function save(sql: Sql, { store, joining }: Life, more: Statement[] = []): void {
  const { recs, log, seen } = store.drain(), out: Statement[] = [];
  for (const id of recs) {
    out.push({ sql: 'DELETE FROM words WHERE rowid = (SELECT n FROM rec WHERE id = ?)', args: [id] });
    if (store.forgotten.has(id)) { out.push({ sql: 'DELETE FROM rec WHERE id = ?', args: [id] }, { sql: 'DELETE FROM file WHERE id = ?', args: [id] }, { sql: 'INSERT OR IGNORE INTO forgotten VALUES (?)', args: [id] }); continue; }
    const r = store.recs.get(id), text = r ? searchable(r) : '';
    out.push({ sql: 'INSERT INTO rec(id, body, stamps) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET body = excluded.body, stamps = excluded.stamps', args: [id, r ? JSON.stringify(r) : null, JSON.stringify(store.regs.get(id) ?? {})] });
    if (text) out.push({ sql: 'INSERT INTO words(rowid, text, fold) SELECT n, ?, ? FROM rec WHERE id = ?', args: [text, fold(text), id] });
  }
  // A change of mine that was given a new stamp leaves its old row behind.
  for (const key of log) { const c = store.log.get(key); out.push(c ? { sql: 'INSERT INTO log VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET body = excluded.body', args: [key, JSON.stringify(c)] } : { sql: 'DELETE FROM log WHERE key = ?', args: [key] }); }
  if (!out.length && !more.length && !seen) return;
  if (seen) out.push(keep('device', store.device), keep('seen', [...store.seen]), keep('floor', [...store.floor]), joining ? keep('joining', joining) : { sql: "DELETE FROM kept WHERE k = 'joining'" });
  sql.transaction([...out, ...more]);
}
/** One small thing to remember beside the records. */
export const keep = (k: string, v: unknown): Statement => ({ sql: 'INSERT INTO kept VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', args: [k, JSON.stringify(v)] });
export const kept = <T>(sql: Sql, k: string): T | undefined => { const r = sql.all<{ v: string }>('SELECT v FROM kept WHERE k = ?', [k])[0]; return r && JSON.parse(r.v) as T; };
