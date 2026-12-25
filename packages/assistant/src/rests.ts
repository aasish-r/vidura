// What a sentence about a resting part becomes (packages/core/src/resting.ts). The question to the model is as it was: here its answer is turned into what remains.
// Money said for something they plan stays an entry, and hangs on that plan. Any other sum is a note, or stands in the words of a task with its day.
// Nothing here looks at a dose: how many tablets were taken is settled before (`noCount` in turn.ts), and an act about a medicine goes on as it is.
import { fold, MONEY_RESTS, terms } from '@vidura/core';
import { type Act, act, type Query, type Reading } from './acts.ts';
import { amountsIn, parseAmount, parseMeasure } from './amounts.ts';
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
/** The sum in the words of a task or a goal, where they do not have it yet. */
const worded = (a: Act): Act => ({ ...a, what: !a.amount || fold(`${a.what} `).includes(fold(a.amount)) ? a.what : [a.what || a.who, a.amount].filter(Boolean).join(', '), amount: '' });
/** What each act becomes. `said`: the whole sentence. What becomes a note is one note, in the person's own words, however many sums stood in it. */
export function rested<R extends Reading>(r: R, said: string, me: Me): R {
  if (!MONEY_RESTS || !r.acts.some((a) => a.amount || MONEY.has(a.do) || a.do === 'goal')) return r;
  let noted = false; const note = (words: string): Act[] => { if (rest && noted) return []; noted = true; return [act('note', { what: words, paid: true })]; };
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
      const real = heardOf(a), { one, among } = a.do === 'spend' ? planFor(r.acts.length === 1 || !real ? said : `${a.what} ${a.gloss}`, a.what, me) : {};
      // Nobody said it. Only where the sentence names a plan, or stands on its page, is the sum asked for, as it always was.
      if (!real) return one || among ? [{ ...a, day: '', repeat: '', ...(one ? { on: one } : { ons: among!.slice(0, 5) }) }] : [];
      const d = day(a), past = /(?<!\p{L})(?:paid|spent|gave|got|received|lent|borrowed)(?!\p{L})/iu.test(said), later = !!a.repeat || (!!d && !past && (d > me.today || (d === me.today && !!a.day && a.do !== 'spend' && !/today|aaj/i.test(a.day))));
      // One that comes again keeps its sum until it was looked whether it stands on record already (said-again.ts). Which way it goes counts for that. Then the engine writes down something to do, with the sum in its words.
      if (a.repeat) return [a];
      if (later) { const t = worded({ ...a, do: 'task' }); return [{ ...t, what: rest && r.acts.length === 1 && a.do !== 'spend' ? said.trim().replace(/[.!]+$/, '') : t.what, who: '' }]; }
      if (one || among) return [{ ...a, ...(one ? { on: one } : { ons: among!.slice(0, 5) }) }];
      return note(rest ? said.trim() : own1([a.do === 'spend' ? '' : a.do, a.what, a.amount].filter(Boolean).join(' ')));
    }
    if (a.do === 'task' || a.do === 'event') return [sum(a) && !a.repeat ? worded(a) : a];
    // "Save 5,000 every month for the trip" is something to do each month, and no fund takes it in.
    if (a.do === 'goal') return [!sum(a) ? (MONEYED.test(said) && !parseMeasure(a.amount) ? { ...a, paid: true } : a) : a.repeat ? { ...a, do: 'task' } : { ...worded(a), paid: true }];
    if (a.do === 'log' && sum(a)) return heardOf(a) ? note(rest ? said.trim() : own1(`${a.what} ${a.amount}`)) : [];
    return [a];
  });
  return { ...r, acts, unsure: r.unsure === 'amount' && !acts.some((a) => MONEY.has(a.do)) ? 'none' : r.unsure };
}
/** It asks for a sum, whoever read it. */
const HOW_MUCH = /^(?:so |and |ok |tell me )?(?:how much|what(?:'s| is| was) my|who owes|kitn[aei]|cu[aá]nto|quanto|combien|wie ?viel)(?!\p{L})|(?<!\p{L})kitn[aei](?!\p{L})/iu;
const ASKS = /(?<!\p{L})(?:spen[dt]|spending|expenses?|budget|balance|kharch\p{L}*|kharid\p{L}*|money|paisa|paise|gast(?:o|é|ado|ei|os)|dépens\p{L}*|ausgegeben|ausgaben|speso|spes[ae]|खर्च\p{M}*|ఖర్చు)(?!\p{L})/iu;
/** "How much did I spend?", "what is my balance?", "who owes me?": a question whose answer would be a sum. `plan`: the one it is about. */
export function sumAsked(q: Query, said: string, me: Me): { plan?: Named; among?: Named[] } | undefined {
  // "What did I say about the Goa budget?" asks for their words, and is answered with them.
  if (!MONEY_RESTS || (q.do !== 'ask_records' && !(q.do === 'ask_known' && HOW_MUCH.test(said.trim())))) return undefined; const own = !HOW_MUCH.test(said.trim()) && /^[\p{ASCII}\s₹€£’]*$/u.test(said); if (own && /(?<!\p{L})(?:when|where|did i say|told)(?!\p{L})/iu.test(said)) return undefined;
  // Said in letters that these words are not in, the reader's English counts as well. "How did I sleep?" is about sleep, whatever a reader makes of it.
  const all = own ? said : `${said} ${q.what} ${q.gloss ?? ''}`;
  const { one, among } = planIn(said, me); if (/(?<!\p{L})(?:gone into|cost|costs|paid|put into)(?!\p{L})/iu.test(all) && (one || among)) return { plan: one, among };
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
  return m && !/(?<!\p{L})(?:tomorrow|next|will|not|never)(?!\p{L})/iu.test(plain) ? { acts: [act('spend', { what: m[2].trim(), amount: m[1] })], unsure: 'none' } : undefined;
}
