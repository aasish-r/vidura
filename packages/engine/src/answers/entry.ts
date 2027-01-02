// The money of a goal on its page, and one payment on a page of its own. Fetched with the pages of money and not at an opening (further.ts).
import { homeUnit, type Happening, type Id, isMoney, isThing, type Rec } from '@vidura/core';
import type { Row } from '../api.ts';
import { payment, ways } from '../deleting.ts';
import { L } from '../lines.ts';
import { M } from '../money-lines.ts';
import { mailsOf } from '../behind.ts';
import type { TrackViews } from '../views/track.ts';
import type { Ctx } from '../views/types.ts';
import { entriesFor, sums } from './paid.ts';
import { goTo, nameOf, spent } from './rows.ts';

/** For the page of a goal or a project: one row for each currency. It leads to its entries, and each of those to its own page. */
export const paidFor = (c: Ctx, id: Id): Row[] => sums(id, entriesFor(c, id)).map(([u, x]) => ({ id: u === homeUnit(c.s) ? 'money' : `money:${u}`, name: L.moneySpent, right: `${c.f.money(x.n, u)}, ${c.f.count(x.times, 'entry', 'entries')}`, go: { to: 'entries' as const, line: id } }));
/** What one entry moved: the sum of it, whichever way it went. */
const movedBy = (h: Happening): { n: number; unit: string } | undefined => { const e = h.effects.find((x) => x.kind === 'serves' && isMoney(x.unit)); return e ? { n: Math.abs(e.n!), unit: e.unit! } : spent(h); };   // what was paid from two accounts has two parts, and the list adds them
const entryName = (c: Ctx, h: Happening): string => nameOf(c.s, h) || c.s.find(h.effects.find((e) => e.kind === 'moves' && e.n! > 0)?.thing)?.name || L.moneySpent;
/** One payment, as it was kept: its sum, its day and what it was for. Nothing is added up, and it can be forgotten here (#142). */
export function entryPage(c: Ctx, h: Rec | undefined, ask: string): TrackViews['line']['out'] | undefined {
  if (!h || isThing(h) || h.gone || h.act !== 'do') return undefined; const m = movedBy(h); if (!m) return undefined;
  const plan = c.s.find(h.effects.find((e) => e.kind === 'serves' && isMoney(e.unit))?.thing), who = c.s.find(h.about)?.name;
  // Whose money it was: the account, and its page says more of it.
  const links = h.effects.flatMap((e): Row[] => { const t = e.kind === 'moves' || e.thing.startsWith('place:') ? c.s.find(e.thing) : undefined; return t?.line && (['account', 'loan', 'fund'].includes(t.line.kind ?? '') || t.id.startsWith('place:')) && !t.about ? [{ id: t.id, name: e.kind === 'uses' ? t.name : (e.n! < 0 ? M.leftFrom : M.cameTo)(t.name), go: { to: 'line', id: t.id } }] : []; });
  const name = c.names?.here(h), mails = mailsOf(c, h).slice(0, 3);
  return { title: entryName(c, h), ...(mails.length ? { mails } : {}), ...(name ? { name } : {}), ...(links.length ? { links } : {}), ...(c.mailPay?.(h) ? { mailed: c.mailPay(h)! } : {}), text: [c.f.money(m.n, m.unit), who, c.f.day(h.when.day, { long: true, from: c.today })].filter(Boolean).join(', '), list: [], ...(plan && goTo(c, plan) ? { parent: { name: plan.name, go: goTo(c, plan)! } } : {}), ...(payment(c, h) ? { del: ways(c, h.id)!, ...(c.model === 'yes' ? { note: M.putRight } : {}) } : { forget: { id: h.id, ask } }) };
}
