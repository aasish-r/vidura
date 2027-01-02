// The line of something at home that stands in the days away: whose it is, and whom they can ask for it (ask-along.ts). No group, or nobody else in one: the line stands without a button.
import { type Happening, type Id, isDose, taggedAs } from '@vidura/core';
import { nameOf } from './answers/rows.ts';
import type { Look } from './ahead.ts';
import type { Along } from './ask-along.ts';
import { happening } from './commands.ts';
import { A } from './ask-lines.ts';
import { forWork } from './look-work.ts';
import { type LookLine, type Seen, picked, pickKey } from './look-lines.ts';
import type { AheadLine } from './views/day.ts';
import type { Ctx } from './views/types.ts';

const lineOf = (row: Id): string => `ask:${row}`, wayOf = (x: { on: string; who: Id }): string => `${x.on}/${x.who}`;
/** Work has a line of its own. Of a mere text nobody knows what it is. */
const forSomebody = (c: Ctx, h: Happening): boolean => { const t = c.s.find(h.thing); return !!t && !forWork(t) && !h.job && !isDose(c.s, h); };
/** "Thursday 11 and Friday 12, 15:30" */
const whenOf = (c: Ctx, hs: Happening[], day: (d: Happening['when']['day']) => string): string => { const days = A.and(hs.map((h) => day(h.when.day))), hours = [...new Set(hs.map((h) => (h.when.start ? c.f.clock(h.when.start) : '')))]; return hours.length === 1 && hours[0] ? `${days}, ${hours[0]}` : days; };
interface Askable { row: Id; hs: Happening[]; can: ReturnType<NonNullable<Ctx['groups']>['could']>; /** It is not fixed: nobody knows yet whether it goes along. */ own: boolean }
function askable({ c, l, a }: Pick<Seen, 'c' | 'l' | 'a'>): Askable[] {
  if (!l.wants.some((w) => w.away)) return [];      // away, and not only off work: then they are not there for it
  const turns = new Map<Id, Happening[]>(), own = new Set(a.own.filter((x) => !x.can).map((x) => x.id)); for (const id of [...a.clash.map((x) => x.id), ...own]) { const h = happening(c, id); if (!h || !forSomebody(c, h)) continue; turns.set(h.thing!, [...turns.get(h.thing!) ?? [], h]); }
  // What comes more than once in those days, as a pickup does, or what they call Home themselves. Anything else, a class or a call with Amma, is asked about without somebody else in it (look-own.ts).
  return [...turns].filter(([row, hs]) => hs.length > 1 || taggedAs(c.s.find(row)!, 'Home')).flatMap(([row, hs]) => { const can = c.groups?.could(hs.map((h) => h.id)) ?? []; return can.length ? [{ row, hs, can, own: hs.some((h) => own.has(h.id)) }] : []; });
}
/** The turns that a line here speaks of already, so that no other line names them again. */
export const inAskLine = (x: Pick<Seen, 'c' | 'l' | 'a'>): Set<Id> => new Set(askable(x).flatMap((y) => y.hs.map((h) => h.id)));
export function askLines(x: Seen): LookLine[] {
  const { c, l, say } = x;
  return askable(x).map(({ row, hs, can, own }): LookLine => {
    const of = hs.map((h) => h.id), name = nameOf(c.s, hs[0]), id = lineOf(row), way = picked(l, id), chosen = can.find((x) => wayOf(x) === way), twice = (x: { name: string }) => can.filter((y) => y.name === x.name).length > 1;
    const at = whenOf(c, hs, (d) => say.day(d)), groups = [...new Set((chosen ? [chosen] : can).map((x) => x.group))];
    return { id, area: 'home', name, more: A.goes(at, name, groups.length === 1 ? groups[0] : undefined), of: [row],
      ways: [...can.map((x) => ({ key: pickKey(id, wayOf(x)), label: twice(x) ? A.askIn(x.name, x.group) : A.ask(x.name), on: x === chosen })), ...(own && !chosen ? [{ key: `stay:${row}`, label: say('ownCan'), on: false }] : [])],
      ...(chosen ? { asks: { line: id, of, on: chosen.on, who: chosen.who }, andKeep: A.askLow(chosen.name) } : {}) };
  });
}
/** Once the plan is kept, its line says how it stands with each turn now, and no longer what was offered. */
export function askedNow(c: Ctx, l: Look, lines: AheadLine[]): AheadLine[] {
  return lines.map((x) => {
    const gave = (l.gave ?? []).filter((g) => g.line === x.id); if (!x.id.startsWith('ask:')) return x; const { ways: _, more: __, ...rest } = x;
    const said = gave.map((g) => ({ g, text: c.groups?.stands(g)?.text ?? A.yours() })), all = [...new Set(said.map((s) => s.text))], day = (id: Id) => { const h = happening(c, id); return h ? c.f.day(h.when.day, { from: c.today }) : ''; }, to = !gave.length ? A.yours() : all.length === 1 ? all[0] : said.map((s) => `${day(s.g.h)}: ${s.text}`).join(', ');
    const on = gave.length ? c.groups?.all().find((g) => g.id === gave[0].on) : undefined, hs = gave.flatMap((g) => happening(c, g.h) ?? []);
    return { ...rest, ...(on && hs.length ? { more: A.went(whenOf(c, hs, (d) => c.f.day(d, { from: c.today })), x.name, on.called || on.name) } : {}), to, spoken: `${x.areaName}: ${x.name}, ${to}.` };
  });
}
/** The plan was taken back, and somebody had said yes to a part of it by then: it stands on the page for as long as it is so, for whoever did not hear it at the Undo. */
export function stillWith(c: Ctx, l: Look): string | undefined {
  const all = (l.gave ?? []).flatMap((g) => { const x = c.groups?.stands(g), h = happening(c, g.h), on = c.groups?.all().find((y) => y.id === g.on); return x?.how === 'taken' && h && on ? [{ who: x.name, what: `${nameOf(c.s, h)}, ${c.f.day(h.when.day, { from: c.today })}`, group: on.called || on.name }] : []; });
  return all.length ? A.tookIt(all) : undefined;
}
export const asksOf = (lines: LookLine[]): Along[] => lines.flatMap((x) => x.asks ?? []);
