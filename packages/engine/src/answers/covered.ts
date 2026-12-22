// Which days the papers of an account cover. A statement says nothing about the days before it, after it or between two of them, so those are named.
import { addDays, type Day, type Id, isThing, type Thing } from '@vidura/core';
import type { Ctx } from '../views/types.ts';
import { spoken } from '../format.ts';
import { L } from '../lines.ts';

/** Two days as a stretch, in the words of the paper that was filed: Mon 7 to Fri 11. */
export const stretch = (c: Ctx, a: Day, b: Day): string => (a === b ? spoken(c.f, a, c.today) : `${c.f.day(a, { from: c.today })} ${L.paper.to} ${c.f.day(b, { from: c.today })}`);

interface Paper { from: Day; to: Day; loose: boolean }                                  // loose: it left no opening balance, so its first day is not known
function papersOn(c: Ctx, account: Id): Paper[] {
  const reads = new Map<Id, Day[]>(), lines = new Map<Id, Day[]>(), add = (m: Map<Id, Day[]>, id: Id, d: Day) => { m.set(id, [...(m.get(id) ?? []), d]); };
  for (const h of c.s.touching(account)) if (h.state === 'done') for (const f of h.from ?? []) if (f.as === 'statement') { const r = c.s.get(f.id); if (r && isThing(r) && r.role === 'file') add(h.act === 'reading' ? reads : lines, f.id, h.when.day); }
  return [...reads].map(([id, days]) => {
    days.sort(); const to = days.at(-1)!; if (days.length > 1) return { from: addDays(days[0], 1), to, loose: false };
    return { from: (lines.get(id) ?? []).sort()[0] ?? to, to, loose: true };
  }).sort((a, b) => (a.from < b.from ? -1 : 1));
}
/** The days from `from` to `until` that no paper covers. Nothing for an account that has no paper: then nothing was promised about any day. */
export function uncovered(c: Ctx, account: Id, from: Day, until: Day): { from: Day; to: Day }[] {
  const papers = papersOn(c, account), out: { from: Day; to: Day }[] = []; if (!papers.length) return out;
  let at = from;
  for (const p of papers) { if (p.to < at) continue; if (p.from > until) break; if (p.from > at && !p.loose) out.push({ from: at, to: addDays(p.from, -1) }); at = addDays(p.to, 1); }
  // What comes after the last paper is not covered either, and neither is the stretch before a later one.
  const next = papers.find((p) => p.from > until); if (at <= until && !next?.loose) out.push({ from: at, to: until });
  return out;
}
/** Said once for each account, in one sentence. */
export const uncoveredText = (c: Ctx, accounts: Thing[], from: Day, until: Day): string => accounts.flatMap((a) => {
  const all = uncovered(c, a.id, from, until); return all.length ? [L.noStatement(a.name, all.map((x) => stretch(c, x.from, x.to)).join(` ${L.paper.and} `))] : [];
}).join(' ');
