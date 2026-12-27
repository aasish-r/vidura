// "Take out" for what statements brought (#186): exactly that goes, and what the person said or changed, or a mail told, stays. As one change, so that one Undo brings it back. Fetched with the tap.
// Whoever files a paper writes all of it in one change, and the record of the paper stands in it. So its stamp says of every field whether a paper wrote it, also years later, when the old values have left the history.
import { type Happening, type Id, isThing, type Rec, type Thing } from '@vidura/core';
import { PHONE } from './by-whom.ts';
import { byPaper } from './past.ts';
import type { Ctx } from './views/types.ts';

type Next = Rec | { id: Id; gone: true };
const FIELDS = ['when', 'effects', 'text', 'thing', 'state'] as const;
export const OUT = 'Taken out, the papers too. What you said or changed yourself is still here, and so is what a mail told. You can hand a statement over again.';

export function papersOut(c: Ctx): Next[] {
  const all = [...c.s.haps()].filter((h) => h.from?.some(byPaper)), papers = new Set(all.flatMap((h) => h.from!.filter(byPaper).map((s) => s.id))), src = (id: Id, f: string) => c.s.regs.get(id)?.[f]?.src;
  const stamps = new Set([...papers].flatMap((id) => src(id, 'role') ?? [])), printed = (id: Id, f: string): boolean => stamps.has(src(id, f) ?? '');
  /** A field that somebody wrote after the record was made, and no paper: it is theirs. Where nobody can say who it was, it is taken for theirs, and stays. */
  const own = (id: Id, f: string, made: 'act' | 'role'): boolean => { const s = src(id, f); return !!s && s !== src(id, made) && !stamps.has(s) && c.s.history.get(s)?.by !== PHONE; };
  /** What stood there before the first paper wrote it. Undefined when the history no longer says. */
  const before = (id: Id, f: string): { v: unknown } | undefined => { for (let s = src(id, f); s !== undefined;) { const x = c.s.history.get(s), o = x?.old ? undefined : x?.ops.find((y) => y.id === id && y.f === f); if (!o) return undefined; if (!stamps.has(o.wasSrc ?? '')) return { v: o.was }; s = o.wasSrc; } return undefined; };
  const back = <T extends Rec>(r: T, fields: readonly string[]): T => { const next = { ...r } as Record<string, unknown>; for (const f of fields) { const was = printed(r.id, f) ? before(r.id, f) : undefined; if (was?.v === undefined && was) delete next[f]; else if (was) next[f] = was.v; } return next as unknown as T; };

  const goes = new Set<Id>(papers), stays = new Map<Id, Happening>();
  for (const h of all) {
    const { from, ...bare } = h, rest = from!.filter((s) => !byPaper(s)), made = printed(h.id, 'act') || (h.via === 'read' && !rest.length && !stamps.size);
    if (made && !rest.length && !FIELDS.some((f) => own(h.id, f, 'act'))) { goes.add(h.id); continue; }     // a turn of something that repeats stands there again as its rule has it
    const next = { ...bare, ...(rest.length ? { from: rest } : {}) } as Happening; if (made || rest.some((s) => s.as !== 'said' && s.as !== 'note')) { stays.set(h.id, next); continue; }
    // It was there before the paper: planned, or said with another figure. A paper only ever makes something planned into something done, so that is known for good.
    const was = back(next, FIELDS); stays.set(h.id, printed(h.id, 'state') && was.state === 'done' ? { ...was, state: 'planned' } : was);
  }
  const next: Next[] = [...stays.values()], left = (h: Happening): Happening | undefined => (goes.has(h.id) ? undefined : stays.get(h.id) ?? h), fields = (id: Id) => Object.keys(c.s.regs.get(id) ?? {}).filter((f) => f !== 'gone');
  // The task of a bill was ticked by the paper that showed it paid.
  for (const t of c.s.things('task')) if (t.state === 'done' && printed(t.id, 'state') && !c.s.touching(t.id).some((h) => !isThing(h) && h.thing === t.id && left(h)?.state === 'done')) next.push({ ...t, state: 'open' });
  for (const q of c.s.things('question')) if (q.state === 'open' && printed(q.id, 'role')) goes.add(q.id);
  // A line that a paper made goes when nothing that stays needs it. One that they named anew or gave a target stays. One goes only with another that stood on it, so they are looked at until none is left.
  const lines = c.s.things('line'), may = new Set(lines.filter((t) => printed(t.id, 'role') && !fields(t.id).some((f) => own(t.id, f, 'role'))).map((t) => t.id));
  const needs = (id: Id): boolean => c.s.touching(id).some((r) => { if (isThing(r as Rec)) return !goes.has(r.id) && !may.has(r.id); const h = left(r); return !!h && (h.thing === id || h.effects.some((e) => e.thing === id)); })
    || [...stays.values()].some((h) => h.effects.some((e) => e.thing === id)) || c.s.things().some((t) => t.id !== id && !goes.has(t.id) && !may.has(t.id) && (t.parent === id || t.serves === id || t.does?.some((e) => e.thing === id)));
  for (let more = true; more;) { more = false; for (const id of [...may]) if (needs(id)) { may.delete(id); more = true; } }
  for (const id of may) goes.add(id);
  // The last digits that a paper showed for an account that was there already.
  for (const t of lines) if (!goes.has(t.id) && !printed(t.id, 'role') && printed(t.id, 'ends')) { const was = back(t as Thing, ['ends']); if (was.ends?.join() !== t.ends?.join()) next.push(was); }
  return [...next, ...[...goes].filter((id) => c.s.get(id)).map((id) => ({ id, gone: true as const }))];
}
