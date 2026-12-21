// The engine itself, wherever it runs: in a worker, in a test, or in the page of a demo. It is given the clock, the chance and the database.
import { canon, Store, today as dayToday, wallAt, bell, type Id, type World } from '@vidura/core';
import { answers } from './answers/index.ts';
import type { Command, Done, Engine, Go, In, Out, Status, Turn, ViewName } from './api.ts';
import { run } from './commands.ts';
import { createFormat, type Format } from './format.ts';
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
}
/** What the worker and the tests may do beyond the contract. */
export interface Host extends Engine {
  readonly store: Store;
  ctx(): Ctx;
  /** The clock moved on: draw again what changed because of it. Called once a minute, and when the app comes back to the front. */
  tick(): void;
}

interface Watch { view: ViewName; input: unknown; draw: (out: never) => void; last?: string }

export function createEngine(o: Options): Host {
  const store = o.records ?? new Store('memory', o.clock), me = o.me ?? 'me', f: Format = createFormat(o.locale);
  const watches = new Set<Watch>(), statuses = new Set<{ draw: (s: Status) => void; last?: string }>();

  const ctx = (): Ctx => {
    const w: World = { s: store, now: Math.floor(o.clock() / 60_000), zone: o.zone, me };
    return { s: store, w, f, address: store.find('address')?.text ?? '', today: dayToday(w), now: wallAt(w.now, w.zone) };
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
    const name = store.find(me)?.name ?? '';
    return { ready: true, first: !store.recs.size, sync: 'none', waiting: 0, moment: `${f.day(c.now.slice(0, 10), { long: true }).replace(/,? .*/, '')}, ${f.clock(c.now)}`, bell: bell(store, me, c.today).length, address: c.address, initial: name.charAt(0).toUpperCase(), locale: o.locale, dayAt: c.today };
  };
  /** The first drawing is never made during the call, here or through a worker, so a screen meets one order of events. */
  const later = (x: () => void) => { queueMicrotask(x); };

  return {
    store, ctx, tick: refresh,
    watch(view, input, draw) { const w: Watch = { view, input, draw: draw as never }; watches.add(w); later(() => { if (watches.has(w) && w.last === undefined) { const out = answer(ctx(), view, input); w.last = canon(out); draw(out); } }); return () => { watches.delete(w); }; },
    async once(view, input) { return answer(ctx(), view, input); },
    async run(cmd: Command): Promise<Done> { const done = run(ctx(), cmd); refresh(); return done; },
    async say(text: string, _here?: Go, _onStep?: (t: Turn) => void, id?: Id): Promise<Turn> { const c = ctx(); return { id: id ?? 'said', said: text, at: status(c).moment, state: 'kept', became: [] }; },
    status(draw) { const x: { draw: (s: Status) => void; last?: string } = { draw }; statuses.add(x); later(() => { if (statuses.has(x) && x.last === undefined) { const s = status(ctx()); x.last = canon(s); draw(s); } }); return () => { statuses.delete(x); }; },
  };
}
