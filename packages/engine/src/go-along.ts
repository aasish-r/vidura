// Which memories go along with a sentence (docs/decisions/263): those of the people, goals and words it names, and the card that always goes. Chosen here, by names and by nothing else, with a fixed most.
// Never one that is not to be brought up, one that may hold a secret, a sealed thing, a note without the tag, or anything that a mail, a calendar, a statement or somebody else wrote.
import { carries, type Id, isThing, type Rec, plansOf, tagKey, type Thing, WORK } from '@vidura/core';
import { MOST } from '@vidura/assistant/jobs';
import type { Memory } from '@vidura/assistant/memories';
import { cardSent, live, facts } from './answers/known.ts';
import { outsider } from './answers/rows.ts';
import { called, says } from './called.ts';
import { hushed } from './hush.ts';
import { isQuiet, line, unsaid } from './quiet.ts';
import type { Ctx } from './views/types.ts';

const CARD = 6;
const plain = (s: string): string => ` ${s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()} `;
/** Does this text say the whole name, as words of its own? */
const holds = (text: string, name: string): boolean => { const n = plain(name); return n.trim().length > 1 && plain(text).includes(n); };
/** Was any of what it stands on, or of what it was written in the place of, written by somebody else, read by the phone, said in danger, or what a memory stands on that is not to be brought up? */
const foreign = (c: Ctx, t: Thing): boolean => { const not = (r: Rec | undefined): boolean => !!r && (r.via === 'read' || r.via === 'sent' || !!outsider(c, r) || hushed(r) || (isThing(r) && !!r.sealed)); return line(c, t).some((x) => not(x) || (x.from ?? []).some(({ id }) => not(c.s.get(id)) || unsaid(c, c.s.get(id)))); };
/** Names that are everyday words too. Those count as a name only with their capital. */
const WORD = /^(?:will|may|june|april|august|mark|grace|hope|rose|joy|bill|art|faith|frank|jack|rob|pat|sue|dawn|summer|ray|penny|don|drew|chase|miles|max|sunny|lucky|happy|honey|dev|love|ruby|pearl|iris|ivy|lily|daisy|olive)$/i;
const named = (said: string, name: string): boolean => says(said, name) && (!WORD.test(name) || said.includes(name));
/** The text with every person on record cut out of it, by whom it is and not by how it is written: a part of the name, its possessive, or somebody who is no longer on the list. Of two who could be meant it is the one that the memory is about, and else nobody can tell. Every word was looked at, and what is left out is a name in other letters than on record. */
export function cut(c: Ctx, text: string, about: Id | undefined): NonNullable<Memory['parts']> {
  const all = [...c.s.things('person')].filter((p) => p.id !== c.w.me && p.name), of = new Map<string, Set<Id>>(); for (const p of all) for (const w of p.name.toLowerCase().normalize('NFC').match(/[\p{L}\p{M}]{3,}/gu) ?? []) of.set(w, (of.get(w) ?? new Set()).add(p.id));
  const who = (w: string): { who?: Id } | undefined => { const l = w.toLowerCase().normalize('NFC'), key = [l, l.replace(/['’]?s$/, ''), l.replace(/(?:ko|ka|ki|ke|se|ji|ku)$/, '')].find((k) => of.has(k)); if (!key || (WORD.test(key) && /^\p{Ll}/u.test(w))) return undefined; const ids = [...of.get(key)!], one = ids.length === 1 ? ids[0] : ids.find((id) => id === about); return one ? { who: one } : {}; };
  const out: NonNullable<Memory['parts']> = []; let at = 0; const full = all.map((p) => p.name).sort((a, b) => b.length - a.length), WHOLE = full.length ? new RegExp(`(?<![\\p{L}\\p{M}])(?:${full.map((n) => n.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).join('|')}|[\\p{L}\\p{M}]{3,}(?:['’]s)?)(?![\\p{L}\\p{M}])`, 'giu') : undefined;
  for (const m of WHOLE ? text.matchAll(WHOLE) : []) {
    const same = all.filter((p) => p.name.toLowerCase() === m[0].toLowerCase()), x = same.length ? { who: (same.find((p) => p.id === about) ?? (same.length === 1 ? same[0] : undefined))?.id } : who(m[0]); if (!x) continue;
    if (x.who === undefined) delete x.who; const before = out.at(-1), gap = text.slice(at, m.index); at = m.index + m[0].length;
    if (typeof before === 'object' && !gap.trim() && before.who === x.who) continue; out.push(gap, x);      // "Divya Nair" is one person
  }
  return [...out, text.slice(at)].filter((x) => x !== '');
}
/** `secret`: may it hold something that no request takes? `c`: everything there is, and not only what may be listed. `left`: how many of this subject stayed behind because they are not to be brought up. */
export function goAlong(c: Ctx, said: string, secret: (s: string) => boolean): { rows: Memory[]; left: number } {
  const all = facts(c).filter((t) => live(t) && !t.sealed && !t.with), card = new Set<Id>(cardSent(c).map((t) => t.id));
  const subjects = [...c.s.things('person').filter((p) => p.id !== c.w.me && p.state !== 'dropped' && named(said, p.name)), ...plansOf(c.s).filter((g) => holds(said, g.name))], ours = new Set([tagKey('Memory'), tagKey(WORK)]);
  const of = (t: Thing): boolean => subjects.some((x) => carries(c.s, t, x)) || !!t.tagWords?.some((w) => !ours.has(tagKey(w)) && holds(said, w)), mine = all.filter((t) => !card.has(t.id) && of(t)), newest = (a: Thing, b: Thing): number => ((a.made ?? '') + a.id < (b.made ?? '') + b.id ? 1 : -1);
  const may = (t: Thing): boolean => !isQuiet(c, t) && !foreign(c, t) && !secret(`${t.name}\n${t.text ?? ''}`), one = (t: Thing): Memory => { const text = [called(c, t), ...(t.text && t.text !== t.name ? [t.text] : [])].join('. ').slice(0, MOST.row); return { id: t.id, text, parts: cut(c, text, t.about) }; };
  // A long card leaves room for what the sentence is about.
  const always = cardSent(c).filter(may).map((t): Memory => ({ ...one(t), card: true })), rows = [...always.slice(0, CARD), ...mine.filter(may).sort(newest).map(one), ...always.slice(CARD)];
  return { rows: rows.slice(0, MOST.rows), left: mine.filter((t) => isQuiet(c, t)).length };
}
