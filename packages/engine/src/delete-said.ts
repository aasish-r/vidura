// "Delete the note about the tiles": may it go the way of the bin, and how (docs/decisions/243)? Fetched when somebody says it.
import { type Day, type Id, isThing } from '@vidura/core';
import { happening } from './commands.ts';
import { paid, payment, type Way, ways, withIt } from './deleting.ts';
import type { Ctx } from './views/types.ts';
import { warns } from './warning.ts';

/** How it can be deleted, for something that was named aloud, and not tapped. An hour of a task means the task, and a payment means itself. `day`: the turn that was named.
 *  Nothing where the bin stands beside no such thing, and nothing where danger is judged by a word of what would go: that is asked first, as ever. */
export function spokenWays(c: Ctx, id: Id, day?: Day): Way[] | undefined {
  const h = c.s.find(id) ? undefined : happening(c, id), t = c.s.find(h ? h.thing : id); if (payment(c, h)) return ways(c, h!.id); if (h?.thing && (!t || paid(h) || (t.role === 'rhythm' && h.state !== 'planned'))) return undefined;
  const of = t?.id ?? id, turn = h ?? (t?.role === 'rhythm' && day ? c.s.between(day, day).find((x) => x.thing === t.id && x.act === 'do' && x.state === 'planned') : undefined), all = ways(c, of, turn?.id);
  return all && !withIt(c, of).some((x) => { const r = c.s.get(x); return !!r && warns(isThing(r) ? `${r.name}\n${r.text ?? ''}` : r.text ?? ''); }) ? all : undefined;
}
