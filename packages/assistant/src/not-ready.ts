// Medicines are not open for this person (packages/engine/src/opens.ts has the one switch, and `Me.noMedicines` is its word here).
// Whoever names a tablet is told so in one calm line, and to keep the alarm they have. Their words are kept as a note. Nothing rings and nothing is marked.
// Danger is looked for before any of this (turn.ts), and what is not about taking a medicine goes its usual way: something to buy, what it cost, an allergy.
import type { Deed } from './acts.ts';
import { tabletIs } from './device.ts';
import type { Answer, Asks, Me, Option } from './hands.ts';
import { ERRAND, namedIn, namesOne, NOT_TO_TAKE, norm, saysMedicine, SHOP } from './medicine.ts';
import { say, type Voice } from './lines.ts';

/** What somebody must not have is kept as what is known of them, whoever may take which tablet. In the languages Vidura answers in. */
const MUST_NOT = /(?<!\p{L})(?:al+[ei]rg\p{L}*|intoleran\p{L}*|(?:bad|severe|terrible) reaction|reacts? (?:badly )?to|must not|must never|mustn't|(?:can ?not|can't|should never) have|(?:nearly|almost) (?:killed|died)|poison\p{L}*)|एलर्जी|అలెర్జీ/iu;
const medicine = (text: string, me: Me): boolean => (me.tablet ?? tabletIs(text, me.medicines)) !== 'device' && (saysMedicine(text) || namesOne(text) || namedIn(text, me.medicines ?? []).length > 0);
/** Does the sentence speak of a medicine, other than to buy one or to say what somebody must not have? */
export const speaksOfOne = (text: string, me: Me): boolean => { const s = norm(text); return medicine(text, me) && !ERRAND.test(s) && !SHOP.test(s) && !NOT_TO_TAKE.test(s) && !MUST_NOT.test(text); };

/** Would this put a medicine on record, or change one that stands there? Whoever read the sentence: a rule, a model, a button of a question from before. */
export function dosing(d: Deed, me: Me): boolean {
  if (d.dose || (d.id && me.medicines?.some((m) => d.id === m.id || d.id!.startsWith(`${m.id}@`) || m.doses?.some((x) => x.id === d.id)))) return true;
  return (d.do === 'task' || d.do === 'event') && (!!d.when.at || !!d.repeat) && speaksOfOne(d.what, me);
}
const asksOne = (q: Asks, me: Me): boolean => (!!q.pending && 'deed' in q.pending && dosing(q.pending.deed, me)) || q.options.some((o) => touches(o, me)) || !!q.next?.some((x) => asksOne(x, me));
/** A button that would do it, or lead to it. */
export const touches = (o: Option, me: Me): boolean => !!o.deeds?.some((d) => dosing(d, me)) || !!o.doseDay || o.tablet === 'medicine' || (!!o.pending && 'deed' in o.pending && dosing(o.pending.deed, me)) || (o.pending?.need === 'wish' && o.pending.pick === 'medicine');

/** `kept`: the words lie in Notes. A question is only answered. */
export const notReadyLine = (kept: boolean, v: Voice): string => `${say('medicinesLater', {}, v)}${kept ? ` ${say('wordsInNotes', {}, v)}` : ''}`;
/** What an answer may still ask. A way to begin with a medicine is not offered, and no question about one is asked: undefined says that there is nothing left of it. */
export function without(a: Answer, me: Me): Answer | undefined {
  const { question: q } = a; if (!q || a.care) return a; const wish = q.pending?.need === 'wish' ? { ...q, options: q.options.filter((o) => !(o.pending?.need === 'wish' && o.pending.pick === 'medicine')) } : q;
  return asksOne(wish, me) || (wish.pending?.need === 'wish' && wish.pending.pick === 'medicine') ? undefined : { ...a, question: wish };
}
