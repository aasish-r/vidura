// Looking back: did a cost that Vidura named at a choice come true? It is worked out from the records of this device whenever somebody looks. Nothing leaves for it, and no model is told of it.
// What nobody marked, moved or said is not known, and what is not known counts for nothing (#83, rule 3). It says what was, and never what will be.
import type { Day, Happening, Id, Thing, When } from './schema.ts';
import type { Cost, Future } from './futures.ts';
import type { Store } from './store.ts';
import { isDoseId } from './dose.ts';
import { mins } from './time.ts';

/** A cost as it was named, kept with the answer that named it: ids and days, and no word of anybody's. `by`: the day after which one can look. */
export type Named = { k: 'moved'; id: Id; from: When; to: When; by: Day } | { k: 'skipped' | 'unplaced'; id: Id; from: When; by: Day } | { k: 'late'; id: Id; due: Day; by: Day } | { k: 'shorter'; id: Id; was: number; now: number; by: Day } | { k: 'fund'; id: Id; deposit: Id; was: number; now: number; by: Day };
/** `yes`: it gave way as was said. `less`: it did not have to. `more`: it cost more than was said. `unknown`: nobody marked it, or it is not over yet. */
export type Came = 'yes' | 'less' | 'more' | 'unknown';

/** What of a chosen way can be looked at later. Never a medicine, anything about the body, what is sealed or shared with somebody, sleep, or two fixed things at one hour. When an account would have run dry, nothing at all: that is trouble with money, and nobody is reminded of it. */
export function named(s: Store, f: Future): Named[] {
  if (f.costs.some((c) => c.k === 'below')) return [];
  const thing = (id: Id): Thing | undefined => { const r = s.get(id); return r && 'role' in r ? r : s.find((r as Happening | undefined)?.thing); };
  const open = (id: Id): boolean => { const t = thing(id); return !isDoseId(s, id) && !!t && !t.with && !t.sealed && t.page !== 'body'; }, later = (a: Day, b: Day): Day => (a > b ? a : b);
  return f.costs.flatMap((c: Cost): Named[] => {
    if (!('id' in c) || !open(c.id)) return [];
    switch (c.k) {
      case 'moved': return [{ k: c.k, id: c.id, from: c.from, to: c.to, by: later(c.from.day, c.to.day) }];
      case 'skipped': case 'unplaced': return [{ k: c.k, id: c.id, from: c.from, by: c.from.day }];
      case 'late': return [{ k: c.k, id: c.id, due: c.due, by: c.due }];
      case 'shorter': { const h = s.get(c.id) as Happening | undefined; return h ? [{ k: c.k, id: c.id, was: c.from, now: c.to, by: h.when.day }] : []; }
      case 'fund': { const h = c.deposit ? f.does.find((x) => x.id === c.deposit) : undefined, n = h && into(h, c.id); return h && n !== undefined ? [{ k: c.k, id: c.id, deposit: h.id, was: n + c.n, now: n, by: h.when.day }] : []; }
      default: return [];
    }
  });
}
const into = (h: Happening, fund: Id): number | undefined => h.effects.find((e) => e.kind === 'moves' && e.thing === fund)?.n;
/** Was it done where it stood before, and not where it was moved to? What is ticked before its hour happened when it was ticked, so the day and the hour say it. Within one day the nearer of the two hours counts. */
const inPlace = (at: When, from: When, to: When): boolean => {
  if (from.day !== to.day) return at.day <= from.day; if (at.day !== from.day) return at.day < from.day; if (!at.start || !from.start || !to.start) return false;
  const m = (w: string): number => mins(w.slice(11)); return Math.abs(m(at.start) - m(from.start)) < Math.abs(m(at.start) - m(to.start));
};

/** What became of it. `since`: the change by which the way was chosen. That change itself writes "left out" and the new day, so only what was written after it is somebody's word. */
export function came(s: Store, x: Named, today: Day, since: string): Came {
  if (today <= x.by) return 'unknown';
  const h = s.get(x.k === 'fund' ? x.deposit : x.id) as Happening | undefined; if (!h || !('act' in h)) return 'unknown';
  const said = (s.regs.at(h.id, 'state') ?? '') > since || !!h.did, done = h.state === 'done' || !!h.did, left = h.state === 'skipped' && said, when = h.did ?? h.when;
  const dropped = s.find(h.thing)?.state === 'dropped';
  switch (x.k) {
    case 'moved': return done ? (inPlace(when, x.from, x.to) ? 'less' : 'yes') : left || dropped ? 'more' : 'unknown';
    case 'skipped': return done ? 'less' : left ? 'yes' : 'unknown';
    case 'unplaced': return done ? (when.day <= x.from.day ? 'less' : 'yes') : left || dropped ? 'more' : 'unknown';
    case 'late': return done ? (when.day <= x.due ? 'less' : 'yes') : left || dropped ? 'more' : 'unknown';
    case 'shorter': return done ? ((h.lasts || h.when.minutes || x.now) >= x.was ? 'less' : x.now ? 'yes' : 'less') : left ? (x.now ? 'more' : 'yes') : 'unknown';
    case 'fund': { const n = into(h, x.id); return left ? 'more' : !done || n === undefined ? 'unknown' : n > x.now ? 'less' : n < x.now ? 'more' : 'yes'; }
  }
}
