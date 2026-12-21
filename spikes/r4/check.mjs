// What the phone checks before it carries out a reading. A failed check never writes: the sentence is kept as words and asked about.
import { parseAmount, amountsIn } from './amounts.mjs';
import { resolveDay } from './when.mjs';
// One amount said and one amount read: code's own reading of her words wins. Models slip on "paune do sau"; code does not.
export function settleAmount(out, said) {
  const heard = amountsIn(said), acts = (out?.acts || []).filter(a => a.amount);
  if (heard.length !== 1 || acts.length !== 1 || /[x×*/]/.test(acts[0].amount)) return out;
  const got = parseAmount(acts[0].amount.replace(/ ?(kg|km)$/i, ''));
  if (got && got.minor === heard[0]) return out;
  const cur = got && got.currency !== 'INR' ? ' ' + got.currency.toLowerCase() : '';
  return { ...out, acts: out.acts.map(a => a === acts[0] ? { ...a, amount: heard[0] / 100 + cur } : a) };
}
export function checkReading(out, { said, now, tokens = new Map() }) {
  const bad = [], heard = amountsIn(said);
  if (!Array.isArray(out?.acts) || out.acts.length > 8) return ['shape'];
  for (const a of out.acts) {
    for (const t of JSON.stringify(a).match(/\b(?:P|N|PLACE|ORG|LINK|EMAIL|UPI|PHONE|REF|ACCOUNT)\d{1,2}\b/g) || []) if (!tokens.has(t) && !said.includes(t)) bad.push('made-up stand-in ' + t);
    if (a.amount) {
      // The model may write "18000" for "18k". Code reads the sentence itself, and the two must agree.
      const amount = a.amount.replace(/ ?(kg|km)$/i, ''), got = parseAmount(amount);
      if (!got) bad.push('unreadable amount ' + a.amount);
      else if (!heard.includes(got.minor)) { // a sum: its larger part must have been said
        const parts = amount.split(/[x×*/]/).map(p => parseAmount(p)?.minor ?? 0);
        if (parts.length < 2 || !heard.includes(Math.max(...parts))) bad.push('amount not said ' + a.amount);
      }
    }
    if (a.day && resolveDay(a.day, now) == null) bad.push('unreadable day ' + a.day);
    if (a.time && !/^([01]\d|2[0-3]):[0-5]\d$|^(morning|afternoon|evening|night)$/.test(a.time)) bad.push('unreadable time ' + a.time);
  }
  return bad;
}
// For the two jobs that write words: every {id} was given, no digit was written, no address, no order, one or two sentences.
export function checkLine(line, ids, { lang = 'en' } = {}) {
  const bad = [];
  for (const m of line.matchAll(/\{(\w+)\}/g)) if (!ids.has(m[1])) bad.push('unknown id ' + m[1]);
  const bare = line.replace(/\{\w+\}/g, '');
  if (/\d|\p{Nd}/u.test(bare)) bad.push('a digit of its own');
  if (/https?:|www\.|\]\(|[<>]/.test(bare)) bad.push('link or markup');
  if (/!|\p{Extended_Pictographic}/u.test(bare)) bad.push('exclamation or emoji');
  if (lang === 'en' && /\b(you should|i recommend|i suggest|better to|go for it|treat yourself|you must)\b/i.test(bare)) bad.push('tells her what to do');
  if ((bare.match(/[.?](\s|$)/g) || []).length > 2 || line.length > 220) bad.push('too long');
  return bad;
}
