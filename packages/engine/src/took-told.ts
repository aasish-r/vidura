// The answer to "About how long did it take?" (took.ts, #144). Fetched with the tap.
import type { Day, Happening, Id, Rec, Thing } from '@vidura/core';
import type { Done } from './api.ts';
import { effectsOf } from './focus-record.ts';
import { doneOf, TOOK, WAYS } from './took.ts';
import type { Ctx } from './views/types.ts';

/** The answer. It goes onto the very tick, so the day keeps one row of it. No hour is known for it, only how long. */
export function tookTold(c: Ctx, x: { id: Id; minutes: number }): Done {
  const t = c.s.find(x.id); if (t?.role !== 'task' || t.state !== 'done' || !t.closed || (x.minutes !== 0 && !WAYS.includes(x.minutes))) return { ok: false }; const did = doneOf(c, t).at(-1);
  const mark: Thing = { ...(c.s.find(TOOK) ?? { id: TOOK, role: 'service' as const, name: 'took', by: c.w.me, via: 'worked' as const, made: c.now }), text: `${t.id} ${t.closed}` };
  const h: Happening = did ?? { id: c.id(), act: 'do', by: c.w.me, via: 'said', thing: t.id, state: 'done', when: { day: t.closed.slice(0, 10) as Day }, effects: [] };
  const next: Rec[] = x.minutes ? [{ ...h, when: { day: h.when.day, minutes: x.minutes }, effects: [...h.effects.filter((e) => e.unit !== 'min'), ...effectsOf(c, h, x.minutes)] }] : [];
  const ch = c.s.commit(c.w.me, [mark, ...next]); return { ok: true, change: ch.at, line: x.minutes ? `Noted: about ${c.f.minutes(x.minutes)}.` : 'Skipped.' };
}
