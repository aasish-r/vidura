// The line of something at home that stands in the days away: whose it is, and whom they can ask for it (ask-along.ts). No group, or nobody else in one: the line stands without a button.
import { type Happening, type Id, isDose, isWork, type Thing } from '@vidura/core';
import { nameOf } from './answers/rows.ts';
import type { Look } from './ahead.ts';
import type { Along } from './ask-along.ts';
import { happening } from './commands.ts';
import { A } from './ask-lines.ts';
import { type LookLine, type Seen, picked, pickKey } from './look-lines.ts';
import type { AheadLine } from './views/day.ts';
import type { Ctx } from './views/types.ts';

const lineOf = (row: Id): string => `ask:${row}`, wayOf = (x: { on: string; who: Id }): string => `${x.on}/${x.who}`;
/** Work has a line of its own, and so has whatever is with one person: nobody else can take that. Of a mere text nobody knows what it is. */
const forSomebody = (c: Ctx, h: Happening): boolean => { const t = c.s.find(h.thing); return !!t && !isWork(t) && !h.job && !h.about && !t?.about && !isDose(c.s, h); };
/** What comes on most days, as a pickup does, has no other day to go to: it is done by somebody, or not at all. A run twice a week finds another morning (look-own.ts). */
const mostDays = (t: Thing | undefined): boolean => t?.role === 'rhythm' && (t.rule?.every ?? 1) === 1 && (t.rule?.freq === 'day' || (t.rule?.freq === 'week' && (t.rule.on?.length ?? 0) > 3));
interface Askable { row: Id; hs: Happening[]; can: ReturnType<NonNullable<Ctx['groups']>['could']> }
function askable({ c, l, a }: Pick<Seen, 'c' | 'l' | 'a'>): Askable[] {
  if (!l.wants.some((w) => w.away)) return [];      // away, and not only off work: then they are not there for it
  const turns = new Map<Id, Happening[]>(); for (const id of [...a.clash.map((x) => x.id), ...a.own.filter((x) => !x.can && mostDays(c.s.find(x.thing))).map((x) => x.id)]) { const h = happening(c, id); if (!h || !forSomebody(c, h)) continue; const row = h.thing ?? h.id; turns.set(row, [...turns.get(row) ?? [], h]); }
  return [...turns].flatMap(([row, hs]) => { const can = c.groups?.could(hs.map((h) => h.id)) ?? []; return can.length ? [{ row, hs, can }] : []; });
}
/** The turns that a line here speaks of already, so that no other line names them again. */
export const inAskLine = (x: Pick<Seen, 'c' | 'l' | 'a'>): Set<Id> => new Set(askable(x).flatMap((y) => y.hs.map((h) => h.id)));
export function askLines(x: Seen): LookLine[] {
  const { c, l, say } = x;
  return askable(x).map(({ row, hs, can }): LookLine => {
    const of = hs.map((h) => h.id), name = nameOf(c.s, hs[0]), id = lineOf(row), way = picked(l, id), chosen = can.find((x) => wayOf(x) === way), twice = (x: { name: string }) => can.filter((y) => y.name === x.name).length > 1;
    const days = A.and(hs.map((h) => say.day(h.when.day))), hours = [...new Set(hs.map((h) => (h.when.start ? c.f.clock(h.when.start) : '')))], at = hours.length === 1 && hours[0] ? `${days}, ${hours[0]}` : days, groups = [...new Set((chosen ? [chosen] : can).map((x) => x.group))];
    return { id, area: 'home', name, more: A.goes(at, name, groups.length === 1 ? groups[0] : undefined), of: [row],
      ways: can.map((x) => ({ key: pickKey(id, wayOf(x)), label: twice(x) ? A.askIn(x.name, x.group) : A.ask(x.name), on: x === chosen })),
      ...(chosen ? { asks: { line: id, of, on: chosen.on, who: chosen.who }, andKeep: A.askLow(chosen.name) } : {}) };
  });
}
/** Once the plan is kept, its line says how it stands with each turn now, and no longer what was offered. */
export function askedNow(c: Ctx, l: Look, lines: AheadLine[]): AheadLine[] {
  return lines.map((x) => {
    const gave = (l.gave ?? []).filter((g) => g.line === x.id); if (!x.id.startsWith('ask:')) return x; const { ways: _, ...rest } = x;
    const said = gave.map((g) => ({ g, text: c.groups?.stands(g)?.text ?? A.yours() })), all = [...new Set(said.map((s) => s.text))], day = (id: Id) => { const h = happening(c, id); return h ? c.f.day(h.when.day, { from: c.today }) : ''; }, to = !gave.length ? A.yours() : all.length === 1 ? all[0] : said.map((s) => `${day(s.g.h)}: ${s.text}`).join(', ');
    return { ...rest, to, spoken: `${x.areaName}: ${x.name}, ${to}.` };
  });
}
export const asksOf = (lines: LookLine[]): Along[] => lines.flatMap((x) => x.asks ?? []);
