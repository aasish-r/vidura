// Did the costs that Vidura named come true? Read from the records on this device whenever somebody looks. Nothing is written for it, nothing leaves, and no model is told.
// Switched off: `looksBack` in host.ts. No page shows it yet.
import { came, mayLook, type Came, type Happening, type Id, type Named } from '@vidura/core';
import { replyOf } from './reply.ts';
import type { Ctx } from './views/types.ts';

export interface LookedAt { turn: Id; asked: string; name: string; cost: Named; came: Came }
/** Every cost that was named at a choice that was taken, and what became of it. A choice that was taken back is as if it had not been. */
export function lookBack(c: Ctx): LookedAt[] {
  const out: LookedAt[] = [];
  for (const h of c.s.haps()) {
    if (h.act !== 'said') continue; const r = replyOf(h); if (!r?.named || !r.change || c.s.undone(r.change)) continue;
    for (const cost of r.named) { if (!mayLook(c.s, cost.id)) continue; const of = c.s.get(cost.id), name = of && 'role' in of ? of.name : c.s.find((of as Happening | undefined)?.thing)?.name ?? (of as Happening | undefined)?.text; if (name) out.push({ turn: h.id, asked: h.text ?? '', name, cost, came: came(c.s, cost, c.today, r.change) }); }
  }
  return out;
}
/** How often a kind of cost came as it was said, of those that are known. What is not known is in neither number. */
export function tally(all: LookedAt[]): Partial<Record<Named['k'], { yes: number; less: number; more: number }>> {
  const by: Partial<Record<Named['k'], { yes: number; less: number; more: number }>> = {};
  for (const x of all) if (x.came !== 'unknown') (by[x.cost.k] ??= { yes: 0, less: 0, more: 0 })[x.came]++;
  return by;
}
