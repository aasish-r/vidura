// Tags that two devices put on one record before they met: all of them stand (docs/decisions/233). Of a person's words the store keeps every version and shows the newest; of tags nobody would see the other one, and what is work would be none.
import { EVENED, type Id, tagKey } from '@vidura/core';
import type { Ctx } from './views/types.ts';

const FIELDS = ['tagWords', 'linkWords'] as const;
/** Each record on which a tag stands that is not shown, with all it is to have. */
export function tagsApart(c: Ctx): { id: Id; f: (typeof FIELDS)[number]; tags: string[] }[] {
  return [...c.s.things()].flatMap((t) => (t.with || t.sealed || !['note', 'task', 'rhythm'].includes(t.role) ? [] : FIELDS.flatMap((f) => {
    const other = c.s.versions(t.id, f), key = f === 'tagWords' ? tagKey : (id: string) => c.s.next(id); if (!other.length) return [];
    const tags = [...t[f] ?? []], has = new Set(tags.map(key)); for (const { v } of other) if (Array.isArray(v)) for (const w of v) if (typeof w === 'string' && !has.has(key(w))) { has.add(key(w)); tags.push(w); }
    return tags.length > (t[f]?.length ?? 0) ? [{ id: t.id, f, tags }] : [];
  })));
}
export const allTags = (c: Ctx): void => { for (const { id, f, tags } of tagsApart(c)) c.s.settle('vidura', id, f, tags, EVENED); };
