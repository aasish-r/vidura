// Where a sealed fact stands among the records. There is one of each kind, and its id says which kind.
import type { Id, Store, Thing } from '@vidura/core';

/** The sealed fact of this kind, if there is one, and the id for the next. What was forgotten stays forgotten under its id for good, so a fact that is sealed after that needs a new one. */
export function sealedAt(s: Store, kind: string): { id: Id; thing?: Thing } {
  let thing: Thing | undefined;
  for (let n = 1; ; n++) { const id = n === 1 ? `sealed:${kind}` : `sealed:${kind}:${n}`, live = s.find(id); if (live) thing = live; else if (!s.recs.has(id) && !s.forgotten.has(id)) return thing ? { id: thing.id, thing } : { id }; }
}
