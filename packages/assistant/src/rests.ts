// What a sentence about a resting part becomes (packages/core/src/resting.ts). The question to the model is as it was: here its answer is turned into what remains.
// Money said for something they plan stays an entry, and hangs on that plan. Any other sum is a note, or stands in the words of a task with its day.
// Nothing here looks at a dose: how many tablets were taken is settled before (`noCount` in turn.ts), and an act about a medicine goes on as it is.
import { fold, MONEY_RESTS, terms } from '@vidura/core';
import { type Act, act, type Query, type Reading } from './acts.ts';
import { amountsIn, goalIn, parseAmount, parseMeasure } from './amounts.ts';
import { resolveWhen } from './days.ts';
import type { Me, Named } from './hands.ts';
import { namedIn, namesOne, saysMedicine } from './medicine.ts';
import { saysOwed } from './owing.ts';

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
/** Words that make a bare figure a sum of money, in Latin letters and in the scripts of India: the same sentence goes the same way in both. */
const MONEYED = /[₹$€£¥]|(?<!\p{L})(?:rs|rupees?|rupaye|dollars?|euros?|pounds?|lakhs?|crores?|hazaa?r|account|balance|fund|savings?|save|khaa?ta|bachat|bachana|ahorr\p{L}*|poupa\p{L}*|épargn\p{L}*|spar(?:en|e)|risparmi\p{L}*|(?:सेव|बच[ता]|बचा|वाचव|रुप[एय]|रूप[एय]|खात|సేవ్|పొదుపు|ఆదా|దాచ|రూపా|ఖాతా|சேமி|சேவ்|ரூபா|கணக்கு|সেভ|সঞ্চয়|জমা|টাকা|ಉಳಿತಾಯ|ಉಳಿಸ|ಸೇವ್|ರೂಪಾ|ಖಾತೆ|സേവ്|സമ്പാദ|രൂപ|അക്കൗണ്ട്)[\p{L}\p{M}]*)(?![\p{L}\p{M}])/iu;
/** Said of what is still to come. */
const TO_COME = /(?<!\p{L})(?:will|shall|pays?|gives?|returns?|sends?|is (?:to|going to)|(?:has|have) to|owes?|due|must|promised|de(?:ga|gi|nge)|du+ng[ai])(?!\p{L})/iu;
/** Several are named in the sentence, and this money is for one of them: the reader copied which. It chooses only among those that the person named. */
function planFor(said: string, what: string, me: Me): { one?: Named; among?: Named[] } {
  const all = planIn(said, me); if (!all.among) return all; const own = planIn(what, { plans: all.among }).one, words = new Set(terms(fold(said))); return own && terms(fold(own.name)).every((w) => words.has(w) || SHARED.has(w)) ? { one: own } : all;
}
/** The plan that a few words are the name of, all of them and nothing more: "the Goa trip", said when it is put right. Any plan has its own words. */
export const planNamed = (what: string, me: Me): Named | undefined => { const said = own(what), { one } = planIn(what, { plans: me.plans }), name = one ? own(one.name) : []; return one && name.length > 0 && name.every((w) => said.includes(w)) && said.every((w) => name.includes(w) || /^(?:not?|was|is|that|this|money|actually)$/.test(w)) ? one : undefined; };
/** The plan that a correction puts the money with. An empty `id`: it says what the money was for, and that is no plan here, or it could be two. Then nothing is moved, and that is said. */
const FOR = /(?<!\p{L})(?:for|ke liye|para|pour|für|fuer|per|kosam|ke? khatir)(?!\p{L})|के लिए|కోసం|க்காக|জন্য/iu, UNDONE = /(?<!\p{L})(?:not for|only a note|just a note|no plan)(?!\p{L})/iu;
function planPut(a: Act, said: string, me: Me): Named | undefined {
  const none = { id: '', name: a.what }, money = !!me.last?.in || !!me.last?.sum, whole = planNamed(a.what, me) ?? (a.gloss ? planNamed(a.gloss, me) : undefined); if (money && UNDONE.test(a.what)) return none; if (whole) return money || FOR.test(said) ? whole : undefined;
  if (!FOR.test(said)) return money && /^(?:only |just )?(?:a )?note$/i.test(a.what.trim()) ? none : undefined;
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
/** The sum in the words of a task or a goal, where they do not have it yet. */
const worded = (a: Act): Act => ({ ...a, what: !a.amount || fold(`${a.what} `).includes(fold(a.amount)) ? a.what : [a.what || a.who, a.amount].filter(Boolean).join(', '), amount: '' });
/** What each act becomes. `said`: the whole sentence. What becomes a note is one note, in the person's own words, however many sums stood in it. */
export function rested<R extends Reading>(r: R, said: string, me: Me): R {
  // "It was for the Goa trip": what is put right is the plan that the money hangs on. deeds.ts looks whether it was money.
  if (r.acts.some((a) => a.do === 'correct' && a.what && !a.who)) r = { ...r, acts: r.acts.map((a) => { const on = a.do === 'correct' && a.what && !a.who ? planPut(a, said, me) : undefined; return on ? { ...a, on } : a; }) };
  if (!MONEY_RESTS || !r.acts.some((a) => a.amount || MONEY.has(a.do) || a.do === 'goal')) return r;
  let noted = false; const out = r.acts.every((a) => a.do === 'spend') && !CAME_IN.test(said), note = (words: string): Act[] => { if (rest && noted) return []; noted = true; return [act('note', { what: words, paid: true, ...(out ? { out: true as const } : {}) })]; };
  const pill = (a: Act) => saysMedicine(`${a.what} ${a.gloss}`) || namesOne(a.what) || namedIn(a.what, me.medicines ?? []).length > 0;
  const day = (a: Act) => resolveWhen(a, { today: me.today, now: me.now, said }).when.day;
  // A figure with no unit is money where the words say so. "Sales calls: 4" and "weight 72" are lines of their own.
  const sum = (a: Act) => !!a.amount && !pill(a) && !['g', 'm', 'min', 'tenth'].includes(parseMeasure(a.amount)?.unit ?? '') && !!parseAmount(a.amount, me.currency) && (a.do === 'task' || a.do === 'event' || MONEYED.test(`${a.amount} ${a.what} ${a.gloss} ${said}`));
  // A reader may write what nobody said, also because a text from outside told it to. A note holds the person's own words: what is not among them is not kept, and an act of which nothing was said is none.
  const all = fold(said), stands = (w: string) => all.includes(fold(w)), heardOf = (a: Act) => terms(`${a.what} ${a.who}`).some(stands) || (!!a.amount && (stands(a.amount) || amountsIn(said).length > 0)), own1 = (words: string) => (terms(words).every(stands) ? words : said.trim());
  const rest = r.acts.every((a) => MONEY.has(a.do) || (a.do === 'log' && sum(a)));
  const acts = r.acts.flatMap((a0): Act[] => {
    // An entry was always of a day that is over, so the readers make last Tuesday of "Tuesday". "Ravi pays me back on Tuesday" is the one that comes.
    const a = MONEY.has(a0.do) && a0.day.startsWith('last-') && TO_COME.test(said) && !/(?<!\p{L})last(?!\p{L})/iu.test(said) ? { ...a0, day: a0.day.slice(5) } : a0;
    if (MONEY.has(a.do)) {
      const real = heardOf(a), came = CAME_IN.test(partOf(said, a.amount)), by = a.do === 'spend' && !came ? planFor(r.acts.length === 1 || !real ? said : `${a.what} ${a.gloss}`, a.what, me) : {}, { one, among } = !by.one && !by.among && a.do === 'spend' && real && !came ? { among: undefined, ...byGloss(said, a.gloss, me) } : by;
      // Nobody said it. Only where the sentence names a plan, or stands on its page, is the sum asked for, as it always was.
      if (!real) return one || among ? [{ ...a, day: '', repeat: '', ...(one ? { on: one } : { ons: among!.slice(0, 5) }) }] : [];
      const d = day(a), past = /(?<!\p{L})(?:paid|spent|gave|got|received|lent|borrowed)(?!\p{L})/iu.test(said), later = !!a.repeat || (!!d && !past && (d > me.today || (d === me.today && !!a.day && a.do !== 'spend' && !/today|aaj/i.test(a.day))));
      // One that comes again keeps its sum until it was looked whether it stands on record already (said-again.ts). Which way it goes counts for that. Then the engine writes down something to do, with the sum in its words.
      if (a.repeat) return [a];
      if (later) { const t = worded({ ...a, do: 'task' }); return [{ ...t, what: rest && r.acts.length === 1 && a.do !== 'spend' ? said.trim().replace(/[.!]+$/, '') : t.what, who: '' }]; }
      if (one || among) {
        // The phone's own reader leaves "last Friday" in the name, and files it for today. A day that nobody here reads keeps the whole sentence as it was said.
        const names = wordsIn([one, ...among ?? []]), of = !a.day || a.day === 'today' ? dayIn(a.what, names) : undefined; if (of?.odd) return note(said.trim());
        const at = of?.day ? { ...a, what: of.what, day: of.day } : FULL.split('|').some((w) => names.includes(fold(w)) && (!a.day || a.day.replace(/^(?:last|next)-/, '').startsWith(w.slice(0, 3)))) && !WHEN.test(hidden(said, names)) && !names.some((w) => FULL.split('|').some((x) => fold(x) === w) && (said.match(/[\p{L}\p{N}]+/gu) ?? []).filter((x) => fold(x) === w).length > 1) ? { ...a, day: 'today' } : a;
        // Its words with the letters they were said in: the phone's own reader makes them small, and "the meridian website" is no name.
        const from = said.toLowerCase().indexOf(at.what.toLowerCase()), what = at.what && from >= 0 ? said.slice(from, from + at.what.length) : at.what;
        return [{ ...at, what, ...(one ? { on: one } : { ons: among!.slice(0, 5) }) }];
      }
      return note(rest ? said.trim() : own1([a.do === 'spend' ? '' : a.do, a.what, a.amount].filter(Boolean).join(' ')));
    }
    // "Paid 340 for Metformin and take it at 9 pm every day": "it" is what was bought.
    const it = (a.do === 'task' || a.do === 'event') && /^(?:take|have|give) (?:it|them|this|these|one)$/i.test(a.what.trim()) ? r.acts.filter((x) => x.do === 'spend' && pill(x)) : []; if (it.length === 1) return [{ ...a, what: `take ${it[0].what}` }];
    if (a.do === 'task' || a.do === 'event') return [sum(a) && !a.repeat ? worded(a) : a];
    // "Save 5,000 every month for the trip" is something to do each month, and no fund takes it in.
    if (a.do === 'goal' && a.repeat && a.amount && !goalIn(a, said) && parseAmount(a.amount, me.currency)) return [{ ...a, do: 'task' }];
    if (a.do === 'goal') return [!sum(a) ? (MONEYED.test(said) && !parseMeasure(a.amount) ? { ...a, paid: true } : a) : { ...worded(a), paid: true }];
    if (a.do === 'log' && sum(a)) return heardOf(a) ? note(rest ? said.trim() : own1(`${a.what} ${a.amount}`)) : [];
    return [a];
  });
  return { ...r, acts, unsure: r.unsure === 'amount' && !acts.some((a) => MONEY.has(a.do)) ? 'none' : r.unsure };
}
/** It asks for a sum, whoever read it. */
const HOW_MUCH = /^(?:so |and |ok |tell me )?(?:how much|what(?:'s| is| was) my|who owes|kitn[aei]|cu[aá]nto|quanto|combien|wie ?viel)(?!\p{L})|(?<!\p{L})kitn[aei](?!\p{L})/iu;
const ASKS = /(?<!\p{L})(?:pa(?:y|id)|spen[dt]|spending|expenses?|budget|balance|kharch\p{L}*|kharid\p{L}*|money|paisa|paise|gast(?:o|é|ado|ei|os)|dépens\p{L}*|ausgegeben|ausgaben|speso|spes[ae]|खर्च\p{M}*|ఖర్చు)(?!\p{L})/iu;
/** "How much did I spend?", "what is my balance?", "who owes me?": a question whose answer would be a sum. `plan`: the one it is about. */
export function sumAsked(q: Query, said: string, me: Me): { plan?: Named; among?: Named[] } | undefined {
  // "What did I say about the Goa budget?" asks for their words, and is answered with them.
  if (!MONEY_RESTS || (q.do !== 'ask_records' && !(q.do === 'ask_known' && HOW_MUCH.test(said.trim())))) return undefined; const own = !HOW_MUCH.test(said.trim()) && /^[\p{ASCII}\s₹€£’]*$/u.test(said); if (own && /(?<!\p{L})(?:when|where|did i say|told)(?!\p{L})/iu.test(said)) return undefined;
  // Said in letters that these words are not in, the reader's English counts as well. "How did I sleep?" is about sleep, whatever a reader makes of it.
  const all = own ? said : `${said} ${q.what} ${q.gloss ?? ''}`;
  const here = planIn(said, me), { one, among } = here.one || here.among ? here : { among: undefined, ...byGloss(said, q.gloss ?? '', me) }; if (/(?<!\p{L})(?:gone into|cost|costs|paid|put into)(?!\p{L})/iu.test(all) && (one || among)) return { plan: one, among };
  if (!ASKS.test(all) && !(saysOwed(all) && /(?<!\p{L})(?:owe[sd]?|udh\p{L}*|debts?)(?!\p{L})/iu.test(all))) return undefined; return { plan: one, among };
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
