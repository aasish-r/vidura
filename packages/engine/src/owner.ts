// Whose medicine it is, for records from before 23 December: they had the owner only in their name, "Amma's Telma". It is read once from the record and never from a sentence (#192).
import { EVENED, fold, isDose, type Thing } from '@vidura/core';
import type { Ctx } from './views/types.ts';

/**
 * The person stands on the record from here on, where exactly one on record is called so. Nobody is made up from a name: "Women's multivitamin" belongs to nobody, and it stays as it is.
 * An hour goes with its line, or one medicine would belong to two people.
 */
export function owners(c: Ctx): void {
  const people = [...c.s.things('person')].filter((p) => p.id !== c.w.me && p.state !== 'dropped'), lines = new Map<string, string>(), set: Thing[] = [];
  const of = (t: Thing): string | undefined => { const said = /^(.+?)['’]s\s/u.exec(t.name)?.[1], hits = said ? people.filter((p) => fold(p.name) === fold(said) || fold(p.name.split(' ')[0]) === fold(said)) : []; return hits.length === 1 ? hits[0].id : undefined; };
  for (const t of c.s.things('line')) if (t.line?.unit === 'dose') { const about = t.about ?? of(t); if (about) lines.set(t.id, about); if (about && !t.about) set.push({ ...t, about }); }
  for (const t of c.s.things('rhythm')) if (!t.about && isDose(c.s, t)) { const about = t.serves ? lines.get(t.serves) : of(t); if (about) set.push({ ...t, about }); }
  if (set.length) c.s.commit('vidura', set, { say: EVENED });
}
