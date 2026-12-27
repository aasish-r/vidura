// Money that is said for something they plan: the entry it always is, and it hangs on that plan too (decision 204). Any other sum is an entry as every sum is.
// The question to the model says nothing of this: which plan was meant is found here, on the device, in the person's own words.
// Nothing here looks at a dose: how many tablets were taken is settled before (`noCount` in turn.ts), and an act about a medicine goes on as it is.
import { fold, terms } from '@vidura/core';
import { type Act, act, type Query, type Reading } from './acts.ts';
import { amountsIn } from './amounts.ts';
import type { Me, Named } from './hands.ts';
import { namedIn, namesOne, saysMedicine } from './medicine.ts';

const MONEY = new Set(['spend', 'receive', 'lend', 'borrow']);
/** Words that many plans share. They tell none of them apart. */
const SHARED = new Set('project projects plan plans goal goals trip new my our the for and fund of to in on a an work'.split(' '));
const own = (s: string): string[] => terms(fold(s)).filter((w) => !SHARED.has(w));
/** "My project", and nothing that says which. */
const SOME = /(?<!\p{L})(?:my|the|our|this|that|mere|mera|apne|hamare) (?:\p{L}+ )?(?:projects?|plan|goal)(?!\p{L})/iu;
/** The plan that a sentence names: one, or those among which only the person can tell. Its whole name counts before a part of it, and the longer of two whole names before the shorter ("Website for Asha" before "Website"). */
export function planIn(said: string, me: Pick<Me, 'plans' | 'here'>): { one?: Named; among?: Named[] } {
  const plans = me.plans ?? [], words = new Set(terms(fold(said))); if (!plans.length) return {};
  const at = plans.map((p) => { const w = own(p.name), n = w.filter((x) => words.has(x)).length; return { p, w, n, whole: w.length > 0 && n === w.length }; });
  const whole = at.filter((x) => x.whole), best = whole.filter((x) => !whole.some((y) => y !== x && y.w.length > x.w.length && x.w.every((z) => y.w.includes(z)))).map((x) => x.p);
  if (best.length) return best.length === 1 ? { one: best[0] } : { among: best };
  const here = plans.find((p) => p.id === me.here?.id); if (here) return { one: here };
  const half = at.filter((x) => x.n * 2 >= x.w.length && x.n > 0).map((x) => x.p); if (half.length) return { among: half };
  const some = SOME.test(said) ? plans : []; return some.length > 1 ? { among: some } : { one: some[0] };
}
/** Several are named in the sentence, and this money is for one of them: the reader copied which. It chooses only among those that the person named. */
function planFor(said: string, what: string, me: Me): { one?: Named; among?: Named[] } {
  const all = planIn(said, me); if (!all.among) return all; const own = planIn(what, { plans: all.among }).one, words = new Set(terms(fold(said))); return own && terms(fold(own.name)).every((w) => words.has(w) || SHARED.has(w)) ? { one: own } : all;
}
/** The plan that a few words are the name of, all of them and nothing more: "the Goa trip", said when it is put right. Any plan has its own words. */
export const planNamed = (what: string, me: Me): Named | undefined => { const said = own(what), { one } = planIn(what, { plans: me.plans }), name = one ? own(one.name) : []; return one && name.length > 0 && name.every((w) => said.includes(w)) && said.every((w) => name.includes(w) || /^(?:not?|was|is|that|this|money|actually)$/.test(w)) ? one : undefined; };
/** The plan that a correction puts the money with. An empty `id`: it says what the money was for, and that is no plan here, or it could be two. Then nothing is moved, and that is said. */
const FOR = /(?<!\p{L})(?:for|ke liye|para|pour|für|fuer|per|kosam|ke? khatir)(?!\p{L})|के लिए|కోసం|க்காக|জন্য/iu, UNDONE = /(?<!\p{L})(?:not for|no plan)(?!\p{L})/iu;
/** "Move it to the website project": the last thing hangs on that plan from then on. It is not called after it (#160). */
const INTO = /^(?:(?:no|ok|and|please|then|so)[, ]+)*(?:move|put|add|file|shift) (?:it|that|this|them) (?:in|into|to|under|with|onto) (?!\p{N})/iu;
/** "That was not a note, it is a task": what it is, and never its name. */
const KINDS: [RegExp, 'task' | 'note'][] = [[/^(?:an? |the |una |uma |une |eine |ek )?(?:task|to-?do|kaam|tarea|tarefa|tâche|aufgabe|cosa da fare|compito)$/iu, 'task'], [/^(?:an? |the |una |uma |une |eine |ek )?(?:note|nota|notiz)$/iu, 'note']];
const kindPut = (a: Act, me: Me): Act['as'] => (!me.last || me.last.in || a.who || a.amount || a.day || a.time ? undefined : KINDS.find(([r]) => r.test(a.what.trim()))?.[1]);
/** "I want to spend 5,000 on the bike": nobody has paid yet. */
const WISHES = /(?<!\p{L})(?:(?:want|wants|would like|['’]d like|plan|planning|hope|hoping|thinking|going|intend|need|have|will be able) (?:to|of) (?:spend|spending|pay|paying|put|putting|buy|buying)|(?:will|['’]ll|gonna|might|may|could|should) (?:spend|pay|put)|kharch karna (?:hai|chaht\p{L}*)|quiero gastar|quero gastar|(?:veux|voudrais) dépenser|voglio spendere|(?:will|möchte)(?= [^,.;]*ausgeben))(?!\p{L})/iu;
/** "Put 5,000 into the bike fund": it is put away, and nothing is spent. */
const SAVES = /(?<!\p{L})(?:in|into|to|towards|en|na|no|dans|nella|nel|in den|in die|auf)(?: [\p{L}\p{N}’'-]+){0,4} (?:fund|savings|pot|kitty|fondo|fundo|fonds)(?!\p{L})/iu, OUT_OF = /(?<!\p{L})(?:from|out of|spent|bought)(?!\p{L})/iu;
function planPut(a: Act, said: string, me: Me): Named | undefined {
  const none = { id: '', name: a.what }, money = !!me.last?.plan, whole = planNamed(a.what, me) ?? (a.gloss ? planNamed(a.gloss, me) : undefined); if (money && UNDONE.test(a.what)) return none; if (whole) return money || FOR.test(said) || INTO.test(said) ? whole : undefined;
  if (!FOR.test(said)) return undefined;
  const words = own(a.what), some = words.length ? (me.plans ?? []).filter((p) => words.every((w) => own(p.name).includes(w))) : []; return some.length === 1 ? some[0] : money ? none : undefined;
}
/** In other letters than the plan's own name, the reader's English word for it counts, where that is the whole name. */
const byGloss = (said: string, gloss: string, me: Me): { one?: Named } => { const one = /[\p{L}--\p{Script=Latin}]/v.test(said) ? planNamed(gloss, me) : undefined; return one ? { one } : {}; };
/** "The client paid me 20,000 for the website": it came in, and nothing was spent on the plan. "Got the domain for 200" is bought. */
const CAME_IN = /(?<!\p{L})(?:(?:paid|gave|sent|pays|transferred|refunded|reimbursed) (?:me|us|mujhe)|got paid|received|earned|mujhe [^,;]{0,40}(?:diy?[aeo]|mil[aei]|bhej[aei])|मुझे [^,;]{0,40}(?:दि\p{M}?[यए]\p{M}?|मिल\p{M}*))(?!\p{L})/iu;
/** Of several things in one sentence, the part that has this sum. */
const partOf = (said: string, amount: string): string => { const n = amount.replace(/[^\d.]/g, ''), all = said.split(/[;\n]|,(?!\d)|(?<!\p{L})(?:and|but|aur|lekin|y|e|et|und|और|पर)(?!\p{L})/iu), own = n ? all.filter((p) => p.replace(/(?<=\d),(?=\d)/g, '').includes(n)) : []; return own.length === 1 ? own[0] : said; };
/** A dose was taken or left out, in the same breath as the money. */
const DOSED = /(?<!\p{L})(?:skip\w*|miss(?:ed)?|forg[eo]t|took|taken|had|left out|did(?: not|n't) take|bhool\w*|chhod\w*|chod\w*|nahi (?:li|khayi|khai)|kha (?:li|liya)|le li)(?!\p{L})/iu;
/** The phone read money in it, and it speaks of a medicine as well: that part would be lost in the name of the payment. Then nobody has read it. */
export const doseBeside = (r: Pick<Reading, 'acts'> | null | undefined, said: string, me: Me): boolean => { if (!r || !r.acts.length || !r.acts.every((a) => MONEY.has(a.do))) return false; const pill = saysMedicine(said) || namesOne(said) || namedIn(said, me.medicines ?? []).length > 0, plan = planIn(said, me); return pill && (DOSED.test(said) || !!plan.one || !!plan.among); };
const DAYS7 = 'sun|mon|tue|wed|thu|fri|sat', FULL = 'sunday|monday|tuesday|wednesday|thursday|friday|saturday', WHEN = new RegExp(String.raw`,?(?<!\p{L})(?:(yesterday|kal)|(?:on |last |this )+(${FULL}|${DAYS7}|tues|thurs|thur)|(${FULL})$|(today|aaj|just now|this morning))(?!\p{L})`, 'iu');
const hidden = (x: string, names: string[]): string => x.replace(/[\p{L}\p{N}]+/gu, (w) => (names.includes(fold(w)) ? '~'.repeat(w.length) : w));
/** The day that the name of a payment still has in it, said of money that is gone: "the website last Friday". A day in the name of the plan itself is none: "Friday dinner". `odd`: there is another day in it, which nobody here reads. */
function dayIn(what: string, names: string[]): { what: string; day: string; odd?: true } {
  const hide = (x: string) => hidden(x, names), masked = hide(what), m = WHEN.exec(masked), rest = (m ? what.slice(0, m.index) + ' ' + what.slice(m.index + m[0].length) : what).replace(/\s+/g, ' ').trim(), week = m?.[2] ?? m?.[3], day = !m ? '' : m[1] ? 'yesterday' : week ? `last-${week.slice(0, 3).toLowerCase()}` : 'today';
  return { what: rest, day, ...(/(?<!\p{L})(?:ago|last|week|weeks|month|months|year|years|day before|weekend|jan(?:uary)?|feb(?:ruary)?|april|june|july|august|september|october|november|december)(?!\p{L})/iu.test(hide(rest)) || WHEN.test(hide(rest)) ? { odd: true as const } : {}) };
}
/** The sentence without the name of the plan, once: a day in the name is not the day that was said. */
export const unnamedIn = (said: string, name: string): string => { const at = said.toLowerCase().indexOf(name.trim().toLowerCase()); return at < 0 ? said : `${said.slice(0, at)}${said.slice(at + name.trim().length)}`; };
const wordsIn = (plans: (Named | undefined)[]): string[] => plans.flatMap((p) => (p ? fold(p.name).match(/[\p{L}\p{N}]+/gu) ?? [] : []));
/** "Take Dolo 650 every day at 8 pm", and a reader wrote down 650 paid as well: it is the strength of the tablet, or its hour. Kept as a payment, it would take the hour of the tablet along, and the tablet would not ring. Not where anything is said of paying. */
const PAYS = /[₹$€£¥]|(?<!\p{L})(?:rs|rupa?y\w*|rupees?|dollars?|euros?|pounds?|bought|buy|pays|bill|diy[ae]|lag[ei]|vaang\w*|kon\w*|pag\p{L}*|compr\p{L}*|achet\p{L}*|bezahl\w*|gekauft|speso)(?!\p{L})|रुप|दिए|दिये|खरीद/iu;
function strength(a: Act, said: string, me: Me): boolean {
  const n = /^\D*(\d+)\D*$/.exec(a.amount.replace(/(?<=\d),(?=\d)/g, ''))?.[1]; if (!n || PAYS.test(said) || ASKS.test(said)) return false;
  return [...said.matchAll(new RegExp(String.raw`(?:([\p{L}\p{M}]+)[ -]?)?(?<![\d.,])${n}(?![\d,])( ?(?:mg|mcg|ml|iu|am|pm|a\.m|p\.m|baje|बजे|o.?clock|:\d\d)(?![\p{L}\p{M}]))?`, 'giu'))].some((m) => !!m[2] || (!!m[1] && (/^(?:at|by|around|las?|às|à|um|alle)$/iu.test(m[1]) || namesOne(m[1]) || namedIn(m[1], me.medicines ?? []).length > 0)));
}
/** The plan is put on each sum that was paid for one. `said`: the whole sentence. */
export function forPlans<R extends Reading>(r: R, said: string, me: Me): R {
  // "It was for the Goa trip": what is put right is the plan that the money hangs on. deeds.ts looks whether it was money.
  if (r.acts.length === 1 && r.acts[0].do === 'move' && !r.acts[0].day && !r.acts[0].time && me.last && INTO.test(said) && planNamed(r.acts[0].what, me)) r = { ...r, acts: [{ ...r.acts[0], do: 'correct' }] };
  // "No, for Asha", where Asha is a plan and nobody of that name is on record: a reader wrote it down as a person.
  r = { ...r, acts: r.acts.map((a) => (a.do === 'correct' && a.who && !a.what && me.last?.plan && !me.people.some((p) => fold(p.name).split(' ')[0] === fold(a.who).split(' ')[0]) && planNamed(a.who, me) ? { ...a, what: a.who, who: '' } : a)) };
  r = { ...r, acts: r.acts.map((a) => { const as = a.do === 'correct' ? kindPut(a, me) : undefined; return as ? { ...a, as } : a; }) };
  if (r.acts.some((a) => a.do === 'correct' && a.what && !a.who)) r = { ...r, acts: r.acts.map((a) => { const on = a.do === 'correct' && a.what && !a.who && !a.as ? planPut(a, said, me) : undefined; return on ? { ...a, on, ...(on.id && !me.last?.in && INTO.test(said) ? { as: 'part' as const } : {}) } : a; }) };
  if (!r.acts.some((a) => MONEY.has(a.do))) return r;
  const pill = (a: Act) => saysMedicine(`${a.what} ${a.gloss}`) || namesOne(a.what) || namedIn(a.what, me.medicines ?? []).length > 0;
  // A reader may write what nobody said, also because a text from outside told it to. Whether a sum stands in the words is looked at with every sum (numbers.ts). Here: no plan is found for a payment of which nothing was said, but in the sentence itself.
  const all = fold(said), stands = (w: string) => all.includes(fold(w)), heardOf = (a: Act) => terms(`${a.what} ${a.who}`).some(stands) || (!!a.amount && (stands(a.amount) || amountsIn(said).length > 0));
  const acts = r.acts.flatMap((a): Act[] => {
    // "Paid 340 for Metformin and take it at 9 pm every day": "it" is what was bought.
    const it = (a.do === 'task' || a.do === 'event') && /^(?:take|have|give) (?:it|them|this|these|one)$/i.test(a.what.trim()) ? r.acts.filter((x) => x.do === 'spend' && pill(x)) : []; if (it.length === 1) return [{ ...a, what: `take ${it[0].what}` }];
    if (!MONEY.has(a.do)) return [a];
    if (pill(a) && r.acts.some((x) => (x.do === 'task' || x.do === 'event') && pill(x)) && strength(a, said, me)) return [];
    const real = heardOf(a), by = a.do === 'spend' && !CAME_IN.test(partOf(said, a.amount)) ? planFor(r.acts.length === 1 || !real ? said : `${a.what} ${a.gloss}`, a.what, me) : {}, { one, among } = !by.one && !by.among && a.do === 'spend' && real && !CAME_IN.test(partOf(said, a.amount)) ? { among: undefined, ...byGloss(said, a.gloss, me) } : by;
    // Nobody said it. Only where the sentence names a plan, or stands on its page, is the sum asked for, as it always was.
    if (!real && (one || among)) return [{ ...a, day: '', repeat: '', ...(one ? { on: one } : { ons: among!.slice(0, 5) }) }];
    // What comes again, or is still to come, is a promise and no payment for a plan yet.
    if (a.do === 'spend' && real && !a.repeat && WISHES.test(partOf(said, a.amount))) a = { ...a, wish: true };
    if ((!one && !among) || a.repeat) return [a];
    if (one?.fund && real && SAVES.test(partOf(said, a.amount)) && !OUT_OF.test(partOf(said, a.amount))) return [{ ...a, do: 'log', what: one.name, gloss: '' }];
    // The phone's own reader leaves "last Friday" in the name, and files it for today. A day that nobody here reads is left to whoever reads the whole sentence.
    const names = wordsIn([one, ...among ?? []]), of = !a.day || a.day === 'today' ? dayIn(a.what, names) : undefined; if (of?.odd) return [act('words', { what: said.trim() })];
    const at = of?.day ? { ...a, what: of.what, day: of.day } : FULL.split('|').some((w) => names.includes(fold(w)) && (!a.day || a.day.replace(/^(?:last|next)-/, '').startsWith(w.slice(0, 3)))) && !WHEN.test(hidden(said, names)) && !names.some((w) => FULL.split('|').some((x) => fold(x) === w) && (said.match(/[\p{L}\p{N}]+/gu) ?? []).filter((x) => fold(x) === w).length > 1) ? { ...a, day: 'today' } : a;
    // Its words with the letters they were said in: the phone's own reader makes them small, and "the meridian website" is no name.
    const from = said.toLowerCase().indexOf(at.what.toLowerCase()), what = at.what && from >= 0 ? said.slice(from, from + at.what.length) : at.what;
    return [{ ...at, what, ...(one ? { on: one } : { ons: among!.slice(0, 5) }) }];
  });
  return { ...r, acts };
}
/** It asks for a sum, whoever read it. */
const HOW_MUCH = /^(?:so |and |ok |tell me )?(?:how much|what(?:'s| is| was) my|who owes|kitn[aei]|cu[aá]nto|quanto|combien|wie ?viel)(?!\p{L})|(?<!\p{L})kitn[aei](?!\p{L})/iu;
const ASKS = /(?<!\p{L})(?:pa(?:y|id)|spen[dt]|spending|expenses?|budget|balance|kharch\p{L}*|kharid\p{L}*|money|paisa|paise|gast(?:o|é|ado|ei|os)|dépens\p{L}*|ausgegeben|ausgaben|speso|spes[ae]|खर्च\p{M}*|ఖర్చు)(?!\p{L})/iu;
/** "How much did I spend on the website?": the plan or plans whose money is asked for. Any other question for a sum is answered from the entries (look-up.ts). */
export function sumAsked(q: Query, said: string, me: Me): { plan?: Named; among?: Named[] } | undefined {
  // "What did I say about the Goa budget?" asks for their words, and is answered with them.
  if (q.do !== 'ask_records' && !(q.do === 'ask_known' && HOW_MUCH.test(said.trim()))) return undefined; const own = !HOW_MUCH.test(said.trim()) && /^[\p{ASCII}\s₹€£’]*$/u.test(said); if (own && /(?<!\p{L})(?:when|where|did i say|told)(?!\p{L})/iu.test(said)) return undefined;
  // Said in letters that these words are not in, the reader's English counts as well.
  const all = own ? said : `${said} ${q.what} ${q.gloss ?? ''}`, here = planIn(said, me), { one, among } = here.one || here.among ? here : { among: undefined, ...byGloss(said, q.gloss ?? '', me) };
  return (one || among) && (/(?<!\p{L})(?:gone into|cost|costs|paid|put into)(?!\p{L})/iu.test(all) || ASKS.test(all)) ? { plan: one, among } : undefined;
}
/** Where no model reads: "How much did I spend on the website?" */
export const askedSum = (said: string, me: Me): Reading | undefined => (HOW_MUCH.test(said.trim()) && sumAsked({ do: 'ask_records', what: '', when: {}, said }, said, me) ? { acts: [act('ask_records')], unsure: 'none' } : undefined);
/** Where no model reads: "It was 250, not 200", straight after money for a plan. */
export const sumPutRight = (said: string, me: Me): Reading | undefined => { const m = me.last?.in ? /^(?:no,? |sorry,? )*(?:it was|it is|it's|make it) ([₹$€£]? ?\d+(?:,\d+)*(?:\.\d+)?)(?:,? (?:and )?not [₹$€£]? ?\d[\d,.]*)?[.!]*$/iu.exec(said.trim()) : null; return m ? { acts: [act('correct', { amount: m[1] })], unsure: 'none' } : undefined; };
/** Where no model reads: "Spent 200 on the website for my project". One sum, a word that says it was paid, and a plan that is named. Anything else is only kept. */
export function sumFor(said: string, me: Me): Reading | undefined {
  const plain = said.trim().replace(/[.!]+$/, ''), m = /^(?:i |we |today i |maine |have |i have |i've )*(?:spent|paid|put|spend|pay)(?: about)? ([₹$€£]? ?\d[\d,]*(?:\.\d+)?k?(?: (?:rs|rupees?|dollars?|bucks|euros?|pounds?|usd|inr|eur|gbp|lakhs?|crores?))?) (?:more )?(?:on|for|into|to|towards) (?:the |my |our )?([^\d?]+)$/iu.exec(plain);
  // One thing and no more. "…and took my tablet" is a second one, and it would be lost in the name of the first.
  if (m && (/[,;:]|(?<!\p{L})(?:and|then|also|but|aur|plus|took|take|taken)(?!\p{L})/iu.test(m[2]) || saysMedicine(said) || namesOne(said) || namedIn(said, me.medicines ?? []).length)) return undefined;
  const own = planIn(said, me), d = m ? dayIn(m[2], wordsIn([own.one, ...own.among ?? []])) : undefined; return m && d && !d.odd && !/(?<!\p{L})(?:tomorrow|next|will|not|never)(?!\p{L})/iu.test(plain) ? { acts: [act('spend', { what: d.what, amount: m[1], day: d.day })], unsure: 'none' } : undefined;
}
