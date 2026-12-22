// Two ways in which a sum in a reading is not this person's, or not known. Settled by the form of the sentence, whatever the reader wrote. Both came out of comparing readers: every one of them slipped here now and then.
import type { Act, Reading } from './acts.ts';
import { amountsIn, decimals, parseAmount } from './amounts.ts';

const MONEY = /^(?:spend|receive|lend|borrow|goal|task|event)$/, plainly = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), W = String.raw`(?<![\p{L}\p{M}])`, E = String.raw`(?![\p{L}\p{M}])`;
/** That `who` paid, as each language builds it: right behind the name, and never across a comma. "Otieno came, paid him 14k" and "Kiran ko 600 diye" are money that went to them. */
const theyPaid = (who: string) => new RegExp(`${W}${who}(?: ji)?(?:${[
  String.raw`(?:['’]s| has| had| have| already| just| also| kindly)* (?:paid|covered|fronted|settled|picked up|put (?:in|down))(?! (?:him|her|them|me|back))`,
  String.raw` (?:ne|ने) [^.,;!?]{0,50}?(?:bhar\p{L}*|di[yae]\p{L}*|diye|de di\p{L}*|chuka\p{L}*|दि[\p{L}\p{M}]*|भर[\p{L}\p{M}]*)`, String.raw` [^.,;!?]{0,20}?(?:pagó|cubrió|adelantó|puso|pagou|cobriu|adiantou)`,
  String.raw` (?:nous )?a (?:tout )?(?:payé|réglé|avancé)`, String.raw` hat [^.,;!?]{0,50}?(?:bezahlt|gezahlt|ausgelegt|übernommen)`, String.raw` ha (?:gi[aà] )?(?:pagato|anticipato|messo)`, String.raw` heeft [^.,;!?]{0,50}?(?:betaald|voorgeschoten)`,
  String.raw` (?:betalade|har betalat|betalte|har betalt)`, String.raw` (?:yang |sudah )*(?:bayar\p{L}*|membayar)`, String.raw` ang nagbayad`, String.raw` [^.,;!?]{0,30}?ödedi`, String.raw` (?:ali|ame)lipa`, String.raw` zapłacił\p{L}*`,
].join('|')})${E}`, 'iu');
/** That the money went to `who`: "paid Kiran", "Kiran ko". */
const toThem = (who: string) => new RegExp(`${W}(?:(?:paid|gave|sent|returned|transferred) ${who}|${who}(?: ji)? (?:ko|को))${E}`, 'iu');
/** The person paid themselves. Then the whole sum went out of their own pocket, whatever they owe besides. */
const I_PAID = new RegExp(`${W}(?:(?:i|we)(?:['’]ve| have| just| already)* (?:paid|covered|spent|fronted|settled|put)|mai?ne|humne|hum ne|pagué|pagamos|paguei|j['’]ai (?:payé|réglé|avancé)|ich habe?[^.,;]{0,60}(?:bezahlt|gezahlt|ausgelegt)|ho pagato|abbiamo pagato|ik heb[^.,;]{0,60}betaald|jag betalade|saya bayar|aku bayar|nilipa)${E}`, 'iu');

/** "Omkar paid the wifi 799, split 3 ways": 799 left Omkar's pocket. What this person has is a debt of a third, and that is filed already. */
function notMine(r: Reading, said: string, usual: string): Reading {
  if (I_PAID.test(said)) return r; const worth = (s: string) => parseAmount(s, usual)?.minor;
  const debts = r.acts.filter((a) => a.do === 'borrow' && a.who && a.amount), theirs = (a: Act): boolean => {
    if (a.do !== 'spend' || !a.amount) return false; const whole = worth(a.amount); if (!whole) return false;
    return debts.some((d) => { const part = worth(d.amount); if (!part || part >= whole) return false;
      const who = plainly(d.who); return !toThem(who).test(said) && (worth(d.amount.split(/[/×x*]/)[0]) === whole || theyPaid(who).test(said)); });
  };
  const acts = r.acts.filter((a) => !theirs(a)); return acts.length === r.acts.length ? r : { ...r, acts };
}

/** Words that carry a sum on: "22 more", "the other 22", "baaki 22". */
const MORE = new RegExp(`${W}(?:more|another|other|rest|remaining|balance|baa?k[iy]|baa?qi|aur|m[aá]s|otr[oa]s?|restantes?|resto|mais|outr[oa]s?|encore|autres?|restants?|reste|de plus|noch|weitere|mehr|rest(?:liche)?n?|altr[ie]|ancora|in più|rimanenti|nog|meer|overige|till|ytterligare|lagi|sisanya|zaidi|nyingine|pa|natitira|daha|kalan|jeszcze|reszta|बाकी|बाक़ी|और)${E}`, 'iu');
/** Does the next word say what the number counts: "22 rupees", "22 thousand"? `XXX` stands for no currency. */
const named = (n: string, next: string): boolean => { const p = parseAmount(`${n} ${next}`, 'XXX'), alone = parseAmount(n, 'XXX'); return !!p && (p.currency !== 'XXX' || p.minor !== alone?.minor); };
/** "8k now, 22 more after": 22 or 22,000? The first sum was said in thousands and the second carries it on without saying so. Nobody can know, so no sum is filed for it, and the phone asks. A sum with a sign or a word of its own, or of a thousand and more, is what it says. */
function halfSaid(r: Reading, said: string, usual: string): Reading {
  const big = amountsIn(said, usual).filter((x) => { const lead = Number.parseFloat(x.text.replace(',', '.').match(/\d+(?:\.\d+)?/)?.[0] ?? ''); return x.sure && lead < 1000 && x.minor / 10 ** decimals(x.currency) >= lead * 1000; });
  if (!big.length) return r; const low = said.toLowerCase(), from = Math.min(...big.map((x) => low.indexOf(x.text.toLowerCase())).filter((i) => i >= 0)); if (!Number.isFinite(from)) return r;
  const open = (a: Act): boolean => {
    const n = MONEY.test(a.do) ? /^\d{1,3}(?:[.,]\d{1,2})?$/.exec(a.amount.trim())?.[0] : undefined; if (!n) return false;
    // Where it stands, with three words on each side, and nothing that says what it counts.
    return [...said.matchAll(new RegExp(String.raw`((?:\S+\s+){0,3})(?<![\d.,₹$€£])${plainly(n)}(?![\d.,]*\d)((?:[\s,]+\S+){0,3})`, 'giu'))].some((m) => (m.index ?? 0) + m[1].length > from && MORE.test(`${m[1].replace(/^.*[;.!?]/s, '')} | ${m[2].replace(/[;.!?].*$/s, '')}`) && !named(n, m[2].trim().split(/[\s,]+/)[0]));
  };
  if (!r.acts.some(open)) return r; return { acts: r.acts.map((a) => (open(a) ? { ...a, amount: '' } : a)), unsure: r.unsure === 'amount' ? 'none' : r.unsure };
}
export const shares = (r: Reading, said: string, usual: string): Reading => halfSaid(notMine(r, said, usual), said, usual);
