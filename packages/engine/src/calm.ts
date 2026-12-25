// One record that cannot be worked out never takes a page with it.
import { type Id, isThing, type Rec, type Store } from '@vidura/core';

/** The record this work fails on, or undefined when it fails without any record too: then the mistake is ours and no record's. The records are shown one half at
 *  a time, so some years of them are about sixteen tries. `work` only reads. */
function culprit(s: Store, work: () => unknown): Id | undefined {
  const fails = (hide: Id[]): boolean => { try { s.without(hide, work); return false; } catch { return true; } };
  const things = s.things(), haps = [...s.haps()], all: Rec[] = [...things, ...haps.sort((a, b) => (a.when.day + a.id < b.when.day + b.id ? -1 : 1))], ids = all.map((r) => r.id); if (fails(ids)) return undefined;
  let fine = 0, bad = ids.length; while (bad - fine > 1) { const mid = (fine + bad) >> 1; if (fails(ids.slice(mid))) bad = mid; else fine = mid; }
  // It fails as soon as this one is there. If leaving only this one out does not help, it may be a thing that it names.
  const r = all[bad - 1], names = isThing(r) ? [r.serves, r.parent] : [r.thing, ...r.effects.map((e) => e.thing)]; return [r.id, ...names.filter((x) => x !== undefined)].find((id) => !fails([id])) ?? r.id;
}
const MOST = 20;
/** Does the work, and when it fails on a record, leaves that one out and does it again. */
export function calmly(store: () => Store, seen: (e: unknown) => void = () => {}): <T>(work: () => T) => T {
  let looking = false;
  return (work) => {
    for (let n = 0; ; n++) try { return work(); } catch (e) {
      if (looking || n === MOST) throw e; looking = true; let id: Id | undefined; try { id = culprit(store(), work); } finally { looking = false; } if (id === undefined) throw e; seen(e); store().leave(id);
    }
  };
}
