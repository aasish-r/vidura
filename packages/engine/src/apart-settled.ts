// Which of two facts is right was answered under the bell. Fetched with that answer: an opening does not need it.
import type { Id, Rec, Thing } from '@vidura/core';
import { BOTH, doubts, given, settledOf } from './apart.ts';
import { L } from './lines.ts';
import type { Ctx } from './views/types.ts';

/** What to write once it was said. The others stay as history. With "both" each stands by itself, and nobody asks again. */
export function settled(c: Ctx, id: Id, option: string): Rec[] {
  const d = doubts(c).find((x) => x.id === id); if (!d) return []; const back = (t: Thing, more: object = {}) => ({ ...t, state: undefined, closed: undefined, ...more }) as unknown as Thing;
  if (d.is === 'whose') return d.owners!.includes(option) ? given(c, d.all[0], option) : [];
  // Kept beside them: these two were looked at, and both are right.
  const looked = d.all.flatMap((a, i) => d.all.slice(i + 1).map((b): Thing => ({ id: settledOf(a.id, b.id), role: 'service', name: L.apartBoth, by: c.w.me, via: 'said', made: c.now })));
  if (option === BOTH) return d.is === 'against' ? looked : [...d.all.map((t) => back(t, { replaces: undefined })), ...looked];
  const once = looked.flatMap((m) => { const was = c.s.find(m.id); return was ? [{ ...was, gone: true as const }] : []; });
  return d.all.some((t) => t.id === option) ? [...d.all.map((t) => (t.id === option ? back(t) : { ...t, state: 'dropped' as const, closed: c.now })), ...once] : [];
}
