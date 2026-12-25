// A look ahead that nobody has answered. Nothing of it is in the plan, so it waits in the bell. What was taken on rings once on its last day, as the thing itself would; a question waits and does not ring (#148).
import { addDays, type Day, giveOf, type Id, isDose, isThing } from '@vidura/core';
import type { Reply } from './reply.ts';
import type { Ctx } from './views/types.ts';

/** At home by its words. Where that is wrong one tap on the page puts it right. */
export const HOME = /(?<!\p{L})(?:paint|balcony|kitchen|garden|house|home|flat|attic|cook\p{L}*|clean\p{L}*|laundry|ghar|safai|rasoi|casa|cocina|jard\p{L}*|cozinha|maison|cuisine|haus|wohnung|k[uü]che|garten|keller|cucina|giardino|amma|mum|mom|mamma|mam[aá]|maman|papa|dad|doctor|dentist|school play)(?!\p{L})/iu;
/** The look that is open on a page, if there is one. */
export const lookOn = (c: Ctx, turn: Id | undefined): NonNullable<Reply['look']> | undefined => { const of = (id: Id | undefined) => { const h = id ? c.s.get(id) : undefined; return h && !isThing(h) ? h.reply as Reply | undefined : undefined; }, on = of(turn)?.shows, r = on?.view === 'ahead' ? of(on.in.turn) : undefined, l = r?.look; return l && !l.left && !(l.kept && !!(l.change ?? r!.change) && !c.s.undone((l.change ?? r!.change)!)) ? l : undefined; };
export interface OpenLook { id: Id; name: string; due: Day; ask?: true }
/** Nothing is on record for these days but hours of work and tablets: then "it fits" says nothing, and the page asks what else there is. What stands in a calendar that was read counts like anything else. */
export function knowsNothing(c: Ctx, until: Day, but: readonly Id[] = []): boolean {
  for (const h of c.s.between(c.today, until)) if (h.act === 'do' && h.state === 'planned' && !isDose(c.s, h) && giveOf(c.s, h) !== 'hold' && !but.includes(h.thing ?? h.id)) return false;
  return ![...c.s.things('task')].some((t) => t.state === 'open' && !t.gone && !but.includes(t.id) && !!t.due && t.due.day >= c.today && t.due.day <= until);
}
/** The last day that a look speaks of. */
export const lookUntil = (l: NonNullable<Reply['look']>): Day | undefined => [...l.wants.flatMap((w) => [w.due, ...(w.at ?? []).map((p) => p.start.slice(0, 10) as Day)]), l.way === 'later' ? l.later : undefined].filter((d): d is Day => !!d).sort().at(-1);
/** The page waits for what else there is: nothing is known, or one thing was told on it and nobody has said that this was all. */
export const asksElse = (c: Ctx, l: NonNullable<Reply['look']>): boolean => !!l.told || knowsNothing(c, lookUntil(l) ?? c.today, l.wants.map((w) => w.id));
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
