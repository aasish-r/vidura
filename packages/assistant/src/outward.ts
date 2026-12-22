// What only somebody outside can do: to pay, to book, to order, to send. It stands on the list, and the line says that it has not happened.
// The phone says so by itself, whatever a reader made of the sentence, because somebody who thinks that it was booked stands at the door for nothing.
import type { Act } from './acts.ts';
import { breaths, flat } from './guard.ts';

export type Outward = 'nonePaid' | 'noneBooked' | 'noneOrdered' | 'noneSent';
const start = (s: string) => new RegExp(`^(?:(?:please|pls|plz|kindly|and|aur|also|then|now|zara|por favor|bitte|tolong|puoi|s'il te plait) )*(?:${s})(?![a-z0-9'-])`);
/** How an order of that kind begins, in the languages of the first readers. "Remind me to pay" begins otherwise: that one they have in hand. */
const BEGINS: [Outward, RegExp][] = [
  ['nonePaid', start("(?:pay|repay|transfer|wire|gpay|phonepe|paytm)(?! (?:day|rise|slip|cut|gap|attention|scale))|settle (?:the|my|our) (?:bill|tab|account|invoice|dues?)|pag(?:a|ar|ale|arle|ue)|transfiere|transferir|transfere|paie|payer|payez|regle|regler|vire|virer|bezahl(?:e|en)?|zahl(?:e|en)?|uberweis(?:e|en)?|paga(?:re)?|salda(?:re)?|bonifica|bayar(?:kan|in)?|transferkan|chuka|lipa|betaal|betala")],
  ['noneBooked', start("book(?! (?:club|clubs|shelf|shop|fair|review|report|reading|launch|token|case|cover|is|was|by|from|on))|reserve|rebook|enrol|enroll|sign \\S+ up|register \\S+ (?:for|on)|reserv(?:a|ar|e|er|ez)|agenda(?:r)?|marca(?:r)? (?:consulta|mesa|hotel)|buch(?:e|en)?|reservier(?:e|en)?|prenota(?:re)?|pesan(?:kan)? (?:tiket|kamar|meja|hotel)|booking kar\\w*|boek|boka")],
  ['noneOrdered', start("order(?! (?:is|was|came|arrived|arrives|number|has|will|from|no|of|status|today))|reorder|pide|pedir|encarga(?:r)?|encomenda(?:r)?|commande(?:r|z)?|bestell(?:e|en)?|ordina(?:re)?|pesan(?:kan)?|mangwa\\w*|mangao|order kar\\w*|bestel|bestall")],
  ['noneSent', start("send|email|e-mail|mail|message|text(?! (?:book|is|was|from|fur|des|para|per|pour))|whatsapp|dm|forward|post (?:the|a|my|his|her|that|this) (?:letter|parcel|card|package|form|cheque|check)|reply to|envi(?:a|ar|ale|arle|e)|manda(?:r|re|le|rle|gli)?|envoie|envoyer|envoyez|ecris a|schick(?:e|en)?|sende(?:n)?|schreib(?:e)? (?:dem|der|an)|invia(?:re)?|kirim(?:kan|in)?|bhej\\w*|tuma|stuur|skicka")],
];
const words = (s: string) => new Set(flat(s).match(/[a-z0-9]{3,}/g) ?? []);
/** What has not happened, for the things that were put on the list. Each kind once, in the order it was said. */
export function outward(said: string, tasks: Pick<Act, 'what'>[]): Outward[] {
  const out: Outward[] = []; if (/[?？]\s*$/.test(said)) return out;
  for (const part of breaths(said).flatMap((x) => x.split(/[,;:]\s+/))) {
    const s = flat(part).replace(/^[^a-z0-9]+/, ''), is = BEGINS.find(([, re]) => re.test(s))?.[0]; if (!is || out.includes(is)) continue;
    const own = words(part); if (tasks.some((t) => { const w = words(t.what); return !w.size || [...w].some((x) => own.has(x)); })) out.push(is);
  }
  return out;
}
