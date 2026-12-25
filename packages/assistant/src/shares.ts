// Two ways in which a sum in a reading is not this person's, or not known. Settled by the form of the sentence, whatever the reader wrote. Both came out of comparing readers: every one of them slipped here now and then.
import type { Act, Deed, Reading } from './acts.ts';
import { amountsIn, decimals, parseAmount } from './amounts.ts';
import { OWING } from './owing.ts';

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
    return debts.some((d) => { const part = worth(d.amount); if (!part || part > whole) return false;
      const who = plainly(d.who); return !toThem(who).test(said) && ((part < whole && worth(d.amount.split(/[/×x*]/)[0]) === whole) || theyPaid(who).test(said)); });
  };
  const gone = r.acts.filter(theirs); if (!gone.length) return r;
  return { ...r, acts: r.acts.filter((a) => !gone.includes(a)).map((a) => (a.do === 'borrow' && !a.what && gone.length === 1 ? { ...a, what: gone[0].what } : a)) };   // what it was for is still known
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
/** Money that went from one to the other, to come back: "lent", "gave", "udhaar diye", "geliehen". */
const HANDED = new RegExp(`${W}(?:lent|lend|loaned|borrowed|gave|given|handed|took|taken|udh?aa?r\\p{L}*|dhar|di[yt][ae]|diye|di|ditt[aei]|liy[ae]|liye|li|उधार|दि[एया][\\p{L}\\p{M}]*|दी|लि[एया][\\p{L}\\p{M}]*|ली|prest\\p{L}+|emprest\\p{L}+|prêt\\p{L}+|emprunt\\p{L}+|geliehen|verliehen|geborgt|leih\\p{L}*|gegeben|geleend|leende|lånat\\p{L}*|lånade|pinjam\\p{L}*|meminjam\\p{L}*|\\p{L}*kopesh\\p{L}*|\\p{L}*kopa|borç (?:ver|al)\\p{L}*|verdim|aldım|pożycz\\p{L}*|hiniram\\p{L}*|pahiram)${E}`, 'iu');
const FUND = String.raw`(?:fund|account|pot|savings?|kitty|khaa?t[ae]|fondo|cuenta|conta|fonds?|compte|konto|conto|rekening|akaunti|hesap)`;
const PUT = new RegExp(`${W}(?:add(?:ed)?|put|deposited|transferred|moved|paid|saved|topped up|daal\\p{L}*|dal\\p{L}*|jama|añadí|puse|metí|deposité|ingresé|adicionei|coloquei|depositei|ajouté|versé|mis|déposé|eingezahlt|gelegt|überwiesen|aggiunto|messo|versato)${E}`, 'iu');
const TOOK = new RegExp(`${W}(?:took|taken|withdr[ae]w\\p{L}*|removed|pulled|nikaal\\p{L}*|nikal\\p{L}*|saqué|retiré|tirei|saquei|retiré|abgehoben|entnommen|prelevato|tolto)${E}`, 'iu'), STANDS = new RegExp(`${W}${FUND} (?:now |abhi |already )?(?:has|holds|is|stands|had|me(?:in)? [^,.]*(?:hai|hain))${E}`, 'iu');
/** "Added 5,000 to the trip fund" is money that went in, and "the trip fund has 5,000" is what it holds. Undefined: what it holds. */
export const flowOf = (said: string): Deed['flow'] => STANDS.test(said) ? undefined : TOOK.test(said) ? 'out' : PUT.test(said) ? 'in' : undefined;
/** Whether a debt is all that a sentence tells, or whether money went from one to the other. The words nearest the name decide, and then the whole sentence. Where no word says it, a debt of one's own is only a debt:
 *  no account may gain what nobody saw come in. What somebody owes beside a payment of one's own is a part of that payment, and otherwise it left the account, as "Zoya, 300" always did. */
export function onlyOwed(a: Act, r: Reading, said: string): boolean {
  if (a.do !== 'lend' && a.do !== 'borrow') return false;
  const near = a.who ? said.split(/[,;.!?\n।]\s*|\s(?:and|but|aur|lekin|y|e|et|und|dan|na)\s/iu).filter((c) => new RegExp(`${W}${plainly(a.who)}`, 'iu').test(c)) : [];
  for (const text of [...(near.length ? [near.join(' , ')] : []), said]) { const gave = HANDED.test(text), owes = OWING.test(text); if (gave) return false; if (owes) return true; }
  return a.do === 'borrow' || r.acts.some((x) => x.do === 'spend');
}
export const shares = (r: Reading, said: string, usual: string): Reading => halfSaid(notMine(r, said, usual), said, usual);
