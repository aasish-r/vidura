// The database door on node:sqlite, for tests. `step` is called before every statement of a transaction, and before and after COMMIT, so a test can stop the world there.
import { DatabaseSync } from 'node:sqlite';
import { canon, type Store } from '@vidura/core';
import type { Sql } from '../src/sql.ts';
import { load } from '../src/saved.ts';

export interface NodeSql extends Sql { db: DatabaseSync; step?: (at: string) => void }
export function nodeSql(file = ':memory:'): NodeSql {
  const db = new DatabaseSync(file); db.exec('PRAGMA journal_mode = TRUNCATE; PRAGMA synchronous = NORMAL');
  const ready = new Map<string, ReturnType<DatabaseSync['prepare']>>(), of = (sql: string) => ready.get(sql) ?? ready.set(sql, db.prepare(sql)).get(sql)!;
  const self: NodeSql = {
    db,
    all: <T>(sql: string, args: unknown[] = []) => db.prepare(sql).all(...args as never[]) as T[],
    run: (sql, args = []) => { db.prepare(sql).run(...args as never[]); },
    transaction(statements) {
      db.exec('BEGIN IMMEDIATE');
      try { for (const s of statements) { self.step?.(s.sql); if (s.args) of(s.sql).run(...s.args as never[]); else db.exec(s.sql); } self.step?.('COMMIT'); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
      self.step?.('after');
    },
  };
  return self;
}
/** Everything a store holds, in one order, to compare with what is on disk. */
export const whole = (s: Store): string => canon({ recs: [...s.recs.values()].sort((a, b) => (a.id < b.id ? -1 : 1)), regs: Object.fromEntries(s.regs), forgotten: [...s.forgotten].sort(), seen: Object.fromEntries(s.seen), floor: Object.fromEntries(s.floor), log: Object.fromEntries(s.log) });
export const onDisk = (sql: Sql): string => whole(load(sql, () => 0, () => 'test').store);
/** The words that can be found and the words that should be: the same rows, or the index has drifted. */
export function drifted(sql: Sql, s: Store, searchable: (r: never) => string): string[] {
  const has = new Set(sql.all<{ id: string }>('SELECT rec.id FROM words JOIN rec ON rec.n = words.rowid').map((x) => x.id)), out: string[] = [];
  for (const r of s.recs.values()) if (!!searchable(r as never) !== has.has(r.id)) out.push(r.id); return out;
}
