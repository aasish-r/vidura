// Everything a person can do without saying it. Each is one change, so each is one undo.
import { type Happening, type Id, planWeek, type Rec, type Thing, wall } from '@vidura/core';
import type { Command, Done } from './api.ts';
import { nextDay } from './answers/rows.ts';
import type { Ctx } from './views/types.ts';

const nothing: Done = { ok: false };

/** The happening a row stands for. A repeating thing nobody has touched yet exists only as its rule, so it is found by its day. */
export function happening(c: Ctx, id: Id): Happening | undefined {
  const r = c.s.get(id); if (r) return 'role' in r ? undefined : r;
  const day = /@(\d{4}-\d\d-\d\d)$/.exec(id)?.[1]; return day ? c.s.between(day, day).find((h) => h.id === id) : undefined;
}
const save = (c: Ctx, next: (Rec | { id: Id; gone: true })[], by: Id = c.w.me): Done => { const ch = c.s.commit(by, next); return ch.ops.length ? { ok: true, change: ch.at } : nothing; };

/** Ticking a task ticks the day it was planned for, and does what doing it does: a bill that is paid is an entry. */
export function ticked(c: Ctx, id: Id, done: boolean): Rec[] {
  const h = happening(c, id), t = h ? c.s.find(h.thing) : c.s.find(id), start = c.now;
  if (h && t?.role !== 'task') return [done ? { ...h, state: 'done', ...(h.when.start && h.when.start > start ? { when: { ...h.when, start } } : {}) } : { ...h, state: 'planned' }];
  if (!t) return [];
  if (!done) { const { closed: _, ...open } = t; const did = c.s.touching(t.id).filter((x) => x.thing === t.id && x.act === 'do' && x.state === 'done').at(-1); return [{ ...open, state: 'open' }, ...(did ? [{ ...did, state: 'planned' as const, effects: t.does ? [] : did.effects }] : [])]; }
  const plan = h ?? nextDay(c, t), base: Happening = plan ?? { id: `done:${t.id}`, act: 'do', by: c.w.me, via: 'said', thing: t.id, state: 'done', effects: [], when: { day: c.today } };
  const ahead = !base.when.start || base.when.start > start;
  return [{ ...t, state: 'done', closed: c.now } as Thing, { ...base, state: 'done', ...(ahead ? { when: { day: c.today } } : {}), effects: base.effects.length ? base.effects : t.does ?? [] }];
}

export function run(c: Ctx, cmd: Command): Done {
  switch (cmd.do) {
    case 'undo': { const { change } = c.s.undo(cmd.change, c.w.me); return { ok: true, change: change.at }; }
    case 'tick': return save(c, ticked(c, cmd.id, cmd.done));
    case 'move': {
      const h = happening(c, cmd.id), t = h ? undefined : c.s.find(cmd.id), from = h ?? (t && nextDay(c, t));
      if (cmd.day === null) return from ? save(c, [{ id: from.id, gone: true }]) : nothing;
      const minutes = from?.when.minutes ?? t?.minutes, at = cmd.at ?? from?.when.start?.slice(11), when = { day: cmd.day, ...(at ? { start: wall(cmd.day, at) } : {}), ...(minutes ? { minutes } : {}) };
      if (from) return save(c, [{ ...from, when, moves: [...(from.moves ?? []), { from: from.when, at: c.now, by: c.w.me }] }]);
      return t ? save(c, [{ id: `plan:${t.id}`, act: 'do', by: c.w.me, via: 'said', thing: t.id, state: 'planned', effects: [], when }]) : nothing;
    }
    case 'place': {
      const p = planWeek(c.w, cmd.from, cmd.to), only = cmd.ids === 'all' ? undefined : new Set(cmd.ids);
      return save(c, p.does.filter((h) => !only || only.has(h.thing!)), 'vidura');
    }
    default: return nothing;
  }
}
