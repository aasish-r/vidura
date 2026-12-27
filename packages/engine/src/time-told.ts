// What is tapped on the page of Time (#185): the word for an app, our guesses that stand, and the answer about hours nobody knows. Fetched when it is tapped.
import { addDays, type Rec, type Thing, wall } from '@vidura/core';
import type { Command, Done } from './api.ts';
import { gapsAsked, GAPS, SEVEN } from './answers/week-days.ts';
import { isApp, wordFor } from './apps.ts';
import { weekday } from './format.ts';
import { T } from './time-lines.ts';
import type { Ctx } from './views/types.ts';

const nothing: Done = { ok: false }, save = (c: Ctx, next: Rec[]): Done => { const ch = c.s.commit(c.w.me, next); return ch.ops.length ? { ok: true, change: ch.at } : nothing; };
/** What became of the question about hours nobody knows. A yes writes the hours as told, and one Undo takes both back. Hours that are not in the last week, or not in order, are nobody's question. */
function gapAnswered(c: Ctx, x: Extract<Command, { do: 'gap' }>): Done {
  const old = c.s.find(GAPS), left = x.how === 'leave' ? gapsAsked(c).left + 1 : 0, mark: Thing = { ...(old ?? { id: GAPS, role: 'service' as const, name: 'gaps', by: c.w.me, via: 'worked' as const, made: c.now }), text: `${x.how === 'ask' ? '' : c.today} ${left}` };
  if (x.how !== 'yes') return save(c, [mark]);
  const at = /^([01]\d|2[0-3]):[0-5]\d$/, mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3), n = x.from && x.to && at.test(x.from) && at.test(x.to) ? mins(x.to) - mins(x.from) : 0;
  if (!x.day || n <= 0 || x.day >= c.today || x.day < addDays(c.today, -SEVEN)) return nothing;
  const done = save(c, [mark, { id: c.id(), act: 'do', by: c.w.me, via: 'said', state: 'done', text: T.week.worked, when: { day: x.day, start: wall(x.day, x.from!), minutes: n }, effects: [] }]); return { ...done, line: T.week.wrote(weekday(x.day), c.f.clock(x.from!), c.f.clock(x.to!)) };
}
export function timeTold(c: Ctx, x: Extract<Command, { do: 'gap' | 'appWord' | 'appsRight' }>): Done {
  if (x.do === 'gap') return gapAnswered(c, x); if (x.do === 'appWord') return save(c, wordFor(c, x.id, x.as));
  return save(c, [...c.s.things('service')].filter((t) => isApp(t) && t.guessed?.includes('parent')).map((t) => ({ ...t, guessed: t.guessed!.filter((g) => g !== 'parent') })));
}
