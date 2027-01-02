// What was told so far for a plan: a goal, a project, or a piece of work that was taken on. One sum for each currency, never added up, and every entry leads to its own page (entry.ts), where it can be forgotten.
// The page of a task needs this at every opening, so nothing stands here that only the pages of money need.
import { type Happening, type Id, isMoney } from '@vidura/core';
import type { Sum } from '@vidura/assistant';
import { cleanName } from '@vidura/money/clean-name';
import type { Row } from '../api.ts';
import { L } from '../lines.ts';
import type { Ctx } from '../views/types.ts';

const own = (h: Happening, id: Id) => h.effects.find((e) => e.thing === id && e.kind === 'serves' && isMoney(e.unit));
export const entriesFor = (c: Ctx, id: Id): Happening[] => c.s.touching(id).filter((h) => h.state === 'done' && !!own(h, id)).map((h) => ({ h, at: `${h.when.day} ${c.s.wrote(h.id, 'act') ?? ''} ${h.id}` })).sort((a, b) => (b.at < a.at ? -1 : 1)).map((x) => x.h);
export function sums(id: Id, of: Happening[]): [string, { n: number; times: number }][] { const by = new Map<string, { n: number; times: number }>(); for (const h of of) { const e = own(h, id)!, was = by.get(e.unit!) ?? { n: 0, times: 0 }; by.set(e.unit!, { n: was.n + e.n!, times: was.times + 1 }); } return [...by]; }
const rowsOf = (c: Ctx, id: Id, of: Happening[]): Row[] => of.slice(0, 30).map((h) => ({ id: h.id, name: cleanName(h.text ?? '') || L.moneySpent, right: `${c.f.money(own(h, id)!.n!, own(h, id)!.unit!)}, ${c.f.day(h.when.day, { from: c.today })}`, go: { to: 'line' as const, id: h.id } }));

/** For the page of a piece of work: the sum as one of its facts, and the entries under it. Nothing where nothing was told. */
export function paidOn(c: Ctx, id: Id): { sum: string; rows: Row[] } | undefined { const of = entriesFor(c, id); return of.length ? { sum: sums(id, of).map(([u, x]) => c.f.money(x.n, u)).join(', '), rows: rowsOf(c, id, of) } : undefined; }
/** For the answer to "How much have I spent on the website?": each currency by itself, two are never added up. */
export const spentOn = (c: Ctx, p: { id: Id; name: string }): Sum[] => sums(p.id, entriesFor(c, p.id)).map(([u, x]) => ({ value: c.f.money(x.n, u), kind: 'an amount', covers: p.name, of: [p.id] }));
