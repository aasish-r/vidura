import PostalMime from 'postal-mime';
import { parseMinor, currencyOf } from './money.mjs';

// Wording follows public descriptions of each bank's alerts (see the report). None is confirmed on a bank's own page.
const A = String.raw`(?<cur>Rs\.?|INR|₹|[A-Z]{3})\s*(?<amt>[\d,]+(?:\.\d+)?)`;
const T = (id, issuer, kind, sign, re) => ({ id, issuer, kind, sign, re: new RegExp(re.replaceAll('{A}', A), 'i') });
export const TEMPLATES = [
  T('hdfc.upi.out', 'hdfc', 'spend', -1, String.raw`{A} (?:has been|is) debited from (?:your )?account (?:ending )?(?<acct>[*X\d]+) (?:to|towards) VPA (?<vpa>\S+) \(?(?<payee>.+?)\)? on (?<date>\d\d-\d\d-\d\d)\b.*?reference (?:number is|no\.?:?)\s*(?<ref>\d{12})`),
  T('hdfc.upi.in', 'hdfc', 'receive', 1, String.raw`{A} (?:has been|is) (?:successfully )?credited to (?:your )?account (?<acct>[*X\d]+) (?:from|by) VPA (?<vpa>\S+) (?<payee>.+?) on (?<date>\d\d-\d\d-\d\d)\b.*?reference (?:number is|no\.?:?)\s*(?<ref>\d{12})`),
  T('hdfc.card.out', 'hdfc', 'spend', -1, String.raw`{A} (?:is|has been) debited from your HDFC Bank (?:Credit|Debit) Card ending (?<acct>\d{4}) (?:towards|at) (?<payee>.+?) on (?<date>\d{1,2} \w{3}, \d{4}) at (?<time>\d\d:\d\d:\d\d)`),
  T('hdfc.card.reversal', 'hdfc', 'refund', 1, String.raw`transaction reversal of {A} has been initiated to your HDFC Bank (?:Credit|Debit) Card ending (?<acct>\d{4})\. From Merchant ?: ?(?<payee>.+?) Date Time ?: ?(?<date>\d{1,2} \w{3}, \d{4}) at (?<time>\d\d:\d\d:\d\d)`),
  T('icici.card.out', 'icici', 'spend', -1, String.raw`ICICI Bank Credit Card (?<acct>[X\d]+) has been used for a transaction of {A} on (?<date>\w{3} \d{1,2}, \d{4}) at (?<time>\d\d:\d\d:\d\d)\. Info: (?<payee>.+?)\. The Available`),
  T('icici.card.paid', 'icici', 'card-payment', 1, String.raw`received payment of {A} on your ICICI Bank Credit Card account (?<acct>[X\d]+) on (?<date>\d\d-\w{3}-\d\d)`),
  T('axis.acct.out', 'axis', 'spend', -1, String.raw`Amount Debited: {A} Account Number: (?<acct>[X\d]+) Date & Time: (?<date>\d\d-\d\d-\d\d), (?<time>\d\d:\d\d:\d\d) IST Transaction Info: UPI/P2[MA]/(?<ref>\d{12})/(?<payee>.+?)(?: If this|$)`),
  T('sbicard.out', 'sbicard', 'spend', -1, String.raw`{A} spent on your SBI Credit Card ending (?<acct>\d{4}) at (?<payee>.+?) on (?<date>\d\d/\d\d/\d\d)`),
  T('yes.acct.out', 'yes', 'spend', -1, String.raw`An amount of {A} has been debited to your A/C\. No\. (?<acct>[X\d]+) on (?<date>\d\d-\w{3}-\d{4}) (?<time>\d\d:\d\d:\d\d) on account of (?<payee>.+?) Available Balance`),
  // Not money that moved: things already committed. They become marks, never entries.
  T('mandate.notice', '*', 'commitment', -1, String.raw`{A} (?:towards|to|for) (?<payee>.+?) will be debited (?:from|to) your .*?(?<acct>[X*]*\d{4}) on (?<date>\d\d[-/ ]\w{2,3}[-/ ]\d{2,4})`),
  T('card.bill', '*', 'bill', -1, String.raw`Total Amount Due:? {A}.*?Payment Due Date:? (?<date>\d{1,2}[- /]\w{2,3}[- /]\d{2,4})`),
];
const NOT_AN_ENTRY = [[/\b(?:\d{4,8} is (?:the|your) OTP|your OTP is|one[- ]time password)/i, 'code'], [/\b(?:declined|was not successful|has failed|could not be processed)\b/i, 'failed']];

export const flat = (s) => s.replace(/<(style|script)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#8377;/g, '₹').replace(/[\u200b-\u200f\u2060\ufeff]/g, '').replace(/\s+/g, ' ').trim();

const MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
export function day(s) { // day-first unless a month name says otherwise
  let m; const Y = (y) => (y.length === 2 ? '20' + y : y), z = (n) => String(n).padStart(2, '0');
  if ((m = /^(\d{1,2})[-/ ](\d{2})[-/ ](\d{4}|\d{2})$/.exec(s))) return `${Y(m[3])}-${m[2]}-${z(m[1])}`;
  if ((m = /^(\d{1,2})[-/ ]([A-Za-z]{3}),?[-/ ]?(\d{4}|\d{2})$/.exec(s))) return `${Y(m[3])}-${z(MON.indexOf(m[2].toLowerCase()) + 1)}-${z(m[1])}`;
  if ((m = /^([A-Za-z]{3}) (\d{1,2}), (\d{4})$/.exec(s))) return `${m[3]}-${z(MON.indexOf(m[1].toLowerCase()) + 1)}-${z(m[2])}`;
  return null;
}

// trust: registrable domain -> issuer. The reader (Gmail, or our mail door) must also have seen DMARC pass.
export async function readMail(raw, { trust, dmarcPass }) {
  const mail = await PostalMime.parse(raw);
  const domain = mail.from?.address?.split('@')[1]?.toLowerCase() ?? '';
  const issuer = Object.entries(trust).find(([d]) => domain === d || domain.endsWith('.' + d))?.[1];
  if (!issuer || !dmarcPass) return { kind: 'ignored', why: issuer ? 'sender-not-proven' : 'sender-not-known' };
  const text = flat(mail.html || mail.text || '');
  for (const [re, why] of NOT_AN_ENTRY) if (re.test(text)) return { kind: 'ignored', why };
  for (const t of TEMPLATES) {
    if (t.issuer !== '*' && t.issuer !== issuer) continue;
    const g = t.re.exec(text)?.groups; if (!g) continue;
    const cur = currencyOf(g.cur), minor = cur && parseMinor(g.amt, cur), date = day(g.date);
    if (!minor || !date) return { kind: 'unread', why: `${t.id}: amount or date did not check`, text };
    return { kind: t.kind, template: t.id, source: 'alert', issuer, minor: t.sign * minor, cur, date, time: g.time ?? null,
      acct: g.acct?.slice(-4).replace(/\D/g, '') || null, payee: g.payee?.trim() ?? null, vpa: g.vpa ?? null, ref: g.ref ?? null, messageId: mail.messageId };
  }
  return { kind: 'unread', why: 'no-template', text, attachments: mail.attachments.map((a) => a.mimeType) };
}

// What a model would see when no template fits. Every span it returns must occur in the text, or the answer is thrown away.
export function mask(text, sealed = []) {
  const map = []; const put = (kind) => (v) => { let i = map.findIndex((m) => m.v === v); if (i < 0) i = map.push({ kind, v }) - 1; return `[${kind}${i + 1}]`; };
  let t = text;
  for (const s of [...sealed].sort((a, b) => b.length - a.length)) if (s) t = t.replaceAll(s, put('SEALED'));
  t = t.replace(/\b[\w.+-]+@[\w.-]+\b/g, put('ADDRESS')).replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, put('PAN'))
    .replace(/(?<![\d,.])(?:\+?91[- ]?)?[6-9]\d{9}(?!\d)/g, put('PHONE')).replace(/(?<![\d,.])\d{9,}(?!\d)/g, put('NUMBER'))
    .replace(/\b(Dear|Hi|Hello) (?!Customer|Cardholder|Card)([A-Z][\w.]*(?: [A-Z][\w.]*){0,3})/g, (_, h, n) => `${h} ${put('NAME')(n)}`);
  return { text: t, map };
}
export function checkSpans(masked, spans) { // spans: { amount:'1,499.00', cur:'Rs.', date:'18-12-26', payee:'...' }
  const missing = Object.entries(spans).filter(([, v]) => v && !masked.includes(v)).map(([k]) => k);
  const cur = currencyOf(spans.cur ?? ''), minor = cur && parseMinor(spans.amount ?? '', cur), date = day(spans.date ?? '');
  return missing.length || !minor || !date ? { ok: false, missing } : { ok: true, minor, cur, date, payee: spans.payee ?? null };
}
