// What somebody said when they were in danger stands in no list that whoever holds the unlocked phone could open (docs/guardrails.md, row 7).
// This is the one place that says which sentences those are. Every view, the reminders, the counts and every search get their records from `listed`, so a page that
// is written tomorrow does not have them either. They are kept: in "Give me everything", in the locked copy, and until the person forgets them.
import { type Day, type Happening, type Id, isDose, isThing, type Rec, type Store } from '@vidura/core';
import { replyOf } from './reply.ts';
import type { Ctx } from './views/types.ts';

/** It brought up the care page, or the way to that page stands beside it. `hush` stays when its answer changes later. */
export const hushed = (r: Rec | undefined): boolean => { if (!r || isThing(r) || r.act !== 'said') return false; const a = replyOf(r); return a?.state === 'care' || a?.near === true || !!a?.hush; };
/** Is there any? */
export const hides = (c: Ctx): boolean => { for (const h of c.s.haps()) if (hushed(h)) return true; return false; };

const seen = new WeakMap<Store, Store>(), seenTo = new WeakMap<Store, Map<Day, Store>>();
/** `to`: from that day on medicines do not ring here (opens.ts), so none of their doses is still to come: not on the day, not in the week, not in what rings. What was marked before stands as it was.
 * The same records without them. Every way to a record that is not a thing goes through here. */
function without(s: Store, to?: Day): Store {
  const days = seenTo.get(s) ?? new Map<Day, Store>(), had = to === undefined ? seen.get(s) : days.get(to); if (had) return had;
  const open = (r: Rec): boolean => !hushed(r) && !(to !== undefined && !isThing(r) && r.act === 'do' && r.state === 'planned' && r.when.day >= to && isDose(s, r)), one = (r: Rec | undefined): Rec | undefined => (r && open(r) ? r : undefined);
  const recs = { get: (id: Id) => one(s.recs.get(id)), has: (id: Id) => s.recs.has(id), get size() { return s.recs.size; }, *values() { for (const r of s.recs.values()) if (open(r)) yield r; } };
  const own: Record<string, unknown> = {
    recs, get: (id: Id) => one(s.get(id)), *haps(): Generator<Happening> { for (const h of s.haps()) if (open(h)) yield h; },
    between: (a: Day, b: Day) => s.between(a, b).filter(open), touching: (id: Id) => s.touching(id).filter(open), witnessedBy: (id: Id) => s.witnessedBy(id).filter(open),
  };
  const out = new Proxy(s, { get(t, k) { if (typeof k === 'string' && Object.hasOwn(own, k)) return own[k]; const v = Reflect.get(t, k, t) as unknown; return typeof v === 'function' ? v.bind(t) : v; } });
  if (to === undefined) seen.set(s, out); else { days.set(to, out); seenTo.set(s, days); } return out;
}
const whole = new WeakMap<Ctx, Ctx>();
/** Everything there is, for a yes or no and never to show: nobody may be told that no allergy is known when a hidden sentence speaks of one. */
export const unlisted = (c: Ctx): Ctx => whole.get(c) ?? c;
/** What lists, searches, counts and reminders may look at. Whether this is a time to ask somebody for something, or a day to quote from, is still judged by everything there is: only the yes or no comes out. */
export const listed = (c: Ctx): Ctx => { const s = without(c.s, c.medicines === 'still' ? '' as Day : c.ends?.read ? c.ends.day : undefined), { telling } = c, out = { ...c, s, w: { ...c.w, s }, ...(telling ? { telling: { ...telling, calm: () => telling.calm(c), bad: (_, day) => telling.bad(c, day), again: (_, h) => telling.again(c, h) } } : {}) } satisfies Ctx; whole.set(out, c); return out; };
