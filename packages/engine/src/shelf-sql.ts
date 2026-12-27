// Where a shelf lies on this device: in the same locked file as the person's own records, in tables of its own. So one key locks both, one transaction is whole or
// did not happen, and "Forget everything" takes the shelf along without knowing of it. An older version does not know these tables and leaves them alone.
import type { Sql } from './sql.ts';

/** Every table and index of the records (saved.ts) and of sync (store.ts). A new one there has to be named here: a test compares the two. */
export const TABLES = ['rec_day', 'rec', 'log', 'forgotten', 'kept', 'file', 'words', 'sync_slot', 'sync_pending', 'sync_box'] as const;
/** Outside of quoted text, and not where it is the field of something else. */
const NAME = new RegExp(`'[^']*'|\\b(?:${TABLES.join('|')})\\b`, 'g'), AT = /^PRAGMA user_version(?: = (\d+))?$/;
const LIST = 'shelf_at';

/** The same questions, asked of the tables of shelf `n`. The number of the newest step stands in a list, because the file has room for one such number and that is the records' own. */
export function apart(sql: Sql, n: number): Sql {
  if (!Number.isInteger(n) || n < 1) throw new Error('no such shelf'); const known = new Map<string, string>();
  const own = (q: string): string => { let s = known.get(q); if (s === undefined) { s = q.replace(NAME, (x) => (x[0] === "'" ? x : `shelf${n}_${x}`)); if (known.size < 200) known.set(q, s); } return s; };
  const set = (q: string): { sql: string; args?: unknown[] } => { const to = AT.exec(q)?.[1]; return to ? { sql: `INSERT INTO ${LIST} VALUES (?, ?) ON CONFLICT(n) DO UPDATE SET v = excluded.v`, args: [n, +to] } : { sql: own(q) }; };
  sql.run(`CREATE TABLE IF NOT EXISTS ${LIST} (n INTEGER PRIMARY KEY, v INTEGER NOT NULL)`);
  return {
    all<T>(q: string, args?: unknown[]): T[] { if (AT.test(q)) return [{ user_version: sql.all<{ v: number }>(`SELECT v FROM ${LIST} WHERE n = ?`, [n])[0]?.v ?? 0 }] as T[]; return sql.all<T>(own(q), args); },
    run(q, args) { sql.run(own(q), args); },
    transaction(all) { sql.transaction(all.map(({ sql: q, args }) => ({ ...(args ? { args } : {}), ...set(q) }))); },
  };
}
/** Everything of shelf `n` leaves the file. */
export function dropped(sql: Sql, n: number): void {
  const there = new Set(sql.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table'").map((t) => t.name));
  sql.transaction([...TABLES.filter((t) => t !== 'rec_day' && there.has(`shelf${n}_${t}`)).map((t) => ({ sql: `DROP TABLE shelf${n}_${t}` })), ...(there.has(LIST) ? [{ sql: `DELETE FROM ${LIST} WHERE n = ?`, args: [n] }] : [])]);
}
