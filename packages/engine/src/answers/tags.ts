// The tags of a note, a task or a routine: what it has, and what it could have. One that names a person, a goal, a project or a note holds which one is meant (docs/decisions/260), and opens its page.
import { asTag, DIARY, isDose, isPlan, keptForThem, linksOf, MEDICINE, MEMORY, plansOf, planOf, tagKey, TAGS_MOST, type Id, type Thing, WORK } from '@vidura/core';
import type { TagSaid } from '@vidura/assistant';
import { same } from '../called.ts';
import type { Ctx } from '../views/types.ts';
import type { Tag } from '../views/notes.ts';
import { goTo } from './rows.ts';

export const canTag = (t: Thing | undefined): t is Thing => (t?.role === 'note' || t?.role === 'task' || (t?.role === 'rhythm' && !t.serves && t.give !== 'hold')) && !t.with && !t.sealed;
/** Words that mean something to Vidura. They are never taken for the name of a goal or a person. */
const OURS = [WORK, MEMORY, DIARY], ours = (k: string): string | undefined => OURS.find((w) => tagKey(w) === k);
/** Work, and every other word that is in use somewhere, the most used first. */
const others = (c: Ctx): string[] => { const n = new Map<string, { name: string; n: number }>(); for (const t of c.s.things()) if (canTag(t) && t.state !== 'dropped') for (const w of t.tagWords ?? []) { const k = tagKey(w), x = n.get(k); if (x) x.n++; else n.set(k, { name: w, n: 1 }); } n.delete(tagKey(WORK)); return [WORK, ...[...n.values()].sort((a, b) => b.n - a.n || (a.name < b.name ? -1 : 1)).map((x) => x.name)]; };
const people = (c: Ctx): Thing[] => c.s.things('person').filter((p) => p.id !== c.w.me && !p.with && p.state !== 'dropped' && !!p.name).sort((a, b) => (a.name + a.id < b.name + b.id ? -1 : 1));
/** Whom or what this word names. A note only where nothing else has the name and nobody uses it as a plain word. */
function named(c: Ctx, word: string, not: Id): Thing[] {
  const k = tagKey(word); if (ours(k)) return []; const all = [...people(c).filter((p) => same(p.name, word)), ...plansOf(c.s).filter((g) => tagKey(g.name) === k)];
  return all.length || others(c).some((w) => tagKey(w) === k) ? all : c.s.things('note').filter((n) => n.id !== not && !n.with && !keptForThem(n) && tagKey(n.name) === k);
}
const isWhat = (g: Thing | undefined): Pick<Tag, 'goal' | 'project' | 'person' | 'of'> => (!g ? {} : { of: g.id, ...(isPlan(g) ? { goal: true as const } : {}), ...(g.role === 'project' ? { project: true as const } : {}), ...(g.role === 'person' ? { person: true as const } : {}) });
/** Two of one name are told apart by who they are. */
const beside = (all: Thing[], x: Thing): { note?: string } => (x.text && all.some((y) => y !== x && tagKey(y.name) === tagKey(x.name)) ? { note: x.text } : {});
/** What it is about, where that is more than the one who speaks. It is said, and not tapped on or off. */
export const aboutOf = (c: Ctx, t: Thing): Thing | undefined => { const a = keptForThem(t) && t.about !== c.w.me ? c.s.find(t.about) : undefined; return a && a.name ? a : undefined; };
/** Where a tag leads: to the page of whom or what it names, or to everything that has it. */
const leads = (c: Ctx, t: Thing, word: string, x: Thing | undefined): Tag['go'] => (x ? goTo(c, x) ?? { to: 'notes', filter: x.id } : t.role === 'note' ? { to: 'notes', filter: `tag:${tagKey(word)}` } : { to: 'tasks', filter: `tag:${tagKey(word)}` });
export function tagsOf(c: Ctx, t: Thing): Tag[] {
  const plans = plansOf(c.s), up = c.s.find(t.parent), links = linksOf(c.s, t), about = aboutOf(c, t), known = [...people(c), ...plans], seen = new Set<string>(), out: Tag[] = [];
  const add = (name: string, on: boolean, x?: Thing, fixed?: true) => { const k = x ? x.id : tagKey(name); if (!k || seen.has(k)) return; seen.add(k); out.push({ name, on, ...isWhat(x), ...(x ? beside(known, x) : {}), ...(fixed ? { fixed } : {}), ...(on ? { go: leads(c, t, name, x) } : {}) }); };
  const plan = (word: string) => (tagKey(word) === tagKey(MEMORY) ? undefined : plans.find((g) => tagKey(g.name) === tagKey(word)));
  if (keptForThem(t)) add(MEMORY, true); if (about) add(about.name, true, about, true); if (isPlan(up)) add(up.name, true, up); for (const x of links) add(x.name, true, x); for (const w of t.tagWords ?? []) add(w, true, plan(w));
  for (const g of plans) add(g.name, false, g); for (const p of people(c)) add(p.name, false, p); for (const w of [...t.role === 'note' ? [MEMORY] : [], ...others(c).filter((w) => tagKey(w) !== tagKey(MEMORY)).slice(0, 12)]) add(w, false, plan(w)); return out;
}
/** Put on, or taken off. A goal that it hung on from the beginning is taken off by the same tap. More than one could be meant: nothing is written, and they come back to be asked about. */
export function tagged(c: Ctx, t: Thing, name: string, on: boolean, of?: Id): Thing | { which: { id: Id; name: string; note?: string }[] } | undefined {
  const word = asTag(name), k = tagKey(word), words = t.tagWords ?? [], links = linksOf(c.s, t), up = c.s.find(t.parent), next: Thing = { ...t }, put = (f: 'tagWords' | 'linkWords', all: string[]) => { if (all.length) next[f] = all; else delete next[f]; };
  if (!on) {
    const x = of ? c.s.find(of) : undefined, hangs = isPlan(up) && (up === x || tagKey(up.name) === k), rest = links.filter((l) => l !== x && tagKey(l.name) !== k), left = words.filter((w) => tagKey(w) !== k);
    if (!hangs && rest.length === links.length && left.length === words.length) return undefined; if (left.length !== words.length) put('tagWords', left); if (rest.length !== links.length) put('linkWords', rest.map((l) => l.id)); if (hangs) delete next.parent; return next;
  }
  if (words.length + links.length >= TAGS_MOST) return undefined;
  const all = of ? [c.s.find(of)].filter((x): x is Thing => !!x && x.id !== t.id && !x.with && !x.sealed && ((x.role === 'person' && x.id !== c.w.me) || (x.role === 'note' && !keptForThem(x)) || isPlan(x))) : word ? named(c, word, t.id) : []; if (of && !all.length) return undefined;
  if (all.length > 1) return { which: all.map((x) => ({ id: x.id, name: x.name, ...beside(all, x) })) };
  const [x] = all; if (x) { if (x === up || x === aboutOf(c, t) || links.includes(x) || (isPlan(x) && words.some((w) => tagKey(w) === tagKey(x.name)))) return undefined; put('linkWords', [...links.map((l) => l.id), x.id]); return next; }
  if (!word || words.some((w) => tagKey(w) === k)) return undefined; put('tagWords', [...words, ours(k) ?? word]); return next;
}
/** A goal under another name keeps the tags that stood for it by its name alone: from now on they hold which goal is meant. Where another goal keeps the old name they stay. Work stays too, or the hours of work would lose what is laid into them. */
export const renamedTags = (c: Ctx, was: Thing, name: string): Thing[] => (!isPlan(was) || tagKey(was.name) === tagKey(name) || plansOf(c.s).some((g) => g.id !== was.id && tagKey(g.name) === tagKey(was.name)) ? [] : [...c.s.things()].filter((t) => canTag(t) && t.tagWords?.some((w) => tagKey(w) === tagKey(was.name))).map((t) => {
  const left = t.tagWords!.filter((w) => tagKey(w) !== tagKey(was.name) || !!ours(tagKey(w))), next: Thing = { ...t, linkWords: [...new Set([...t.linkWords ?? [], was.id])] }; if (left.length) next.tagWords = left; else delete next.tagWords; return next; }));
/** What a list is put together by: the goal it belongs to, whom and what its tags name, and each other word. */
export const tagShelves = (c: Ctx, t: Thing): { key: string; name: string }[] => {
  const plans = plansOf(c.s), at = planOf(c.s, t), links = linksOf(c.s, t).filter((x) => x.id !== at?.id).map((x) => ({ key: x.id, name: x.name }));
  return [...(isDose(c.s, t) ? [MEDICINE] : []), ...t.tagWords ?? []].flatMap((w) => { const g = tagKey(w) === tagKey(MEMORY) ? undefined : plans.find((x) => tagKey(x.name) === tagKey(w)); return g?.id === at?.id && g ? [] : [g ? { key: g.id, name: g.name } : { key: `tag:${tagKey(w)}`, name: w }]; }).concat(links);
};
/** The tag that a list of notes is open under: what is written there has it too. */
export const tagUnder = (c: Ctx, filter: string | undefined): string | undefined => { const k = filter?.startsWith('tag:') ? filter.slice(4) : ''; return k ? ours(k) ?? others(c).find((w) => tagKey(w) === k) : undefined; };
/** What a tag that somebody says would do. Nothing is written by it. One that is in use is found whatever its capitals are, and a new one begins with a capital like the others. */
export function tagTold(c: Ctx, id: Id, said: string, on: boolean, of?: Id): TagSaid {
  const t = c.s.find(id), h = t ? undefined : c.s.get(id), word = asTag(said), k = tagKey(word), name_ = c.s.find(of)?.name ?? ours(k) ?? named(c, word, id)[0]?.name ?? others(c).find((w) => tagKey(w) === k), name = name_ ?? word.replace(/^\p{Ll}/u, (x) => x.toUpperCase());
  const thing = t?.name ?? (h && 'text' in h ? h.text : undefined) ?? '', is = { thing, name, ...(t?.role === 'note' && !keptForThem(t) ? { isNote: true as const } : {}) }; if (!canTag(t) || !word) return { ...is, also: [], no: 'kind' };
  const has = tagsOf(c, t).filter((x) => x.on && !x.fixed && tagKey(x.name) !== tagKey(MEMORY)), also = has.filter((x) => tagKey(x.name) !== k).map((x) => x.name), next = tagged(c, t, name, on, of);
  return { ...is, also, ...(next && 'which' in next ? { which: next.which } : {}), ...(next ? {} : { no: !on ? 'hasnt' as const : also.length < has.length ? 'has' as const : 'full' as const }), ...(on && !name_ ? { fresh: true as const } : {}) };
}
