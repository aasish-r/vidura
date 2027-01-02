// Tags are a person's own words on a note or a task. One that is called like a goal is the link to that goal: nothing else is written for it, so it holds also when the goal comes later (docs/decisions/230).
import { isMemory, type Thing } from './schema.ts';
import type { Store } from './store.ts';

export const TAG_LONG = 40, TAGS_MOST = 12;
/** As it is kept: without the sign in front, on one line. Empty: it is none. */
export const asTag = (x: string): string => x.normalize('NFC').replace(/\s+/g, ' ').trim().replace(/^#+\s*/, '').slice(0, TAG_LONG).trim();
export const tagKey = (x: string): string => asTag(x).toLowerCase();
export const isPlan = (t: Thing | undefined): t is Thing => t?.role === 'goal' || t?.role === 'project';
/** The one tag that is there from the start. The hours of work rest on it: only what has it is laid into them. Its word never changes (docs/decisions/233). */
export const WORK = 'Work';
/** What a medicine is called on the lists of tags. It is what the record says already (dose.ts), so nobody has to put it on, and nobody can lose it. */
export const MEDICINE = 'Medicine';
/** What a sentence gets that somebody only wanted to say: it is a note like any other, in their own words. The AI says which one that is, and no code guesses it. */
export const DIARY = 'Diary';
export const taggedAs = (t: Thing, name: string): boolean => !!t.tagWords?.some((w) => tagKey(w) === tagKey(name));
export const isDiary = (t: Thing | undefined): boolean => t?.role === 'note' && taggedAs(t, DIARY);
/** Is it work? The hours of work themselves are, and whatever has the tag. All the rest is the person's own. */
export const isWork = (t: Thing | undefined): boolean => !!t && (t.give === 'hold' || taggedAs(t, WORK));
/** The goals and projects a tag can stand for: one's own, and still going on. */
export const plansOf = (s: Store): Thing[] => s.things().filter((t) => isPlan(t) && !t.with && !t.sealed && t.state !== 'done' && t.state !== 'dropped').sort((a, b) => (a.name + a.id < b.name + b.id ? -1 : 1));
/** Whom and what its tags name, as they are called today. What is gone since is left out. */
export const linksOf = (s: Store, t: Thing): Thing[] => [...new Set((t.linkWords ?? []).map((id) => s.find(id)).filter((x): x is Thing => !!x && !x.with && !x.sealed))];
/** Does it carry the tag of this person, goal, project or note? A memory about somebody does by itself, and a plan also by its name, when the tag was there before it. */
export const carries = (s: Store, t: Thing, of: Thing): boolean => t.about === of.id || t.parent === of.id || linksOf(s, t).includes(of) || (isPlan(of) && taggedAs(t, of.name));
/** What a note or a task belongs to: what it hangs on, or else the first goal that one of its tags names. */
export function planOf(s: Store, t: Thing): Thing | undefined {
  const up = s.find(t.parent); if (isPlan(up)) return up; const on = linksOf(s, t).find(isPlan); if (on) return on; if (!t.tagWords?.length) return undefined;
  const all = plansOf(s); for (const w of t.tagWords) { const g = all.find((x) => tagKey(x.name) === tagKey(w)); if (g) return g; } return undefined;
}
/** All that Vidura knows, also what is no longer in use (`dropped`). */
export const memories = (s: Store): readonly Thing[] => s.things('note').filter(isMemory);
