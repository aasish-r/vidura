// What was told so far for a plan: a goal, a project, or a piece of work that was taken on. One sum for each currency, never added up, and every entry leads to its own page, where it can be forgotten.
import { type Happening, type Id, isMoney } from '@vidura/core';
import type { Row } from '../api.ts';
import { P } from '../further-lines.ts';
import type { Ctx } from '../views/types.ts';

const own = (h: Happening, id: Id) => h.effects.find((e) => e.thing === id && e.kind === 'serves' && isMoney(e.unit));
const entriesFor = (c: Ctx, id: Id): Happening[] => c.s.touching(id).filter((h) => h.state === 'done' && !!own(h, id)).map((h) => ({ h, at: `${h.when.day} ${c.s.wrote(h.id, 'act') ?? ''} ${h.id}` })).sort((a, b) => (b.at < a.at ? -1 : 1)).map((x) => x.h);
function sums(id: Id, of: Happening[]): [string, { n: number; times: number }][] { const by = new Map<string, { n: number; times: number }>(); for (const h of of) { const e = own(h, id)!, was = by.get(e.unit!) ?? { n: 0, times: 0 }; by.set(e.unit!, { n: was.n + e.n!, times: was.times + 1 }); } return [...by]; }
const rowsOf = (c: Ctx, id: Id, of: Happening[]): Row[] => of.slice(0, 30).map((h) => ({ id: h.id, name: h.text || P.moneySpent, right: `${c.f.money(own(h, id)!.n!, own(h, id)!.unit!)}, ${c.f.day(h.when.day, { from: c.today })}`, go: { to: 'line' as const, id: h.id } }));

export function paidFor(c: Ctx, id: Id): Row[] { const of = entriesFor(c, id); return [...sums(id, of).map(([u, x]) => ({ id: `money:${u}`, name: P.moneySpent, right: `${c.f.money(x.n, u)}, ${c.f.count(x.times, 'entry', 'entries')}` })), ...rowsOf(c, id, of)]; }
/** For the page of a piece of work: the sum as one of its facts, and the entries under it. Nothing where nothing was told. */
export function paidOn(c: Ctx, id: Id): { sum: string; rows: Row[] } | undefined { const of = entriesFor(c, id); return of.length ? { sum: sums(id, of).map(([u, x]) => c.f.money(x.n, u)).join(', '), rows: rowsOf(c, id, of) } : undefined; }
