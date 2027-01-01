// Which memories go along with a sentence (docs/decisions/263): those of the people, goals and words it names, and the card that always goes. Chosen here, by names and by nothing else, with a fixed most.
// Never one that is not to be brought up, one that may hold a secret, a sealed thing, a note without the tag, or anything that a mail, a calendar, a statement or somebody else wrote.
import { carries, type Id, isThing, type Rec, plansOf, tagKey, type Thing, WORK } from '@vidura/core';
import { type Memory, MOST } from '@vidura/assistant/memories';
import { cardSent, live, facts } from './answers/known.ts';
import { outsider } from './answers/rows.ts';
import { called, says } from './called.ts';
import { hushed } from './hush.ts';
import { unspoken } from './look.ts';
import type { Ctx } from './views/types.ts';

const CARD = 6;
const plain = (s: string): string => ` ${s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()} `;
/** Does this text say the whole name, as words of its own? */
const holds = (text: string, name: string): boolean => { const n = plain(name); return n.trim().length > 1 && plain(text).includes(n); };
/** Was any of what it stands on written by somebody else, read by the phone, said in danger, or what a memory stands on that is not to be brought up? */
const foreign = (c: Ctx, t: Thing): boolean => { const not = (r: Rec | undefined): boolean => !!r && (r.via === 'read' || r.via === 'sent' || !!outsider(c, r) || hushed(r) || (isThing(r) && !!r.sealed)); return not(t) || (t.from ?? []).some((x) => not(c.s.get(x.id)) || unspoken(c).has(x.id)); };
/** `secret`: may it hold something that no request takes? `c`: everything there is, and not only what may be listed. `left`: how many of this subject stayed behind because they are not to be brought up. */
export function goAlong(c: Ctx, said: string, secret: (s: string) => boolean): { rows: Memory[]; left: number } {
  const all = facts(c).filter((t) => live(t) && !t.sealed && !t.with), card = new Set<Id>(cardSent(c).map((t) => t.id));
  const named = [...c.s.things('person').filter((p) => p.id !== c.w.me && p.state !== 'dropped' && says(said, p.name)), ...plansOf(c.s).filter((g) => holds(said, g.name))], ours = new Set([tagKey('Memory'), tagKey(WORK)]);
  const of = (t: Thing): boolean => named.some((x) => carries(c.s, t, x)) || !!t.tagWords?.some((w) => !ours.has(tagKey(w)) && holds(said, w)), mine = all.filter((t) => !card.has(t.id) && of(t)), newest = (a: Thing, b: Thing): number => ((a.made ?? '') + a.id < (b.made ?? '') + b.id ? 1 : -1);
  const text = (t: Thing): string => [called(c, t), ...(t.text && t.text !== t.name ? [t.text] : [])].join('. ').slice(0, MOST.row), may = (t: Thing): boolean => !t.quiet && !foreign(c, t) && !secret(`${t.name}\n${t.text ?? ''}`);
  // A long card leaves room for what the sentence is about.
  const always = cardSent(c).filter(may).map((t): Memory => ({ id: t.id, text: text(t), card: true })), rows = [...always.slice(0, CARD), ...mine.filter(may).sort(newest).map((t): Memory => ({ id: t.id, text: text(t) })), ...always.slice(CARD)];
  return { rows: rows.slice(0, MOST.rows), left: mine.filter((t) => t.quiet).length };
}
