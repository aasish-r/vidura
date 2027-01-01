// What was told so far for a plan: a goal, a project, or a piece of work that was taken on. One sum for each currency, never added up, and every entry leads to its own page, where it can be forgotten.
import { homeUnit, type Happening, type Id, isMoney, isThing, type Rec } from '@vidura/core';
import type { Sum } from '@vidura/assistant';
import type { Row } from '../api.ts';
import { M } from '../money-lines.ts';
import type { TrackViews } from '../views/track.ts';
import type { Ctx } from '../views/types.ts';
import { payment, ways } from '../deleting.ts';
import { goTo, nameOf, spent } from './rows.ts';

const own = (h: Happening, id: Id) => h.effects.find((e) => e.thing === id && e.kind === 'serves' && isMoney(e.unit));
const entriesFor = (c: Ctx, id: Id): Happening[] => c.s.touching(id).filter((h) => h.state === 'done' && !!own(h, id)).map((h) => ({ h, at: `${h.when.day} ${c.s.wrote(h.id, 'act') ?? ''} ${h.id}` })).sort((a, b) => (b.at < a.at ? -1 : 1)).map((x) => x.h);
function sums(id: Id, of: Happening[]): [string, { n: number; times: number }][] { const by = new Map<string, { n: number; times: number }>(); for (const h of of) { const e = own(h, id)!, was = by.get(e.unit!) ?? { n: 0, times: 0 }; by.set(e.unit!, { n: was.n + e.n!, times: was.times + 1 }); } return [...by]; }
const rowsOf = (c: Ctx, id: Id, of: Happening[]): Row[] => of.slice(0, 30).map((h) => ({ id: h.id, name: h.text || M.moneySpent, right: `${c.f.money(own(h, id)!.n!, own(h, id)!.unit!)}, ${c.f.day(h.when.day, { from: c.today })}`, go: { to: 'line' as const, id: h.id } }));

/** For the page of a goal or a project: one row for each currency. It leads to its entries, and each of those to its own page. */
export const paidFor = (c: Ctx, id: Id): Row[] => sums(id, entriesFor(c, id)).map(([u, x]) => ({ id: u === homeUnit(c.s) ? 'money' : `money:${u}`, name: M.moneySpent, right: `${c.f.money(x.n, u)}, ${c.f.count(x.times, 'entry', 'entries')}`, go: { to: 'entries' as const, line: id } }));
/** For the page of a piece of work: the sum as one of its facts, and the entries under it. Nothing where nothing was told. */
export function paidOn(c: Ctx, id: Id): { sum: string; rows: Row[] } | undefined { const of = entriesFor(c, id); return of.length ? { sum: sums(id, of).map(([u, x]) => c.f.money(x.n, u)).join(', '), rows: rowsOf(c, id, of) } : undefined; }
/** For the answer to "How much have I spent on the website?": each currency by itself, two are never added up. */
export const spentOn = (c: Ctx, p: { id: Id; name: string }): Sum[] => sums(p.id, entriesFor(c, p.id)).map(([u, x]) => ({ value: c.f.money(x.n, u), kind: 'an amount', covers: p.name, of: [p.id] }));
/** What one entry moved: the sum of it, whichever way it went. */
const movedBy = (h: Happening): { n: number; unit: string } | undefined => { const e = h.effects.find((x) => x.kind === 'serves' && isMoney(x.unit)); return e ? { n: Math.abs(e.n!), unit: e.unit! } : spent(h); };   // what was paid from two accounts has two parts, and the list adds them
const entryName = (c: Ctx, h: Happening): string => nameOf(c.s, h) || c.s.find(h.effects.find((e) => e.kind === 'moves' && e.n! > 0)?.thing)?.name || M.moneySpent;
/** One payment, as it was kept: its sum, its day and what it was for. Nothing is added up, and it can be forgotten here (#142). */
export function entryPage(c: Ctx, h: Rec | undefined, ask: string): TrackViews['line']['out'] | undefined {
  if (!h || isThing(h) || h.gone || h.act !== 'do') return undefined; const m = movedBy(h); if (!m) return undefined;
  const plan = c.s.find(h.effects.find((e) => e.kind === 'serves' && isMoney(e.unit))?.thing), who = c.s.find(h.about)?.name;
  // Whose money it was: the account, and its page says more of it.
  const links = h.effects.flatMap((e): Row[] => { const t = e.kind === 'moves' || e.thing.startsWith('place:') ? c.s.find(e.thing) : undefined; return t?.line && (['account', 'loan', 'fund'].includes(t.line.kind ?? '') || t.id.startsWith('place:')) && !t.about ? [{ id: t.id, name: e.kind === 'uses' ? t.name : (e.n! < 0 ? M.leftFrom : M.cameTo)(t.name), go: { to: 'line', id: t.id } }] : []; });
  const name = c.names?.here(h);
  return { title: entryName(c, h), ...(name ? { name } : {}), ...(links.length ? { links } : {}), ...(c.mailPay?.(h) ? { mailed: c.mailPay(h)! } : {}), text: [c.f.money(m.n, m.unit), who, c.f.day(h.when.day, { long: true, from: c.today })].filter(Boolean).join(', '), list: [], ...(plan && goTo(c, plan) ? { parent: { name: plan.name, go: goTo(c, plan)! } } : {}), ...(payment(c, h) ? { del: ways(c, h.id)!, ...(c.model === 'yes' ? { note: M.putRight } : {}) } : { forget: { id: h.id, ask } }) };
}
