// The records on disk. Everything a change touched is written in one transaction, so a stop at any moment leaves the state before it or after it.
// The store in memory answers every question; the tables exist to start again from, and to search.
import { addDays, type Change, type Day, fold, FORMAT, type Gap, type Id, isThing, type Joining, type Later, type Op, type Rec, type Reg, sound, type Stamp, stampOf, Store, type Written, isMemory } from '@vidura/core';
import type { Sql } from './sql.ts';

export interface Statement { sql: string; args?: unknown[] }
const INDEX = [
  // secure-delete: a word that is forgotten leaves the index at once. An index without its own copy of the text only marks a row as deleted, and
  // pieces of three letters stay readable in the file until some later tidy-up (measured), so the words are stored here a second time.
  "CREATE VIRTUAL TABLE words USING fts5(text, fold, tokenize = 'trigram')",
  "INSERT INTO words(words, rank) VALUES ('secure-delete', 1)",
];
/** Each step is run once, in order, and never edited after it has shipped: a later version adds a step. */
const STEPS: string[][] = [[
  // One row a record: the whole record as JSON with its effects inside, and who wrote each field. A removed record keeps its row, so that it can come back.
  'CREATE TABLE rec (n INTEGER PRIMARY KEY, id TEXT NOT NULL UNIQUE, body TEXT, stamps TEXT NOT NULL)',
  'CREATE TABLE log (key TEXT PRIMARY KEY, body TEXT NOT NULL) WITHOUT ROWID',
  'CREATE TABLE forgotten (id TEXT PRIMARY KEY) WITHOUT ROWID',
  'CREATE TABLE kept (k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID',
  'CREATE TABLE file (id TEXT PRIMARY KEY, bytes BLOB NOT NULL)',
  ...INDEX,
], [
  // The day a record is found under when only the first page is wanted: see `glimpse`.
  'ALTER TABLE rec ADD COLUMN day TEXT',
  `UPDATE rec SET day = CASE WHEN json_extract(body, '$.role') IS NULL THEN json_extract(body, '$.when.day') WHEN json_extract(body, '$.role') = 'note' OR json_extract(body, '$.state') IN ('done', 'dropped') THEN NULL ELSE '' END WHERE body IS NOT NULL`,
  'CREATE INDEX rec_day ON rec(day)',
]];
export const VERSION = STEPS.length;
/**
 * Two things on the disk are no records: the words of the search index, and the day a record is found under at the first look. Code works them out, with
 * `fold`, `searchable` and `dayOf`, and a step above cannot make them again, because a step is SQL. So whoever changes what one of the three gives adds one
 * here, and every device makes them again after its update (`remaking`). A test holds what they give and is red until that is done (docs/decisions/089).
 */
export const RULES = 3;
/** The newest `format` this version reads counts as well: a record that was set aside is in no index, and has to come in when it can be read. */
const NOW_BY = `${RULES}.${FORMAT}`;

/** A later Vidura wrote these records. This one must not touch them. */
/** More than one change can hold. */
export class TooLong extends Error {}
export class Newer extends Error { override name = 'Newer'; }

export function prepare(sql: Sql): void {
  sql.run('PRAGMA secure_delete = ON');
  const at = sql.all<{ user_version: number }>('PRAGMA user_version')[0].user_version;
  if (at > VERSION) throw new Newer();
  for (let v = at; v < VERSION; v++) sql.transaction([...STEPS[v].map((s) => ({ sql: s })), ...(at ? [] : [keep('rules', NOW_BY)]), { sql: `PRAGMA user_version = ${v + 1}` }]);
}

/** Where `glimpse` looks for a record: its day, '' for a thing that is still open, nothing for what it only needs when something names it. */
export const dayOf = (r: Rec): string | null => !sound(r) ? null : !isThing(r) ? r.when.day : (r.role === 'note' && !isMemory(r)) || r.state === 'done' || r.state === 'dropped' ? null : '';
/** What a search may find in a record. A sealed one shows its name only; the value is not in the record at all. */
export const searchable = (r: Rec): string => r.gone ? '' : isThing(r) ? [r.name, r.sealed ? undefined : r.text].filter(Boolean).join('\n') : r.text ?? '';

/** `joining`: another device's state that is only half here. */
export interface Life { store: Store; joining?: Joining }
/** A whole table, a thousand rows at a time and in order: the text of fifty thousand records at once is more memory than the records take.
 *  The rows of a piece come as one JSON text. In a browser each cell of its own is a walk between two languages, and those took longer than the reading. */
function* all<T>(sql: Sql, table: string, by: string, row: string, first: string | number, only = 'true'): Generator<T[]> {
  for (let after = first; ;) {
    const { n, last, rows } = sql.all<{ n: number; last: string | number; rows: string }>(`SELECT count(*) AS n, max(${by}) AS last, '[' || group_concat(${row}, ',') || ']' AS rows FROM (SELECT * FROM ${table} WHERE ${by} > ? AND ${only} ORDER BY ${by} LIMIT 1000)`, [after])[0];
    if (n) yield JSON.parse(rows) as T[]; if (n < 1000) return; after = last;
  }
}
/** Nearly every record was written by one change. Its stamp is kept once, before the names of its fields, and not twice for each of them. */
const written = (regs: Record<string, Reg>): string => { const names = Object.keys(regs), at = names.length ? regs[names[0]].at : ''; return JSON.stringify(at && names.every((f) => regs[f].at === at && regs[f].src === at && Object.keys(regs[f]).length === 2) ? [at, names.join(' ')] : regs); };
/** A change that is too old to be undone holds only which fields it wrote. They are most of the log after some years, so they are written short: each record once. */
type Short = Omit<Change, 'ops' | 'old'> & { wrote: [Id, string][] };
const short = (c: Change): Change | Short => { if (!c.old || c.ops.some((o) => Object.keys(o).length !== 2)) return c; const { ops, old: _, ...rest } = c, wrote: [Id, string][] = []; for (const o of ops) { const last = wrote.at(-1); if (last?.[0] === o.id) last[1] += ` ${o.f}`; else wrote.push([o.id, o.f]); } return { ...rest, wrote }; };
const readChange = (c: Change | Short, known: Map<string, string[]>): Change => {
  if (!('wrote' in c)) return c; const { wrote, ...rest } = c, ops: Op[] = [];
  for (const [id, fs] of wrote) { let names = known.get(fs); if (!names) { names = fs.split(' '); known.set(fs, names); } for (const f of names) ops.push({ id, f }); }
  return { ...rest, old: true, ops };
};
/** What is on disk, read but not yet a store. */
export interface Rows { recs: Rec[]; regs: [Id, Record<string, Reg> | Written][]; log: Change[]; later?: Later }
/** The reading takes seconds after some years, so it is done in pieces, and between two of them the worker can answer. Nothing may be written meanwhile. */
export function* reading(sql: Sql, upto?: number): Generator<void, Rows> {
  prepare(sql); const out: Rows = { recs: [], regs: [], log: [] }, known = new Map<string, string[]>();
  // A record names itself, so its id is read beside it only where nothing of it is left.
  for (const rows of all<[Rec | Id, Record<string, Reg> | Written]>(sql, 'rec', 'n', "'[' || coalesce(body, json_quote(id)) || ',' || stamps || ']'", 0)) { for (const [r, stamps] of rows) { const is = typeof r !== 'string'; if (is) out.recs.push(r); out.regs.push([is ? r.id : r, stamps]); } yield; }
  // A change written short is old and stays so. `upto` only says where to stop looking for one that is not, and how far back somebody has to ask before the rest is read.
  const at = upto === undefined ? '' : stampOf(upto * 1000, ''), old = `key <= '${at}' AND instr(body, '"wrote":[')`;
  for (const rows of all<Change | Short>(sql, 'log', 'key', 'body', '', at ? `NOT (${old})` : 'true')) { for (const x of rows) out.log.push(readChange(x, known)); yield; }
  if (at) {
    let had: Change[], from: Generator<void>; const begin = () => { had = []; from = (function* () { for (const rows of all<Change | Short>(sql, 'log', 'key', 'body', '', old)) { for (const x of rows) had.push(readChange(x, known)); yield; } })(); }; begin();
    // A reading that failed begins again, or half of it would pass for all.
    const step = () => { try { return !!from.next().done; } catch (e) { begin(); throw e; } };
    out.later = { upto: at, step, rest: () => { while (!step()); return had; } };
  }
  return out;
}
/** The ids that were forgotten: they say under which one a record with a name of its own stands now. */
const gone = (sql: Sql): Id[] => sql.all<{ id: Id }>('SELECT id FROM forgotten').map((x) => x.id);
const whole = (sql: Sql): Rows => { const g = reading(sql); for (;;) { const x = g.next(); if (x.done) return x.value; } };
/**
 * The records the days around `today` are drawn from: what happens on them, every thing that is still open, and what those name.
 * Only to look at. It has no stamps and no log, so nothing can be written into it, and whatever it shows is drawn again from everything a moment later.
 */
export function glimpse(sql: Sql, today: Day, clock: () => number): Store {
  prepare(sql); const store = new Store('glimpse', clock), recs: Rec[] = [], had = new Set<Id>(), missing = new Set<Id>();
  // One text for all rows, as in `all` above.
  const take = (where: string, args: unknown[] = []) => {
    const { rows } = sql.all<{ rows: string | null }>(`SELECT '[' || group_concat('[' || json_quote(id) || ',' || body || ']', ',') || ']' AS rows FROM rec WHERE ${where} AND body IS NOT NULL`, args)[0];
    for (const [id, r] of JSON.parse(rows ?? '[]') as [Id, Rec][]) if (!had.has(id)) { had.add(id); recs.push(r); for (const x of !sound(r) ? [] : isThing(r) ? [r.parent, r.serves] : [r.thing, ...r.effects.map((e) => e.thing)]) if (x) missing.add(x); }
  };
  take("day = ''"); take('day BETWEEN ? AND ?', [addDays(today, -31), addDays(today, 15)]);
  for (let i = 0; i < 3; i++) { const ids = [...missing].filter((x) => !had.has(x)); missing.clear(); if (ids.length) take('id IN (SELECT value FROM json_each(?))', [JSON.stringify(ids)]); }
  store.restore({ recs, regs: [], forgotten: gone(sql), seen: [] }); return store;
}
/** Were the index and the days worked out as this version does it? A file that does not say so is older than the number. */
export const current = (sql: Sql): boolean => { prepare(sql); return kept<string>(sql, 'rules') === NOW_BY; };
const PIECE = 250;
/**
 * Makes the index and the days again, one piece at each `next`, the newest records first. Every piece is written by itself with how far it came, so a stop
 * at any moment loses one piece. The old index is dropped at once and not emptied: to wipe fifty thousand records word by word takes ten times as long.
 * What is saved meanwhile goes into the new index like everything else. Until the end no search may use it.
 */
export function* remaking(sql: Sql, store: () => Store): Generator<void> {
  const last = kept<{ by: string; below: number }>(sql, 'remade'); let below = last?.by === NOW_BY ? last.below : undefined;
  if (below === undefined) { below = howMany(sql) + 1; sql.transaction([{ sql: 'DROP TABLE words' }, ...INDEX.map((s) => ({ sql: s })), keep('remade', { by: NOW_BY, below })]); yield; }
  for (;;) {
    const rows: { n: number; id: Id }[] = sql.all('SELECT n, id FROM rec WHERE n < ? ORDER BY n DESC LIMIT ?', [below, PIECE]); if (!rows.length) break;
    const made = rows.map(({ n, id }) => { const r = store().recs.get(id), text = r && sound(r) ? searchable(r) : ''; return [n, text, fold(text), r ? dayOf(r) : null]; }); below = rows.at(-1)!.n; const all = JSON.stringify(made);
    sql.transaction([
      { sql: "DELETE FROM words WHERE rowid IN (SELECT json_extract(value, '$[0]') FROM json_each(?))", args: [all] },              // one that was saved since is there already
      { sql: "INSERT INTO words(rowid, text, fold) SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]') FROM json_each(?) WHERE json_extract(value, '$[1]') <> ''", args: [all] },
      { sql: "UPDATE rec SET day = json_extract(j.value, '$[3]') FROM json_each(?) AS j WHERE rec.n = json_extract(j.value, '$[0]') AND rec.day IS NOT json_extract(j.value, '$[3]')", args: [all] },
      keep('remade', { by: NOW_BY, below }),
    ]); yield;
  }
  sql.transaction([keep('rules', NOW_BY), { sql: "DELETE FROM kept WHERE k = 'remade'" }]);
}
/** Fewer than this are all there before a first look could be drawn. */
export const MANY = 3000;
export const howMany = (sql: Sql): number => { prepare(sql); return sql.all<{ n: number | null }>('SELECT max(n) AS n FROM rec')[0].n ?? 0; };

/** Everything as it was left. The device's tag is made once and stays, because each device's changes are ordered by it. */
export function load(sql: Sql, clock: () => number, tag: () => string, rows?: Rows): Life {
  prepare(sql);
  const kept = new Map(sql.all<{ k: string; v: string }>('SELECT k, v FROM kept').map((x) => [x.k, x.v])), read = <T>(k: string): T | undefined => kept.has(k) ? JSON.parse(kept.get(k)!) as T : undefined;
  let device = read<string>('device'); if (!device) { device = tag(); sql.run('INSERT INTO kept VALUES (?, ?)', ['device', JSON.stringify(device)]); }
  const store = new Store(device, clock), { recs, regs, log, later } = rows ?? whole(sql);
  const snap = { recs, regs, forgotten: gone(sql), seen: read<[string, Stamp][]>('seen') ?? [], floor: read<[string, Stamp][]>('floor') ?? [], gaps: read<Gap[]>('gaps') ?? [] };
  store.restore(snap, log, later);
  const joining = read<Joining>('joining'); return { store, ...(joining ? { joining } : {}) };
}

/** The statements that bring the disk up to the store. `more` goes in the same transaction: a file's bytes, or what sync must remember with it. `found`: the words go into the search index. */
export function save(sql: Sql, { store, joining }: Life, more: Statement[] = [], found = true): void {
  const { recs, log, seen } = store.drain(), out: Statement[] = [];
  for (const id of recs) {
    out.push({ sql: 'DELETE FROM words WHERE rowid = (SELECT n FROM rec WHERE id = ?)', args: [id] });
    if (store.forgotten.has(id)) { out.push({ sql: 'DELETE FROM rec WHERE id = ?', args: [id] }, { sql: 'DELETE FROM file WHERE id = ?', args: [id] }, { sql: 'INSERT OR IGNORE INTO forgotten VALUES (?)', args: [id] }); continue; }
    const r = store.recs.get(id), text = found && r && sound(r) ? searchable(r) : '';
    out.push({ sql: 'INSERT INTO rec(id, body, stamps, day) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET body = excluded.body, stamps = excluded.stamps, day = excluded.day', args: [id, r ? JSON.stringify(store.asWritten(id)) : null, written(store.regs.get(id) ?? {}), r ? dayOf(r) : null] });
    if (text) out.push({ sql: 'INSERT INTO words(rowid, text, fold) SELECT n, ?, ? FROM rec WHERE id = ?', args: [text, fold(text), id] });
  }
  // A change of mine that was given a new stamp leaves its old row behind.
  for (const key of log) { const c = store.log.get(key); out.push(c ? { sql: 'INSERT INTO log VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET body = excluded.body', args: [key, JSON.stringify(short(c))] } : { sql: 'DELETE FROM log WHERE key = ?', args: [key] }); }
  if (!out.length && !more.length && !seen) return;
  if (seen) out.push(keep('device', store.device), keep('seen', [...store.seen]), keep('floor', [...store.floor]), keep('gaps', store.gaps), joining ? keep('joining', joining) : { sql: "DELETE FROM kept WHERE k = 'joining'" });
  sql.transaction([...out, ...more]);
}
/**
 * The file is written anew, without what lies between the rows. The index for searching goes first: it keeps three letters of a word as a signpost on a page that is in use, also when the word
 * is gone (measured), and a new file would have them too. To let it tidy itself is not enough, because it leaves an index alone that is in one piece.
 * Each of the two is whole or did not happen.
 */
export function renewed(sql: Sql, forgotten: number): void {
  sql.run("INSERT INTO words(words) VALUES ('rebuild')"); sql.run('VACUUM'); sql.transaction([keep('renewed', forgotten)]);
}
/** One small thing to remember beside the records. */
export const keep = (k: string, v: unknown): Statement => ({ sql: 'INSERT INTO kept VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', args: [k, JSON.stringify(v)] });
export const kept = <T>(sql: Sql, k: string): T | undefined => { const r = sql.all<{ v: string }>('SELECT v FROM kept WHERE k = ?', [k])[0]; return r && JSON.parse(r.v) as T; };
