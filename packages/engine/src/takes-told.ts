// The answer to "How long will it take?" (takes.ts). Fetched with the tap.
import { type Day, type Id, planWeek } from '@vidura/core';
import type { Done } from './api.ts';
import { withLength } from './commands.ts';
import { LONGEST, mayAsk } from './takes.ts';
import { spoken, upper } from './format.ts';
import type { Ctx } from './views/types.ts';

export function takesTold(c: Ctx, x: { id: Id; minutes: number; plan?: { from: Day; to: Day } }): Done {
  const t = c.s.find(x.id); if (!mayAsk(t) || !Number.isInteger(x.minutes) || x.minutes < 0 || x.minutes > LONGEST) return { ok: false };
  if (!x.minutes) { const ch = c.s.commit(c.w.me, [{ ...t, asked: 1 }]); return { ok: true, change: ch.at, line: 'Skipped. I do not ask again.' }; }
  const ch = c.s.commit(c.w.me, withLength(c, t, x.minutes)), noted = `Noted: ${c.f.minutes(x.minutes)}.`; if (!x.plan) return { ok: true, change: ch.at, line: noted };
  // It was left out of a plan for want of this: now it gets its place there, and an Undo takes back the place.
  const h = planWeek(c.w, x.plan.from, x.plan.to).does.find((y) => y.thing === t.id); if (!h) return { ok: true, change: ch.at, line: `${noted} No gap that size is free in these days.` };
  const at = c.s.commit('vidura', [h]); return { ok: true, change: at.at, line: `${noted} ${upper(spoken(c.f, h.when.day, c.today, h.when.start))}, ${c.f.clock(h.when.start!)}.` };
}
