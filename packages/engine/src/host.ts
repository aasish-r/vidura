// The engine itself, wherever it runs: in a worker, in a test, or in the page of a demo. It is given the clock, the chance and the database.
import { canon, type Id, Store, today as dayToday, wallAt, type World } from '@vidura/core';
import { waiting } from './answers/bell.ts';
import { answers } from './answers/index.ts';
import type { Command, Done, Engine, Go, In, Out, Status, Turn, ViewName } from './api.ts';
import { book } from './book.ts';
import { run } from './commands.ts';
import { createFormat, type Format } from './format.ts';
import { L, SEALS } from './lines.ts';
import { type Life, load, save, type Statement } from './saved.ts';
import type { Sql } from './sql.ts';
import type { Ctx } from './views/types.ts';

export interface Options {
  /** The life to start from. Left out: an empty one, or what `sql` holds. */
  records?: Store;
  sql?: Sql;
  clock(): number;                                              // milliseconds since 1970
  random(n: number): Uint8Array;
  zone: string; locale: string;
  me?: Id;
  /** What only the place it runs in can know: that this window keeps nothing, or that records were lost. */
  about?(): Partial<Status>;
  /** After each write to disk. */
  saved?(): void;
  /** Remove everything on this device and start again. */
  wipe?(): void;
  /** Lock a value with the second key, the one no model and no list ever sees. Without keys nothing can be sealed. */
  seal?(kind: string, value: string): Promise<void>;
}
/** What the worker and the tests may do beyond the contract. */
export interface Host extends Engine {
  readonly store: Store;
  ctx(): Ctx;
  /** One change to the records, written whole or not at all. `more` goes in the same transaction: what sync or the phone must remember with it. */
  change<T>(work: () => T, more?: () => Statement[]): T;
  /** The clock moved on: draw again what changed because of it. Called once a minute, and when the app comes back to the front. */
  tick(): void;
  /** When nothing said is still being worked on. */
  idle(): Promise<void>;
}

interface Watch { view: ViewName; input: unknown; draw: (out: never) => void; last?: string }

export function createEngine(o: Options): Host {
  const me = o.me ?? 'me', f: Format = createFormat(o.locale);
  /** Six characters that no other device of this person is likely to have. Sync renumbers a device that turns out to be a copy. */
  const tag = () => Array.from(o.random(6), (x) => (x % 36).toString(36)).join('');
  let life: Life = o.sql ? load(o.sql, o.clock, tag) : { store: o.records ?? new Store(tag(), o.clock) }, trimmed = '';
  if (o.sql && o.records && !life.store.recs.size) { life.store.join(o.records.snapshot()); save(o.sql, life); }
  /**
   * Every change goes through here: the records in memory, then the disk, in one transaction. If the disk refuses, memory goes back to what the disk
   * holds, so a person is never shown something that will be gone after a restart.
   */
  const change = <T>(work: () => T, more?: () => Statement[]): T => {
    try { const out = work(); if (o.sql) { save(o.sql, life, more?.()); o.saved?.(); } return out; } catch (e) { if (o.sql) life = load(o.sql, o.clock, tag); throw e; } finally { refresh(); }
  };
  /** Once a day, values older than thirty days leave the undo history. */
  const tidy = () => { const day = new Date(o.clock()).toISOString().slice(0, 10); if (day !== trimmed) { trimmed = day; life.store.trim(o.clock() - 30 * 86_400_000); if (o.sql) save(o.sql, life); } };
  const files = new Map<Id, Uint8Array>();                                      // only when there is no database
  const working = new Set<Promise<unknown>>(), watches = new Set<Watch>(), statuses = new Set<{ draw: (s: Status) => void; last?: string }>();

  const newId = (): Id => Array.from(o.random(16), (x) => (x % 32).toString(32)).join('');
  const ctx = (): Ctx => {
    const store = life.store, w: World = { s: store, now: Math.floor(o.clock() / 60_000), zone: o.zone, me };
    return { s: store, w, f, ...(o.sql ? { sql: o.sql } : {}), address: store.find('address')?.text ?? '', today: dayToday(w), now: wallAt(w.now, w.zone), id: newId };
  };
  const answer = <K extends ViewName>(c: Ctx, view: K, input: In<K>): Out<K> => {
    const fn = answers[view] as ((c: Ctx, input: In<K>) => Out<K>) | undefined; if (!fn) throw new Error(`no such view: ${view}`);
    return fn(c, input);
  };
  /** Draw again only what really changed. Views are pure, so the same records and clock give the same text. */
  const refresh = () => {
    const c = ctx();
    for (const w of watches) { const out = answer(c, w.view, w.input as never), key = canon(out); if (key !== w.last) { w.last = key; w.draw(out as never); } }
    if (statuses.size) { const s = status(c), key = canon(s); for (const x of statuses) if (key !== x.last) { x.last = key; x.draw(s); } }
  };
  const status = (c: Ctx): Status => {
    const store = life.store, name = store.find(me)?.name ?? '';
    return { ready: true, first: !store.recs.size, sync: 'none', waiting: 0, moment: `${f.day(c.now.slice(0, 10), { long: true }).replace(/,? .*/, '')}, ${f.clock(c.now)}`, bell: waiting(c).questions.length + waiting(c).tasks.length, address: c.address, initial: name.charAt(0).toUpperCase(), locale: o.locale, dayAt: c.today, ...o.about?.() };
  };
  /** The four that need more than the records: a lock, a file's bytes, everything at once. */
  const perform = async (cmd: Command): Promise<Done> => {
    switch (cmd.do) {
      case 'seal': {
        const name = SEALS[cmd.kind]; if (!name || !cmd.value.trim()) return { ok: false }; if (!o.seal) return { ok: false, line: L.noLock };
        await o.seal(cmd.kind, cmd.value); const at = `sealed:${cmd.kind}`;
        return change(() => { const c = ctx(), ch = c.s.commit(me, [{ ...(c.s.find(at) ?? { id: at, role: 'known', name, about: me, by: me, via: 'said', made: c.now }), sealed: true }]); return { ok: true, ...(ch.ops.length ? { change: ch.at } : {}) }; });
      }
      case 'file': {
        if (!cmd.bytes.length || cmd.bytes.length > 25_000_000) return { ok: false, line: L.fileSize }; const id = newId(); if (!o.sql) files.set(id, cmd.bytes);
        return change(() => { const c = ctx(), ch = c.s.commit(me, [{ id, role: 'file', name: cmd.name, by: me, via: 'said', made: c.now, file: { type: cmd.type, size: cmd.bytes.length } }]); return { ok: true, change: ch.at }; }, () => [{ sql: 'INSERT INTO file VALUES (?, ?)', args: [id, cmd.bytes] }]);
      }
      case 'export': { const c = ctx(); return { ok: true, file: { name: `vidura-${c.today}.html`, type: 'text/html', bytes: new TextEncoder().encode(book(c)) } }; }
      case 'forgetEverything': { files.clear(); if (o.wipe) o.wipe(); else { life = { store: new Store(tag(), o.clock) }; refresh(); } return { ok: true, line: L.allForgotten }; }
      default: return change(() => run(ctx(), cmd));
    }
  };
  /** The first drawing is never made during the call, here or through a worker, so a screen meets one order of events. */
  const later = (x: () => void) => { queueMicrotask(x); };

  tidy();
  return {
    get store() { return life.store; }, ctx, change, tick() { tidy(); refresh(); }, async idle() { await Promise.allSettled(working); },
    watch(view, input, draw) { const w: Watch = { view, input, draw: draw as never }; watches.add(w); later(() => { if (watches.has(w) && w.last === undefined) { const out = answer(ctx(), view, input); w.last = canon(out); draw(out); } }); return () => { watches.delete(w); }; },
    async once(view, input) { return answer(ctx(), view, input); },
    async run(cmd: Command): Promise<Done> { try { return await perform(cmd); } catch { return { ok: false, line: L.notWritten }; } },
    async say(text: string, _here?: Go, _onStep?: (t: Turn) => void, id?: Id): Promise<Turn> { const c = ctx(); return { id: id ?? 'said', said: text, at: status(c).moment, state: 'kept', became: [] }; },
    status(draw) { const x: { draw: (s: Status) => void; last?: string } = { draw }; statuses.add(x); later(() => { if (statuses.has(x) && x.last === undefined) { const s = status(ctx()); x.last = canon(s); draw(s); } }); return () => { statuses.delete(x); }; },
  };
}
