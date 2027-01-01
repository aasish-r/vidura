// The tags of a note, a task or a routine, as chips: what it has, and what it could have. Goals come first, because a tag with a goal's name is the link to it. Work is always there to be chosen.
import { asTag, isDose, isPlan, MEDICINE, plansOf, planOf, tagKey, TAGS_MOST, type Thing, WORK } from '@vidura/core';
import type { Ctx } from '../views/types.ts';
import type { Tag } from '../views/notes.ts';

export const canTag = (t: Thing | undefined): t is Thing => (t?.role === 'note' || t?.role === 'task' || (t?.role === 'rhythm' && !t.serves && t.give !== 'hold')) && !t.with && !t.sealed;
/** Work, and every other tag that is in use somewhere, the most used first. */
const others = (c: Ctx): string[] => { const n = new Map<string, { name: string; n: number }>(); for (const t of c.s.things()) if (canTag(t) && t.state !== 'dropped') for (const w of t.tagWords ?? []) { const k = tagKey(w), x = n.get(k); if (x) x.n++; else n.set(k, { name: w, n: 1 }); } n.delete(tagKey(WORK)); return [WORK, ...[...n.values()].sort((a, b) => b.n - a.n || (a.name < b.name ? -1 : 1)).map((x) => x.name)]; };
export function tagsOf(c: Ctx, t: Thing): Tag[] {
  const plans = plansOf(c.s), is = (name: string) => plans.find((g) => tagKey(g.name) === tagKey(name)), up = c.s.find(t.parent), on = [...isPlan(up) ? [up.name] : [], ...t.tagWords ?? []], seen = new Set<string>(), out: Tag[] = [];
  const add = (name: string, has: boolean) => { const k = tagKey(name); if (!k || seen.has(k)) return; seen.add(k); const g = has && isPlan(up) && tagKey(up.name) === k ? up : is(name); out.push({ name, on: has, ...(g ? { goal: true as const } : {}), ...(g?.role === 'project' ? { project: true as const } : {}) }); };
  for (const x of on) add(x, true); for (const g of plans) add(g.name, false); for (const x of others(c).slice(0, 12)) add(x, false); return out;
}
/** Put on, or taken off. A goal that it hung on from the beginning is taken off by the same tap. */
export function tagged(c: Ctx, t: Thing, name: string, on: boolean): Thing | undefined {
  const word = asTag(name), k = tagKey(word), had = t.tagWords ?? [], up = c.s.find(t.parent), hangs = isPlan(up) && tagKey(up.name) === k; if (!word) return undefined;
  if (on) return hangs || had.some((w) => tagKey(w) === k) || had.length >= TAGS_MOST ? undefined : { ...t, tagWords: [...had, k === tagKey(WORK) ? WORK : plansOf(c.s).find((g) => tagKey(g.name) === k)?.name ?? word] };
  const left = had.filter((w) => tagKey(w) !== k); if (!hangs && left.length === had.length) return undefined;
  const next: Thing = { ...t }; if (left.length) next.tagWords = left; else delete next.tagWords;
  if (hangs) delete next.parent; return next;
}
/** A goal under another name takes the tags along that link to it. Where another goal keeps the old name they stay. Work stays too, or the hours of work would lose what is laid into them: the new name comes beside it. */
export const renamedTags = (c: Ctx, was: Thing, name: string): Thing[] => (!isPlan(was) || tagKey(was.name) === tagKey(name) || plansOf(c.s).some((g) => g.id !== was.id && tagKey(g.name) === tagKey(was.name)) ? [] : [...c.s.things()].filter((t) => canTag(t) && t.tagWords?.some((w) => tagKey(w) === tagKey(was.name))).map((t) => ({ ...t, tagWords: t.tagWords!.flatMap((w) => (tagKey(w) !== tagKey(was.name) ? [w] : tagKey(w) === tagKey(WORK) ? [WORK, asTag(name)] : [asTag(name)])) })));
/** What a list is put together by: the goal it belongs to, and each tag that is no goal. */
export const tagShelves = (c: Ctx, t: Thing): { key: string; name: string }[] => { const plans = plansOf(c.s), at = planOf(c.s, t); return [...(isDose(c.s, t) ? [MEDICINE] : []), ...t.tagWords ?? []].flatMap((w) => { const g = plans.find((x) => tagKey(x.name) === tagKey(w)); return g?.id === at?.id && g ? [] : [g ? { key: g.id, name: g.name } : { key: `tag:${tagKey(w)}`, name: w }]; }); };
/** The tag that a list of notes is open under: what is written there has it too. */
export const tagUnder = (c: Ctx, filter: string | undefined): string | undefined => { const k = filter?.startsWith('tag:') ? filter.slice(4) : ''; return k ? others(c).find((w) => tagKey(w) === k) : undefined; };
