// Where a sealed fact stands among the records. There is one of each kind, and its id says which kind.
import type { Id, Rec, Stamp, Store, Thing } from '@vidura/core';
import { SEALS } from './lines.ts';
import type { Ctx } from './views/types.ts';

/** The sealed fact of this kind, if there is one, and the id for the next. What was forgotten stays forgotten under its id for good, so a fact that is sealed after that needs a new one. */
export function sealedAt(s: Store, kind: string): { id: Id; thing?: Thing } {
  let thing: Thing | undefined;
  for (let n = 1; ; n++) { const id = n === 1 ? `sealed:${kind}` : `sealed:${kind}:${n}`, live = s.find(id); if (live) thing = live; else if (!s.recs.has(id) && !s.forgotten.has(id)) return thing ? { id: thing.id, thing } : { id }; }
}
/** The values of this kind that stand, the newest first. More than one: two devices sealed one each without knowing of the other, and the person has to say which is right. */
export function sealedValues(s: Store, kind: string): { id: Id; at: Stamp; locked: string }[] {
  const { id, thing } = sealedAt(s, kind), at = s.wrote(id, 'locked'); if (!thing?.locked || !at) return [];
  return [{ id, at, locked: thing.locked }, ...s.versions(id, 'locked').flatMap(({ at, v }) => (typeof v === 'string' ? [{ id, at, locked: v }] : []))];
}
/** The record of a sealed fact: that it is there, and never what it is. */
export function sealedLine(c: Ctx, kind: string, locked?: string): Rec { const at = sealedAt(c.s, kind); return { ...(at.thing ?? { id: at.id, role: 'known', name: SEALS[kind], about: c.w.me, by: c.w.me, via: 'said', made: c.now }), sealed: true, ...(locked ? { locked } : {}) }; }
