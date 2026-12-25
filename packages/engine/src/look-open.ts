// A look ahead that nobody has answered. Nothing of it is in the plan, so it waits in the bell. What was taken on rings once on its last day, as the thing itself would; a question waits and does not ring (#148).
import { addDays, type Day, type Id, isThing } from '@vidura/core';
import type { Reply } from './reply.ts';
import type { Ctx } from './views/types.ts';

export interface OpenLook { id: Id; name: string; due: Day; ask?: true }
/** A task that was looked at, and was ticked, dropped or taken back since: there is nothing left to lay into the days. */
export const lookGone = (c: Ctx, r: Reply): boolean => !!r.look?.task && !(r.look.kept && r.look.change && !c.s.undone(r.look.change)) && c.s.find(r.look.wants[0]?.id)?.state !== 'open';
/** Until the day after its last day. Of two about one thing the later one counts, and none once the thing stands in the plan. */
export function openLooks(c: Ctx): OpenLook[] {
  const out = new Map<string, OpenLook>(), there = new Set([...c.s.things('task')].filter((t) => t.state !== 'dropped').map((t) => t.name.toLowerCase()));
  for (const h of c.s.between(addDays(c.today, -90), c.today)) {
    if (isThing(h) || h.act !== 'said') continue; const r = h.reply as Reply | undefined, l = r?.look; if (!l || l.left || l.task || (l.kept && r.change && !c.s.undone(r.change))) continue;
    for (const w of l.wants) { const due = w.due ?? w.at?.at(-1)?.start.slice(0, 10) as Day | undefined, key = w.off ? `off ${due}` : w.name.toLowerCase(); if (due && due >= addDays(c.today, -1) && !there.has(key)) out.set(key, { id: h.id, name: w.name, due, ...(l.ask ? { ask: true as const } : {}) }); }
  }
  return [...out.values()].sort((a, b) => (a.due + a.id < b.due + b.id ? -1 : 1));
}
