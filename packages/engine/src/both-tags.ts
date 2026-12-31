// Tags that two devices put on one record before they met: all of them stand (docs/decisions/233). Of a person's words the store keeps every version and shows the newest; of tags nobody would see the other one, and what is work would be none.
import { EVENED, type Id, tagKey } from '@vidura/core';
import type { Ctx } from './views/types.ts';

/** Each record on which a tag stands that is not shown, with all it is to have. */
export function tagsApart(c: Ctx): { id: Id; tags: string[] }[] {
  return [...c.s.things()].flatMap((t) => {
    if (t.with || t.sealed || !['note', 'task', 'rhythm'].includes(t.role)) return []; const other = c.s.versions(t.id, 'tagWords'); if (!other.length) return [];
    const tags = [...t.tagWords ?? []], has = new Set(tags.map(tagKey)); for (const { v } of other) if (Array.isArray(v)) for (const w of v) if (typeof w === 'string' && !has.has(tagKey(w))) { has.add(tagKey(w)); tags.push(w); }
    return tags.length > (t.tagWords?.length ?? 0) ? [{ id: t.id, tags }] : [];
  });
}
export const allTags = (c: Ctx): void => { for (const { id, tags } of tagsApart(c)) c.s.settle('vidura', id, 'tagWords', tags, EVENED); };
