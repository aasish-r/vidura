// What a bank's mail says happened, worked out from its words and not from a form for each bank. Banks change their wording; the few things a mail has to say do not change:
// one sum, that money moved and has not merely been asked for, which way it went, and when. Each of these has to be proved. What cannot be proved is "unread", and is counted.
// Nothing here follows a mail: no link, no picture, no order. The payee is a stranger's text and only ever shown or compared.
import type { Day } from '@vidura/core';
import { DATE, dayOfText, plus } from './dates.ts';
import { digitsOf, isCurrency, parseMinor, type Money } from './money.ts';
import type { Kind } from './pack.ts';
import type { Post } from './posts.ts';
import { calm, clean } from './text.ts';

export type Read =
  | { is: 'entry'; money: Money; home?: Money; way: 'out' | 'in'; day: Day; payee: string; ends?: string; on: 'account' | 'card'; ref?: string; kind: Kind; words: string }
  | { is: 'coming' | 'bill'; money: Money; day: Day; payee: string; ends?: string; on: 'account' | 'card'; words: string }
  | { is: 'nothing'; why: 'code' | 'failed' | 'offer' | 'asked' | 'no money' }
  | { is: 'unread' };

const some = (words: string) => `(?:${words.trim().split(/\s+\|\s+/).join('|')})`;
/** A word by itself, in any script. */
const word = (words: string, flags = 'giu') => new RegExp(`(?<![\\p{L}\\p{N}])${some(words)}(?![\\p{L}\\p{N}])`, flags);

// ---- what a mail must not be
/** The first that fits says why nothing is kept. They are looked for in the whole mail, the subject too: a mail that says "failed" anywhere is not taken for a payment. */
const NOT: [Extract<Read, { is: 'nothing' }>['why'], RegExp][] = [
  ['code', word(String.raw`(?:is|as) (?:the|your) (?:\w+ ){0,3}(?:otp|one[- ]time (?:password|passcode|pin|code)|verification code|security code) | (?:your|the) (?:\w+ ){0,3}(?:otp|one[- ]time (?:password|passcode|pin|code)|verification code|security code)(?: \([^)]*\))?(?: \w+){0,8}? (?:is|:) ?\d | (?:use|enter) (?:\w+ ){0,3}(?:otp|code)?:? ?\d{4,8} | (?:otp|code) for (?:your |the )?(?:transaction|payment|login|purchase) | \d{4,8} (?:is|ist|es|est) (?:\p{L}+ ){1,4}(?:otp|code|tan|código|einmal\p{L}*) | (?:ihre|deine|ihr|dein) (?:tan|einmal\p{L}*|bestätigungscode)(?: \p{L}+){0,4}:? ?\d | (?:tan|code|código|einmal\p{L}*)(?: \p{L}+){0,3} ?(?:lautet|es|est|is|:) ?\d`, 'iu')],
  ['failed', word(String.raw`declined | unsuccessful | not (?:been )?(?:successful|processed|completed|authori[sz]ed|approved|go through) | (?:was|were|is|has been|couldn['’]?t be|could not be|can['’]?t be|cannot be) (?:rejected|dishonou?red|bounced|blocked|cancelled|canceled) | (?:has|have) failed | failed | failure | could(?: not|n['’]t) (?:be )?(?:process|complete|debit|go through|take)\p{L}* | (?:cheque|check|payment|direct debit) (?:\S+ ){0,6}(?:was |has been |is )?(?:returned|dishonou?red|bounced) | returned unpaid | insufficient (?:funds|balance) | didn['’]t go through | abgelehnt | fehlgeschlagen | nicht (?:ausgeführt|erfolgreich|durchgeführt|eingelöst|möglich) | gescheitert | storniert | rechazad[oa]s? | denegad[oa]s? | no se ha podido | refusée? | rejetée? | échoué | geweigerd | mislukt | niet gelukt`, 'iu')],
  ['asked', word(String.raw`(?:has|have|is|are) (?:requested|requesting|sent you a request) | requested (?:money|a payment|payment) | requests? (?:money|payment|you|₹|rs|\$|£|€) | (?:collect|payment|money) request | request(?:ed)? (?:of|for) (?:rs|inr|₹|\$|£|€|usd|gbp|eur) | approve (?:the |this )?(?:request|payment|transaction) (?:in|on|to) | möchte \p{L}+ erhalten | fordert | geldanforderung | zahlungsanforderung | solicita | betaalverzoek | demande de paiement`, 'iu')],
  ['offer', word(String.raw`pre-?approved | pre-?qualified | apply (?:now|today) | limited[- ]period | get up to | up to \S+ ?\S* (?:cashback|off|loan) | eligible for | (?:exclusive|special) offer | t&c apply | convert (?:it|this|your)(?: \p{L}+){0,4} (?:in)?to (?:easy |no[- ]cost |smart)?emis? now! | earn (?:up to|\d+%) | win \S* ?[\d₹$£€] | jetzt (?:beantragen|sichern) | bis zu \S+ (?:kredit|bonus) | solicita(?:lo)? ahora | hasta \S+ de (?:regalo|crédito)`, 'iu')],
];
/** Said of something that is to come, or may come. It stands before a verb for money moving, and then that verb is no proof. */
const YET = String.raw`(?:will|shall|would|may|might|can|could|to|must|should|if|when(?:ever)?|once|until|before|wird|werden|würde|kann|wenn|sobald|sera|será|serán|se cargará|wordt|zal|zullen|not|never|nicht|no|ne|niet)(?: (?:be|then|soon|automatically|also|shortly|have been|has been|am \S+|von \S+|\p{L}+ly))*`;
const LATER = word(String.raw`(?:will|shall) (?:\p{L}+ ){0,3}(?:be |get )?(?:\p{L}+ )?(?:debited|charged|deducted|collected|taken|processed|paid|credited|refunded|reversed|renew|reflect\p{L}*|receive|send|pay|arrive|withdrawn) | we(?:['’]| wi)ll (?:\p{L}+ ){0,3}(?:charge|collect|take|debit|send|refund|credit|process|withdraw) | (?:is|are|been|has been) (?:scheduled|initiated|due|set up) | scheduled (?:for|to|payment|transfer) | upcoming | (?:refund|payment) (?:request )?(?:is|has been) (?:being )?(?:processed shortly|raised|registered|accepted|initiated|requested) | in (?:the next )?\d+(?: ?(?:-|to|–) ?\d+)? (?:business |working |bank)?(?:days|hours) | within \d+ (?:business |working )?(?:days|hours) | wird (?:\S+ ){0,8}(?:abgebucht|eingezogen|belastet|gutgeschrieben|erstattet|ausgeführt|fällig) | (?:vorgemerkt|geplant|terminiert) | se (?:cargará|abonará|realizará|cobrará) | programad[oa] | sera (?:\p{L}+ ){0,2}(?:débité|prélevé|crédité|remboursé)e? | wordt (?:\S+ ){0,8}(?:afgeschreven|geïncasseerd|bijgeschreven)`, 'iu');
const AHEAD = word(String.raw`(?:will|shall) (?:\p{L}+ ){0,2}(?:be |get )?(?:\p{L}+ )?(?:debited|charged|deducted|collected|taken|renew(?:ed)?|withdrawn) | we(?:['’]| wi)ll (?:\p{L}+ ){0,2}(?:charge|collect|take|debit|withdraw) | (?:auto-?(?:pay|debit)|mandate|standing instruction|e-?mandate|subscription|direct debit|scheduled (?:payment|transfer)|upcoming (?:payment|debit)) (?:\S+ ){0,12}(?:is |are )?(?:scheduled|due|upcoming|set)(?: for| on)? | (?:is|are) (?:scheduled|due) (?:for|to be|on) | upcoming (?:auto-?(?:pay|debit)|mandate|payment|direct debit|debit|charge) | wird (?:\S+ ){0,8}(?:abgebucht|eingezogen|belastet) | se cargará | sera (?:\p{L}+ ){0,2}(?:débité|prélevé)e? | wordt (?:\S+ ){0,8}(?:afgeschreven|geïncasseerd)`, 'iu');

// ---- which way
const OUT = String.raw`debited | debit of | deducted | spent | withdrawn | withdrawal(?: of)? | paid | payment (?:of|to) | you sent | sent (?:to)? | transferred | charged | charge of | purchase(?: of| at)? | (?:was|were|been) used (?:for|at|to) | used for | transaction (?:of|was made|made|alert) | made a (?:\S+ )?(?:transaction|purchase|payment) | bought | abgebucht | belastet | abbuchung | lastschrift | bezahlt | gezahlt | überwiesen | kartenzahlung | zahlung (?:von|über|an|bei) | ausgegeben | abgehoben | abhebung | eingezogen | gesendet | umsatz | cargo | cargado | pagado | pago (?:de|con|en|a) | compra(?: de)? | retirada | retirado | enviado | transferido | adeudo | débitée? | prélevée? | prélèvement | payée? | paiement (?:de|par|à) | achat | retrait | envoyée? | afgeschreven | betaald | betaling | gepind | overgeboekt`;
const IN = String.raw`credited | credit of | deposited | deposit of | received | you['’]ve got | added to | sent you | paid you | paid into | payment from | gutgeschrieben | gutschrift | erhalten | eingegangen | geldeingang | eingang | gehaltseingang | abonado | abono | ingresado | ingreso | recibido | te ha enviado | créditée? | reçue? | versée? | bijgeschreven | ontvangen`;
const BACK = String.raw`refund(?:ed)?(?: of)? | reversed | reversal(?: of)? | returned to your | erstattet | erstattung | rückerstattung | rückzahlung | zurückerstattet | reembolso | reembolsado | devolución | devuelto | remboursement | remboursée? | terugbetaling | terugbetaald | terugbetaald`;
const YOURS = String.raw`(?:your|ihr\p{L}*|dein\p{L}*|su|tu|votre|uw|je|jouw)`;

// ---- figures that are not the payment
const FIGURE = word(String.raw`avail(?:able|bl)?\.?(?: \p{L}+){0,3} | avl\.?(?: \p{L}+){0,2} | limit | balance | bal\.? | outstanding | minimum(?: \p{L}+){0,3} | min\.? | total (?:amount )?due | amount due | dues | saldo | kontostand | verfügbar\p{L}* | limit\p{L}* | disponible | solde | saldo (?:na|disponible) | reward points? | points | remaining | left to spend | threshold | alert (?:limit|amount|for (?:\p{L}+ )*(?:over|above)) | (?:more|greater|less) than | over | above | exceed\p{L}* | exceeds | mindestbetrag | gesamtbetrag fällig | savings? (?:so far|pot) | spent (?:so far |in total )?(?:today|this (?:week|month)) | (?:today|this (?:week|month))(?: you(?:['’]ve| have) spent)? | budget | up to | bis zu | fee(?:s)?(?: of)? | charges?(?: \(\S+ gst\))?(?: of)? | gst(?: of)? | gebühr\p{L}* | comisión | frais | tip(?: of)? | cashback(?: \p{L}+){0,2} | exchange rate(?: \S+){0,4} | rate | kurs | = | emi of`, 'giu');
const AFTER = word(String.raw`is (?:your|the) (?:\p{L}+ ){0,3}(?:balance|limit) | (?:is )?available | (?:is )?(?:left|remaining) | (?:total )?(?:balance|limit) | verfügbar | (?:cashback|reward)`, 'iu');

const DAY_WORD = word('on | dated | date | datum | am | vom | el | fecha | le | du | op | at | value date | transaction date | date time', 'iu');
interface Sum { at: number; to: number; money?: Money; text: string }

/** Every sum in the text, also one whose currency or figure cannot be told: then `money` is missing, and nobody may pass over it. */
function sums(t: string, p: Post): Sum[] {
  const out: Sum[] = [], sign = String.raw`(?:(?:US|A|C|S|HK|NZ)\$|₹|\$|£|€|Rs\.?|INR\.?|(?<![A-Z])[A-Z]{3}(?=[\s.:]?\d|\s[-–]?\d))`, figure = String.raw`\d(?:[\d.,'’]|[\u00a0\u202f ](?=\d{3}(?!\d)))*\d|\d`;
  const re = new RegExp(String.raw`(?<![\p{L}\d])(?<a>${sign})[:.]?\s?[-–+]?\s?(?<n>${figure})(?:/-)?(?![\d%])(?:\s?(?<c>[A-Z]{3})(?!\p{L}))?|(?<![\p{L}\d.,/:-])(?<m>${figure})\s?(?<b>€|£|₹|\$|EUR|USD|GBP|INR|Euro?s?|Rupees)(?!\p{L})`, 'gu');
  for (const m of t.matchAll(re)) {
    const g = m.groups!, mark = (g.a ?? g.b).replace(/[.:]$/, ''), unit = unitOf(mark, g.c, p); if (unit === null) continue;
    const figure = (g.n ?? g.m).replace(/[.,]$/, ''), n = unit ? parse(figure, unit, p.decimal) : null;
    out.push({ at: m.index, to: m.index + m[0].length, text: m[0], ...(unit && n !== null ? { money: { n, unit } } : {}) });
  }
  return out;
}
/** null: no currency at all, only three capitals before a number. undefined: a currency, but nobody can say which. */
function unitOf(mark: string, after: string | undefined, p: Post): string | null | undefined {
  const m = mark.toUpperCase(), named: Record<string, string> = { 'US$': 'USD', A$: 'AUD', C$: 'CAD', S$: 'SGD', HK$: 'HKD', NZ$: 'NZD', '₹': 'INR', RS: 'INR', RUPEES: 'INR', '€': 'EUR', EURO: 'EUR', EUROS: 'EUR', '£': 'GBP' };
  if (m === '$') return after && isCurrency(after) ? after : p.unit === 'USD' ? 'USD' : undefined;
  return named[m] ?? (isCurrency(m) ? m : null);
}
/** The country's way of writing first. The other way only where it can mean nothing else: "12.99 EUR" has two figures at its end, and "1.500" is refused. */
function parse(s: string, unit: string, decimal: '.' | ','): number | null {
  const own = parseMinor(s, unit, decimal), other = decimal === '.' ? ',' : '.', d = digitsOf(unit); if (own !== null) return own;
  return d === 2 && new RegExp(`^\\d{1,3}(?:[${decimal === '.' ? '.' : ','} ’']?\\d{3})*\\${other}\\d{2}$`).test(s) ? parseMinor(s, unit, other) : null;
}

const NOT_END = /(?:\b(?:rs|no|nos|a\/c|ref|mr|mrs|ms|dr|ltd|pvt|inc|co|st|txn|trxn|avl|bal|info|approx|nr|str|bzw|inkl|zzgl|sr|sra|av|bal|vs|inr)|\b\p{L}|\d)$/iu;
/** The stretch around a place: from the last end of a sentence or cell to the next. */
function sentence(t: string, at: number): [number, number] {
  let from = 0, to = t.length;
  for (const m of t.matchAll(/[.!?](?= )| \| /gu)) { const bar = m[0] === ' | ', after = t[m.index + 2] ?? ''; if (!bar && m[0] === '.' && (NOT_END.test(t.slice(Math.max(0, m.index - 8), m.index)) && !/\p{Lu}/u.test(after))) continue; if (m.index < at) from = m.index + m[0].length; else { to = m.index; break; } }
  return [from, to];
}

/** `subject` is part of what is read. `sent`: the day in the head of the mail, for one that prints none. */
export function readAlert(body: string, subject: string, sent: Day | undefined, p: Post, issuer: { app?: boolean; card?: boolean }): Read {
  const t = clean(body, 4000).replace(/(\d{1,2})(?:º)? de (\p{L}{3,12}) (?:de|del) (\d{4})/giu, '$1 $2 $3'), all = `${subject} | ${t}`, unread: Read = { is: 'unread' };
  for (const [why, re] of NOT) if (re.test(all)) return { is: 'nothing', why };
  const found = sums(t, p); if (!found.length) return { is: 'nothing', why: 'no money' };

  // A statement of a card or a bill: what is owed, and by when.
  const owed = due(t, found, p); if (owed === 'due') return unread; if (owed) return { is: 'bill', ...owed, payee: '', ...where(t, issuer), words: line(t, owed.at) };

  const before = (s: Sum, i: number) => t.slice(Math.max(sentence(t, s.at)[0], found[i - 1]?.to ?? 0, s.at - 48), s.at), cells = (s: Sum) => { const at = t.lastIndexOf(' | ', s.at - 1), from = t.lastIndexOf(' | ', at - 1); return s.at - at <= 5 && at > 0 ? t.slice(Math.max(from + 3, 0, at - 48), at) : ''; };
  const explained = (s: Sum, i: number) => { const near = `${cells(s)} ${before(s, i)}`, hits = [...near.matchAll(FIGURE)], last = hits.at(-1); if (last) { const rest = near.slice(last.index + last[0].length); if (!moved(rest)) return true; } return new RegExp(`^\\s?${AFTER.source}`, 'iu').test(t.slice(s.to, s.to + 40)); };
  const main = found.filter((s, i) => !explained(s, i)); if (!main.length) return { is: 'nothing', why: 'no money' };
  if (main.some((s) => !s.money)) return unread;
  const different = [...new Map(main.map((s) => [`${s.money!.n}${s.money!.unit}`, s])).values()]; let sum = different[0], home: Money | undefined;
  if (different.length === 2) { const [a, b] = different, own = a.money!.unit === p.unit ? a : b, other = own === a ? b : a; if (own.money!.unit !== p.unit || other.money!.unit === p.unit) return unread; sum = other; home = own.money; }
  else if (different.length > 2) return unread;
  if (!sum.money!.n) return { is: 'nothing', why: 'no money' };
  const money = sum.money!, places = main.map((s) => sentence(t, s.at)), said = places.map(([a, b]) => t.slice(a, b));

  // To come, and not yet moved.
  const later = LATER.test(all), about = where(t, issuer);
  if (later) {
    if (!said.concat(subject).some((s) => AHEAD.test(s)) || credit(all)) return moved(subject) || said.some((s) => way(s)) ? unread : { is: 'nothing', why: 'no money' };
    const day = dayIn(t, sum, p, sent, true); return day && (!sent || day >= sent) && !home ? { is: 'coming', money, day, payee: payee(t, sum, p), ...about, words: line(t, sum.at) } : unread;
  }
  // Which way: from the sentence with the sum, then from the subject and the headings, and never from two that disagree.
  const ways = said.map(way).filter((w) => w !== undefined), wide = ways.length ? ways : [way(subject), way(t)].filter((w) => w !== undefined), first = wide[0];
  if (!first) return { is: 'nothing', why: 'no money' }; if (first === 'both' || wide.some((w) => w !== first)) return unread;
  const day = dayIn(t, sum, p, sent, false); if (!day || (sent && (day > plus(sent, 1) || day < plus(sent, -45)))) return unread;
  const back = first === 'back', to = back ? 'in' : first, kind = kindOf(`${said.join(' ')} ${subject}`, t, to, back, about.on, p), who = payee(t, sum, p), ref = refIn(t);
  return { is: 'entry', money, ...(home ? { home } : {}), way: to, day, payee: who, ...about, ...(ref ? { ref } : {}), kind, words: line(t, sum.at) };
}

// ---- the pieces
const OUTS = word(OUT), INS = word(IN), BACKS = word(BACK), NOTYET = new RegExp(`(?<!\\p{L})${YET} ?$`, 'iu');
const real = (s: string, re: RegExp) => [...s.matchAll(re)].filter((m) => !NOTYET.test(s.slice(Math.max(0, m.index - 40), m.index)));
const moved = (s: string) => real(s, OUTS).length + real(s, INS).length + real(s, BACKS).length > 0;
const credit = (s: string) => /(?:refund|credited|reversed|gutgeschrieben|erstattet|abonará)/iu.test(s);
/** The first verb speaks about the person's own side: "debited from your account and credited to Asha". Money given back is neither, whatever else the sentence says. */
function way(s: string): 'out' | 'in' | 'back' | 'both' | undefined {
  if (real(s, BACKS).length) return 'back';
  const out = real(s, OUTS), into = real(s, INS); if (!out.length && !into.length) return undefined; if (!into.length) return 'out'; if (!out.length) return 'in';
  const own = (m: RegExpMatchArray, w: 'out' | 'in') => new RegExp(`^${esc(m[0])}(?: \\p{L}+){0,2}? (?:${w === 'out' ? 'from|on|to|using|with|von|de|desde|van' : 'to|in|into|on|auf|en|sur|op'}) ${YOURS}`, 'iu').test(s.slice(m.index));
  const a = out.some((m) => own(m, 'out')), b = into.some((m) => own(m, 'in')); if (a !== b) return a ? 'out' : 'in';
  // "Payment of ... received" and "sent you" are one saying with two verbs in it.
  if (/(?:payment|transfer|zahlung|pago|paiement|betaling) (?:of |from |over |von |de |van )?.{0,60}?(?:received|erhalten|recibido|reçu|ontvangen|credited|gutgeschrieben)|received (?:a |your )?(?:\p{L}+ )?payment|(?:sent|paid) you|paid into|te ha enviado/iu.test(s)) return 'in';
  if (/credit card/iu.test(s) && out[0].index < into[0].index) return 'out';
  return out[0].index < into[0].index && /\band\b/iu.test(s.slice(out[0].index, into[0].index)) ? 'out' : 'both';
}
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function due(t: string, found: Sum[], p: Post): { money: Money; day: Day; at: number } | 'due' | undefined {
  const label = word(String.raw`total (?:amount |payment )?due | total outstanding(?: due)? | (?:new |statement |current )balance | amount due | total dues | (?:rechnungsbetrag|gesamtbetrag|abrechnungsbetrag|zu zahlender betrag) | (?:importe|total) a pagar | montant (?:total )?dû | te betalen bedrag`).exec(t), by = word(String.raw`(?:payment )?due (?:date|by|on) | (?:pay|paid) by | is due (?:on|by)? | due:? | fällig (?:am|zum)? | fälligkeit\p{L}* | wird am | fecha (?:de vencimiento|límite)(?: de pago)? | date d['’]échéance | vervaldatum | payable by`, 'giu');
  if (!label) return undefined; const sum = found.find((s) => s.at >= label.index && s.at - label.index - label[0].length < 40); if (!sum) return undefined;
  if (moved(t.slice(...sentence(t, sum.at)))) return undefined;
  const day = [...t.matchAll(by)].flatMap((m) => { const d = new RegExp(`^[\\s:|]{0,6}(?:\\p{L}+,? )?(?<d>${DATE})`, 'iu').exec(t.slice(m.index + m[0].length, m.index + m[0].length + 45)); const x = d && dayOfText(d.groups!.d, p.dates); return x ? [x] : []; })[0];
  return sum.money?.n && day ? { money: sum.money, day, at: sum.at } : 'due';
}

/** The card or the account. A debit card is a way to the account, and its number is not the account's. */
function where(t: string, issuer: { card?: boolean }): { on: 'account' | 'card'; ends?: string } {
  const credit = word(String.raw`credit card | kreditkarte | tarjeta de crédito | carte de crédit | creditcard`).test(t) || !!issuer.card, debit = word(String.raw`debit card | debitkarte | girocard | tarjeta de débito | atm card | betaalpas | carte de débit`).test(t);
  const NUMBER = String.raw`(?:[Xx*•.#]{1,14}[\s-]?)*(?<e>\d{3,4})(?![\d,.]\d|\d)`, near = (what: string) => new RegExp(String.raw`(?<!\p{L})${what}(?:(?: |\/)(?:account|card|no|number|bank|savings|current|checking|xx|ending|end|with|in|by|the|a\/c|konto|nr|mit|der|endziffern?|endend|auf|terminada|acabada|en|se|terminant|par|eindigend|op|member|cardmember)\.?)*[\s:|(]*(?:\()?${NUMBER}`, 'iu').exec(t);
  const card = near(some('credit card|card|karte|kreditkarte|tarjeta|carte|creditcard|kaart')), account = near(some(String.raw`a\/c|acct|account|a\/c\.|ac|konto|cuenta|compte|rekening|iban`));
  if (credit && !(debit && !card)) { const e = card ?? account; return { on: 'card', ...(e ? { ends: e.groups!.e.slice(-4).padStart(4, '0') } : {}) }; }
  return { on: 'account', ...(account && account.groups!.e.length >= 3 ? { ends: account.groups!.e.slice(-4) } : {}) };
}

/** The day that is printed near the sum. Two different ones that could both be meant leave it open, unless a word says which. */
function dayIn(t: string, sum: Sum, p: Post, sent: Day | undefined, ahead: boolean): Day | undefined {
  const all = [...t.matchAll(new RegExp(`(?<![\\d/.-])${DATE}(?![\\d/])`, 'giu'))].flatMap((m) => { const d = dayOfText(m[0].replace(/,$/, ''), p.dates, ahead ? sent && plus(sent, 300) : sent && plus(sent, 1)); return d ? [{ d, at: m.index }] : []; });
  if (!all.length) return ahead ? undefined : sent; const [a, b] = sentence(t, sum.at), here = all.filter((x) => x.at >= a && x.at < b), told = all.filter((x) => DAY_WORD.test(t.slice(Math.max(0, x.at - 22), x.at)));
  const pick = (xs: typeof all) => (new Set(xs.map((x) => x.d)).size === 1 ? xs[0].d : undefined), fit = (xs: typeof all) => xs.filter((x) => (ahead ? !sent || x.d >= sent : !sent || (x.d <= plus(sent, 1) && x.d >= plus(sent, -45))));
  return pick(fit(here)) ?? pick(fit(told)) ?? pick(fit(all)) ?? fit(here)[0]?.d;
}

const STOP = String.raw`(?= (?:on|dated|via|using|will|from your|to your|with your|ref|reference|upi|utr|imps|neft|has|have|was|is|for|at \d|am|um|vom|mit|auf|el|con|le|avec|op|met|date|if|the available|available|avl|not you|txn|transaction|your|card)(?![\p{L}])|[.,;(]? \||[;|(]|\. |\.$|,? \d{1,2}[-/. ]|$)`;
function payee(t: string, sum: Sum, p: Post): string {
  const [a, b] = sentence(t, sum.at), s = t.slice(a, b), take = (re: RegExp, x: string) => { for (const m of x.matchAll(re)) { const w = named(m.groups!.p); if (w) return w; } return ''; };
  const label = new RegExp(String.raw`(?<!\p{L})(?:merchant(?: name)?|payee(?: name)?|paid to|beneficiary(?: name)?|info|transaction info|details|description|narration|remarks?|recipient|sender|from merchant|sent to|received from|händler|empfänger|auftraggeber|verwendungszweck|comercio|concepto|beneficiario|ordenante|commerçant|bénéficiaire|libellé|winkel|naar|tegenpartij|where|shop|to|from|at) ?(?:: ?\|?|\|) ?(?<p>[^|]{2,80}?)(?= \||$|\. | (?:date|amount|ref\p{L}*|on|available) ?:)`, 'giu');
  const plain = new RegExp(String.raw`(?<!\p{L})(?:at|to|towards|from|by|with|in favou?r of|on account of|bei|an|von|en|a|de|chez|à|bij|aan|naar|van) (?=(?:vpa \S+@\S+ ?\(?|merchant |the merchant )?(?<p>[^|]{2,80}?)${STOP})`, 'giu');
  return take(plain, s.slice(Math.max(0, sum.to - a)).replace(/^[^\p{L}]*/u, ' ')) || take(label, t) || take(plain, s) || '';
}
const NOBODY = new RegExp(`^(?:${YOURS}|the|a|an|this|our|us|me|you|any|be|vpa|der|die|das|dem|den|einem?|einer|la|el|los|le|les|de|het|una?|credit|debit|bank|account|a/c|card|konto|cuenta|compte|rekening|\\d|x{2,}|\\*)(?![\\p{L}])`, 'iu');
/** A transfer's own path: UPI/P2M/600000000103/AIRTEL. The name is the part that has letters and is no code. */
function named(s: string): string {
  let w = clean(s, 80).replace(/\b\S+@\S+\s?/gu, '').replace(/^[\s:(*-]+|[\s:)*,.-]+$/g, '');
  if (/^[A-Z0-9 ]{2,8}[/:-]|\/.*\//.test(w)) w = w.split(/[/:]/).filter((x) => /\p{L}{3}/u.test(x) && !/^(?:upi|p2[am]|imps|neft|rtgs|ach|nach|pos|ecom|vps|mmt|inb|dr|cr|\w*\d{5,}\w*)$/i.test(x.trim())).at(0)?.trim() ?? '';
  return NOBODY.test(w) || !/\p{L}{2}/u.test(w) ? '' : calm(w);
}
/** Twelve figures for UPI and IMPS, or a longer code that is called a reference. A short one repeats, and a repeated number must not join two payments. */
function refIn(t: string): string | undefined {
  const m = /(?:ref(?:erence)?(?: ?(?:no|number|id|#))?|utr(?: ?(?:no|number))?|rrn|transaction (?:id|number|reference)|txn (?:id|no)|upi(?:\/p2[am])?|imps|neft|rtgs)[\s.:#|/-]*(?:is |no\.? ?|number |: ?)*(?<r>(?=[A-Z]*\d)[A-Z]{0,6}\d{8,22})(?![\d\p{L}])/iu.exec(t); return m?.groups!.r;
}
function kindOf(s: string, t: string, to: 'out' | 'in', back: boolean, on: 'account' | 'card', p: Post): Kind {
  const has = (w: string, x = s) => word(w, 'iu').test(x);
  if (has(String.raw`cash ?back | cashback`) && to === 'in') return 'cashback';
  if (back) return 'refund';
  const bill = String.raw`credit card (?:bill|payment|dues|outstanding) | (?:towards|to|for) (?:your )?(?:\S+ ){0,3}credit card | card (?:bill|payment) | kreditkartenabrechnung | cred`;
  if (on === 'card' && to === 'in') return has(String.raw`payment | paid | autopay | zahlung | pago`, `${s} ${t}`) ? 'card-payment' : 'refund';
  if (to === 'in') return has(String.raw`salary | payroll | gehalt\p{L}* | lohn | nómina | salaire | salaris | direct deposit`) ? 'salary' : has(String.raw`interest | int\.? pd | zinsen | intereses | intérêts | rente`) ? 'interest' : 'receive';
  if (on === 'account' && has(bill)) return 'card-payment';
  if (has(String.raw`atm | cash withdrawal | withdrawn | withdrawal | withdrew | abgehoben | abhebung | geldautomat\p{L}* | bargeld\p{L}* | cajero | retirada | retirado | retrait | distributeur | gepind | geldautomaat | geldopname | cash machine`)) return 'cash';
  if (has(String.raw`emi | loan | kredit\s?rate | darlehen | préstamo | hypothek | mortgage`) && on === 'account') return 'loan';
  if (has(String.raw`mutual fund | sip | nps | ppf | recurring deposit | fixed deposit | sparplan`)) return 'save';
  if (has(String.raw`annual fee | late (?:payment )?fee | service charge | finance charge | maintenance charge | sms charges? | kontoführung\p{L}* | gebühr\p{L}* | comisión | frais`)) return 'fee';
  void p; return 'spend';
}
/** The one sentence it was read from. "Why do you think this?" shows it, and it is all that is kept of the mail. */
const line = (t: string, at: number): string => { const [a, b] = sentence(t, at), from = Math.max(a, at - 140); let s = t.slice(from, b); if (s.length < 40) s = t.slice(Math.max(0, from - 60), Math.min(t.length, b + 80)); return clean(s.replace(/ \| /g, ' '), 200); };
