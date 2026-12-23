// What a bank's mail says happened, worked out from its words and not from a form for each bank. Banks change their wording; the few things a mail has to say do not change:
// one sum, that money moved and has not merely been asked for, which way it went, and when. Each of these has to be proved. What cannot be proved is "unread", and is counted.
// Nothing here follows a mail: no link, no picture, no order. The payee is a stranger's text and only ever shown or compared.
import type { Day } from '@vidura/core';
import { DATE, dayOfText, plus } from './dates.ts';
import { digitsOf, isCurrency, parseMinor, type Money } from './money.ts';
import type { Kind } from './pack.ts';
import { PLAIN as KNOWN } from './plain-words.ts';
import type { Post } from './posts.ts';
import { calm, clean } from './text.ts';

export type Read =
  | { is: 'entry'; money: Money; home?: Money; way: 'out' | 'in'; day: Day; payee: string; ends?: string; on: 'account' | 'card'; ref?: string; at?: string; kind: Kind; words: string }
  | { is: 'coming' | 'bill'; money: Money; day: Day; payee: string; ends?: string; on: 'account' | 'card'; words: string }
  | { is: 'nothing'; why: 'code' | 'failed' | 'offer' | 'asked' | 'no money' }
  | { is: 'unread' };

const some = (words: string) => `(?:${words.trim().split(/\s+\|\s+/).join('|')})`;
/** A word by itself, in any script. */
const word = (words: string, flags = 'giu') => new RegExp(`(?<![\\p{L}\\p{N}])${some(words)}(?![\\p{L}\\p{N}])`, flags);

// ---- what a mail must not be
/** The first that fits says why nothing is kept. They are looked for in the whole mail, the subject too: a mail that says "failed" anywhere is not taken for a payment. */
const NOT: [Extract<Read, { is: 'nothing' }>['why'], RegExp][] = [
  ['code', word(String.raw`(?:is|as) (?:the|your) (?:\w+ ){0,3}(?:otp|one[- ]time (?:password|passcode|pin|code)|verification code|security code) | (?:your|the) (?:\w+ ){0,3}(?:otp|one[- ]time (?:password|passcode|pin|code)|verification code|security code)(?: \([^)]*\))?(?: \w+){0,8}? (?:is|:) ?\d[\d -]* | (?:use|enter) (?:\w+ ){0,3}(?:otp|code)?:? ?\d{4,8} | (?:otp|code) for (?:your |the )?(?:transaction|payment|login|purchase) | \d{4,8} (?:is|ist|es|est) (?:\p{L}+ ){1,4}(?:otp|code|tan|código|einmal\p{L}*) | (?:ihre|deine|ihr|dein) (?:tan|einmal\p{L}*|bestätigungscode)(?: \p{L}+){0,4}:? ?\d[\d -]* | (?:tan|code|código|einmal\p{L}*)(?: \p{L}+){0,3} ?(?:lautet|es|est|is|:) ?\d[\d -]*`, 'iu')],
  ['failed', word(String.raw`declined | unsuccessful | not (?:been )?(?:successful|processed|completed|authori[sz]ed|approved|go through) | (?:was|were|is|has been|couldn['’]?t be|could not be|can['’]?t be|cannot be) (?:rejected|refused|dishonou?red|bounced|blocked|cancelled|canceled) | (?:has|have) failed | failed | failure | could(?: not|n['’]t) (?:be )?(?:process|complete|debit|go through|take)\p{L}* | (?:cheque|check|payment|direct debit) (?:\S+ ){0,6}(?:was |has been |is )?(?:returned|dishonou?red|bounced) | returned (?:unpaid|for|due|because|as) | (?:cheque|check|instrument)(?:[^|]{0,160}?) (?:returned|dishonou?red|bounced) | returned by the | insufficient (?:funds|balance) | didn['’]t go through | abgelehnt | fehlgeschlagen | nicht (?:ausgeführt|erfolgreich|durchgeführt|eingelöst|möglich) | gescheitert | storniert | rechazad[oa]s? | denegad[oa]s? | no se ha podido | refusée? | rejetée? | échoué | geweigerd | mislukt | niet gelukt`, 'iu')],
  ['asked', word(String.raw`sent you an invoice | here['’]s your invoice | (?:has|have|is|are) (?:requested|requesting|sent you a request) | requested (?:money|a payment|payment) | requests? (?:money|payment|you|₹|rs|\$|£|€) | (?:collect|payment|money) request | request(?:ed)? (?:of|for) (?:rs|inr|₹|\$|£|€|usd|gbp|eur) | approve (?:the |this )?(?:request|payment|transaction) (?:in|on|to) | möchte \p{L}+ erhalten | fordert | geldanforderung | zahlungsanforderung | solicita | betaalverzoek | demande de paiement`, 'iu')],
  ['offer', word(String.raw`pre-?approved | pre-?qualified | apply (?:now|today) | limited[- ]period | get up to | up to \S+ ?\S* (?:cashback|off|loan) | eligible for | (?:exclusive|special) offer | t&c apply | convert (?:it|this|your)(?: \p{L}+){0,4} (?:in)?to (?:easy |no[- ]cost |smart)?emis? now! | earn (?:up to|\d+%) | win \S* ?[\d₹$£€] | jetzt (?:beantragen|sichern) | bis zu \S+ (?:kredit|bonus) | solicita(?:lo)? ahora | hasta \S+ de (?:regalo|crédito)`, 'iu')],
];
/** Said of something that is to come, or may come. It stands before a verb for money moving, and then that verb is no proof. */
const YET = String.raw`(?:will|shall|would|may|might|can|could|to|must|should|if|when(?:ever)?|once|until|before|wird|werden|würde|kann|wenn|sobald|sera|será|serán|se cargará|wordt|zal|zullen|not|never|nicht|no|ne|niet)(?: (?:be|then|soon|automatically|also|shortly|have been|has been|am \S+|von \S+|\p{L}+ly))*`;
const LATER = word(String.raw`(?:will|shall) (?:\p{L}+ ){0,3}(?:be |get )?(?:\p{L}+ )?(?:auto-?)?(?:debited|charged|deducted|collected|taken|processed|paid|credited|refunded|reversed|renew|reflect\p{L}*|receive|send|pay|arrive|withdrawn) | we(?:['’]| wi)ll (?:\p{L}+ ){0,3}(?:charge|collect|take|debit|send|refund|credit|process|withdraw) | (?:is|are|been|has been) (?:scheduled|initiated|due|set up) | scheduled (?:for|to|payment|transfer) | upcoming | (?:refund|payment) (?:request )?(?:is|has been) (?:being )?(?:processed shortly|raised|registered|accepted|initiated|requested) | in (?:the next )?\d+(?: ?(?:-|to|–) ?\d+)? (?:business |working |bank)?(?:days|hours) | within \d+ (?:business |working )?(?:days|hours) | wird (?:\S+ ){0,8}(?:abgebucht|eingezogen|belastet|gutgeschrieben|erstattet|ausgeführt|fällig) | (?:vorgemerkt|geplant|terminiert) | se (?:cargará|abonará|realizará|cobrará) | programad[oa] | sera (?:\p{L}+ ){0,2}(?:débité|prélevé|crédité|remboursé)e? | wordt (?:\S+ ){0,8}(?:afgeschreven|geïncasseerd|bijgeschreven)`, 'iu');
const AHEAD = word(String.raw`(?:will|shall) (?:\p{L}+ ){0,2}(?:be |get )?(?:\p{L}+ )?(?:auto-?)?(?:debited|charged|deducted|collected|taken|renew(?:ed)?|withdrawn) | we(?:['’]| wi)ll (?:\p{L}+ ){0,2}(?:charge|collect|take|debit|withdraw|send|pay) | (?:auto-?(?:pay|debit)|mandate|standing instruction|e-?mandate|subscription|direct debit|scheduled (?:payment|transfer)|upcoming (?:payment|debit)) (?:\S+ ){0,12}(?:is |are )?(?:scheduled|due|upcoming|set)(?: for| on)? | (?:is|are) (?:scheduled|due) (?:for|to be|on) | upcoming (?:auto-?(?:pay|debit)|mandate|payment|direct debit|debit|charge) | wird (?:\S+ ){0,8}(?:abgebucht|eingezogen|belastet) | se cargará | sera (?:\p{L}+ ){0,2}(?:débité|prélevé)e? | wordt (?:\S+ ){0,8}(?:afgeschreven|geïncasseerd)`, 'iu');

// ---- small print
/** Words of what holds in general, and not of what happened: conditions, advice, warnings, offers. */
const GENERAL = word(String.raw`if | never | always | any | unless | whenever | in case | please | kindly | do not | don['’]t | did you know | you can(?:not)? | to (?:dispute|report|know|stop|block|unsubscribe|view|manage|learn) | offer | t&c | terms | apply | earn | refer | voucher | bonus | disclaimer | confidential | liable | liability | need (?:funds|help|cash) | go green | not you | not done by you | having trouble | nicht richtig dargestellt | im browser | antworten sie nicht | spend rs | switch to | karte verloren | sperren sie | vous est adressé | write to | transaction reported late | view (?:it )?in | reply | call | sms | visit | subject to status | (?:is|are) authori[sz]ed by | member fdic | equal housing | you are getting this | thank you for (?:banking|using our) | greetings from | offer valid | message rates | arranged overdrafts | are protected | see something | lock your | as per rbi | p\.a | we['’]ll never | system generated | bitte | nie | niemals | falls | wenn | jamais | en cas | nunca | no responda | nooit | als u | mocht u`, 'iu'), PRINT = /^\P{L}*(?:response time|get an? instant|download (?:your|our|the)|(?:alerts|refunds) (?:for disputed charges )?can |report it |forward (?:it|this) to|sign in to|for help|not sure this|do not recogni[sz]e|refer a friend|(?:interest-free|unarranged) overdraft|all rights reserved|nmls|dies ist eine automatische|bei fragen|mensaje automático|ayuda (?:y|en)|dit is een automatisch|vragen\?|message automatique|merci de ne pas|contestez|une opération inconnue|une question|an? (?:failed|declined|unsuccessful) (?:\p{L}+ ){0,2}(?:payment|transaction|transfer) is (?:returned|refunded|reversed|credited)|this is a service (?:message|mail|e-?mail)|(?:\p{L}+ ){1,4}may record|iets niet goed|je kunt|si no (?:ves?|puedes?)|puedes devolver|ábrelo|this refund will not be considered)/iu;
/** Whatever tells what became of this very payment is news, also between the advice. Only a plain "if" is not: "if your payment failed, call us". */
const ABOUT = /(?<!\p{L})(?:th(?:is|e|at|ese|ose)|your|its?|above|said|dies\p{L}*|die|der|ihre?|deine?|cett?e|votre|le|la|est[ae]|tu|su|el|deze|dit|uw|je|het)(?!\p{L})[^|]*(?<!\p{L})(?:declined|failed|unsuccessful|revers\p{L}*|return(?:ed|s)?|refunded|cancel\p{L}*|void\p{L}*|bounced|rejected|refused|(?:was|were|been|is) blocked|not (?:been )?(?:made|completed|processed|paid|gone|go|final|yours?|yet|happen\p{L}*|taken|charged|debited|credited|successful)|never (?:made|completed|left|went|arrived)|pending|on hold|test|example|sample only|abgelehnt|storniert|zurück\p{L}*|fehlgeschlagen|nicht (?:ausgeführt|gebucht|belastet)|refusé\p{L}*|annulé\p{L}*|remboursé\p{L}*|rejeté\p{L}*|rechazad\p{L}*|anulad\p{L}*|devuelt\p{L}*|cancelad\p{L}*|geweigerd|mislukt|geannuleerd|teruggeboekt|teruggestort)(?!\p{L})/iu;
const PERHAPS = /^\P{L}*(?:if|(?:do not|never) share|in case|when|whenever|unless|falls|wenn|sollte\p{L}*|si|en cas|als|indien|an? (?:failed|declined|unsuccessful) [^|]*? is |refunds |we (?:will )?never)(?!\p{L})/iu;
const OWN = /[Xx*•]{2,}[ -]?\d{3}|(?:ending|endet|endziffern|terminada en|terminant par)(?: in| with| on)? \d{3}|(?:a\/c|account|card|konto|compte|cuenta) (?:no\.? ?)?[Xx*•(]*\d{3,4}(?!\d)/iu, DAYS = new RegExp(`(?<![\\p{L}\\d/.-])${DATE}(?![\\d/])`, 'giu');
/** The mail without its small print. A sentence that has a day or an account of the person's in it is never small print, whatever else it says. */
function noPrint(t: string, p: Post, sent: Day | undefined): string {
  const near = (s: string) => [...s.matchAll(DAYS)].some((m) => { const d = dayOfText(m[0].replace(/,$/, ''), p.dates, sent); return !!d && (!sent || (d >= plus(sent, -45) && d <= plus(sent, 45))); });
  let out = '', from = 0; const ends = [...t.matchAll(/[.!?](?= )| \| |$/gu)];
  for (const m of ends) {
    if (m.index < from) continue; if (m[0] === '.' && NOT_END.test(t.slice(Math.max(0, m.index - 8), m.index)) && !/\p{Lu}/u.test(t[m.index + 2] ?? '')) continue;
    const to = m.index + (m[0] === ' | ' ? 3 : m[0].length), s = t.slice(from, to); from = to; if (!(GENERAL.test(s) || PRINT.test(s)) || ABOUT.test(s) && !PERHAPS.test(s) || OWN.test(s) || near(s)) out += s;
  }
  return out.replace(/(?: \|)+ $/, '').replace(/^\s*\| /, '').trim();
}

// ---- what is not plain
/** Money that is only set aside, or not there yet. Nobody writes this in small print, so it counts wherever it stands. */
const ASIDE = word(String.raw`(?:on|a|the|this|authori[sz]ation) hold | pre-?authori[sz]\p{L}* | pending | provisional(?:ly)? | temporary credit | chargeback | clearance | (?:after|until|under) clearing | reali[sz]ation | earmarked | reserviert | vorgemerkt | retenido`, 'iu');
/**
 * Money that went and came again, a correction, a cheque that is not cleared, something begun and not finished: each of these can be said in a hundred ways, and half of them turn a sign round.
 * So nothing is worked out from them. Such a mail is unread, and the statement says what became of it.
 */
const TANGLED = word(String.raw`(?:sent|came|come|paid|given|gave|taken|put|credited|brought|moved) (?:it |them )?back | back (?:from|to) your | (?:took|taken|take) [^|.]{0,40}? back | returned | by mistake | in error | erroneous(?:ly)? | incorrect(?:ly)? | wrong(?:ly)? | twice | duplicate | dispute[ds]? | chargeback | proved | valid charge | temporary credit | provisional | charged again | cancell?ed | did not (?:give|dispense) | not dispensed | adjust(?:ed|ment) | re-?credited | re-?debited | initiated | in progress | being processed | under process | pending | subject to | realisation | realization | (?:after|until|under) clear(?:ing|ance) | for deposit | check deposit | cheque deposit | (?:received|got) your (?:cheque|check) | after review | usually available | pre-?authori[sz]ation | authori[sz]ation hold | on hold | blocked | held | earmarked | reserved | released | converted (?:in)?to | between your | your own (?:account|card) | exchanged | zurückgebucht | rückgabe | rücklastschrift | zurückgegeben | vorgemerkt | irrtümlich | devuelto por | retenido | anulado | annulé | rejeté | teruggeboekt | gestorneerd | veranlasst`, 'iu');
/** A credit that is taken away again. "Credit card" is no credit. */
/** A "not" in the news itself, a guess, a sum over many payments, or a word about another mail. The small print is gone by now, so none of these is said in passing. */
const LOOSE = word(String.raw`not | no(?= (?:money|amount|payment|debit|charge|funds|longer|transaction|se)(?!\p{L})) | without | nor | cannot | hasn['’]t | haven['’]t | wasn['’]t | weren['’]t | didn['’]t | isn['’]t | nicht | kein\p{L}* | sin | pas | aucun\p{L}* | niet | geen | approx\p{L}* | roughly | estimated? | about(?= ?[\p{Sc}R]) | weekly | monthly summary | summary of (?!your transaction) | (?:last|past|previous) (?:week|month|quarter|year|\d+ days) | so far | in total | altogether | correction | corrected | revised | supersedes | earlier (?:mail|email|message|alert) | ignore | partial(?:ly)? | split | your share | on behalf | as an example | for example | test (?:mail|message|alert|transaction)`, 'iu');
const UNCREDIT = /(?:credit(?!\s?card)|refund|cashback|salary|deposit)[^|]{0,60}(?:revers|debited|taken|withdrawn|recover|deducted)|(?:revers|recover|withdr)\p{L}*[^|]{0,30}(?:credit(?!\s?card)|refund|cashback|salary)/iu;
/** Somebody else's account was credited. */
const THEIRS = /(?:account|a\/c|ac)(?: no\.?)? \S+ of (?!your)\p{L}|(?<!on )(?:account|a\/c) of (?!your)\p{L}/iu;

// ---- which way
const OUT = String.raw`debited | debit of | deducted | spent | withdrawn | withdrawal(?: of)? | paid | payment (?:of|to) | you sent | sent | we have collected | transferred | charged | charge of | purchase(?: of| at)? | (?:was|were|been) used (?:for|at|to) | used for | transaction (?:of|was made|made) | debit (?:transaction|alert) | transaction has been (?:carried out|made|done) | carried out using | thank you for using your | withdrew | was taken | card transaction | debit (?:by|for) | recovered | ihre überweisung | belastetes konto | made a (?:\S+ )?(?:transaction|purchase|payment) | bought | abgebucht | belastet | abbuchung | lastschrift | bezahlt | gezahlt | überwiesen | kartenzahlung | zahlung (?:von|über|an|bei) | ausgegeben | abgehoben | zahlungsausgang | gezahlt | abhebung | eingezogen | gesendet | umsatz | cargo | cargado | pagado | pago (?:de|con|en|a) | compra(?: de)? | retirada | retirado | enviado | transferido | adeudo | débitée? | prélevée? | prélèvement | payée? | paiement (?:de|par|à) | achat | retrait | envoyée? | afgeschreven | betaald | betaling | gepind | overgeboekt`;
const IN = String.raw`credited | credit (?:of|by|for|transaction|alert) | deposited | deposit of | received | you['’]ve got | added to | added | arrived | has come in | landed | sent you | paid you | paid into | payment from | gutgeschrieben | gutschrift | erhalten | eingegangen | geldeingang | zahlungseingang | eingang | gehaltseingang | abonado | abono | ingresado | ingreso | recibido | te ha enviado | créditée? | reçue? | versée? | bijgeschreven | ontvangen`;
const BACK = String.raw`refund(?:ed)?(?: of)? | reversed | reversal(?: of)? | returned to your | erstattet | erstattung | rückerstattung | rückzahlung | zurückerstattet | reembolso | reembolsado | devolución | devuelto | remboursement | remboursée? | terugbetaling | terugbetaald | terugbetaald`;
const YOURS = String.raw`(?:your|ihr\p{L}*|dein\p{L}*|su|tu|votre|uw|je|jouw)`;

// ---- figures that are not the payment
const FIGURE = word(String.raw`worth | (?:crossing |total )?spends? of | avail(?:able|bl)?\.?(?: \p{L}+){0,3} | avl\.?(?: \p{L}+){0,2} | avl ?bal\.? | limit | balance | bal\.? | outstanding | minimum(?: \p{L}+){0,3} | min\.? | total (?:amount )?due | amount due | dues | saldo | kontostand | verfügbar\p{L}* | limit\p{L}* | disponible | solde | saldo (?:na|disponible) | reward points? | points | remaining | left to spend | threshold | alert (?:limit|amount|for (?:\p{L}+ )*(?:over|above)) | (?:more|greater|less) than | over | above | exceed\p{L}* | exceeds | mindestbetrag | gesamtbetrag fällig | savings? (?:so far|pot) | spent (?:so far |in total )?(?:today|this (?:week|month)) | (?:today|this (?:week|month))(?: you(?:['’]ve| have) spent)? | budget | up to | bis zu | fee(?:s)?(?: of)? | charges?(?: \(\S+ gst\))?(?: of)? | gst(?: of)? | gebühr\p{L}* | comisión | frais | tip(?: of)? | cashback(?: \p{L}+){0,2} | exchange rate(?: \S+){0,4} | rate | kurs | = | emi of`, 'giu');
/** These explain a figure beside another one. Alone they are what the mail is about. */
const ONLY = word(String.raw`cashback | emi of | (?:annual |membership |late |joining |renewal )*fee(?:s)?(?: of)? | charges?(?: of)? | gebühr\p{L}* | comisión | frais`, 'iu');
const AFTER = word(String.raw`(?:or|and) (?:above|more|less|below) | is (?:your|the) (?:\p{L}+ ){0,3}(?:balance|limit) | (?:is )?available | (?:is )?(?:left|remaining) | (?:total )?(?:balance|limit) | verfügbar | (?:cashback|reward)`, 'iu');

const DAY_WORD = word('on | dated | date | datum | am | vom | el | fecha | le | du | op | at | value date | transaction date | date time', 'iu');
const TIMES = /^[\s-]?(?:lakhs?|lacs?|crores?|thousand|million|billion|mn|bn|tausend|mio|mrd|mil(?:lones)?|millions?|duizend|miljoen|k)(?![\p{L}])/iu;
interface Sum { at: number; to: number; money?: Money; text: string }

/** Every sum in the text, also one whose currency or figure cannot be told: then `money` is missing, and nobody may pass over it. */
function sums(t: string, p: Post): Sum[] {
  const out: Sum[] = [], sign = String.raw`(?:(?:US|A|C|S|HK|NZ)\$|₹|\$|£|€|Rs\.?|INR\.?|(?<![A-Z])[A-Z]{3}(?=[\s.:]?\d|\s[-–]?\d))`, figure = String.raw`\d(?:[\d.,'’]|[\u00a0\u202f ](?=\d{3}(?!\d)))*\d|\d`;
  const re = new RegExp(String.raw`(?<![\p{L}\d])(?<a>${sign})[:.]?\s?[-–+]?\s?(?<n>${figure})(?:/-)?(?![\d%])(?:\s?(?<c>[A-Z]{3})(?!\p{L}))?|(?<![\p{L}\d.,/:-])[-–+]?(?<m>${figure})\s?(?<b>€|£|₹|\$|EUR|USD|GBP|INR|Euro?s?|Rupees)(?!\p{L})`, 'gu');
  for (const m of t.matchAll(re)) {
    const g = m.groups!, mark = (g.a ?? g.b).replace(/[.:]$/, ''), unit = unitOf(mark, g.c, p); if (unit === null) continue;
    const figure = (g.n ?? g.m).replace(/[.,]$/, ''), n = unit ? parse(figure, unit, p.decimal) : null;
    // "Rs 1.5 lakh" is not one rupee fifty: the word behind the figure makes it another one.
    if (TIMES.test(t.slice(m.index + m[0].length, m.index + m[0].length + 14))) { out.push({ at: m.index, to: m.index + m[0].length, text: m[0] }); continue; }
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

const NOT_END = /(?:\b(?:rs|no|nos|a\/c|ref|mr|mrs|ms|dr|ltd|pvt|inc|co|st|txn|trxn|avl|bal|info|approx|nr|str|bzw|inkl|incl|zzgl|sr|sra|av|bal|vs|inr)|\b\p{L}|\d)$/iu;
/** The stretch around a place: from the last end of a sentence or cell to the next. */
function sentence(t: string, at: number): [number, number] {
  let from = 0, to = t.length;
  for (const m of t.matchAll(/[.!?](?= )| \| /gu)) { const bar = m[0] === ' | ', after = t[m.index + 2] ?? ''; if (!bar && m[0] === '.' && (NOT_END.test(t.slice(Math.max(0, m.index - 8), m.index)) && !/\p{Lu}/u.test(/^[Xx*]{2}/.test(t.slice(m.index + 2)) ? '' : after))) continue; if (m.index < at) from = m.index + m[0].length; else { to = m.index; break; } }
  return [from, to];
}

/** For the tool that gathers the words of plain alerts. */
export const newsOf = (body: string, sent: Day | undefined, p: Post): string => noPrint(clean(body, 4000), p, sent);
/** `subject` is part of what is read. `sent`: the day in the head of the mail, for one that prints none. */
export function readAlert(body: string, subject: string, sent: Day | undefined, p: Post, issuer: { app?: boolean; card?: boolean; name?: string }): Read {
  const got = judge(body, subject, sent, p, issuer); if (got.is === 'nothing' || got.is === 'unread') return got;
  // Every word of the news has to be understood, or the mail may say something that nobody here has thought of.
  return leftOver(newsOf(body, sent, p), got.payee, issuer.name ?? '').some((w) => !KNOWN.has(w)) ? { is: 'unread' } : got;
}
export { judge as judged };
function judge(body: string, subject: string, sent: Day | undefined, p: Post, issuer: { app?: boolean; card?: boolean }): Read {
  const every = clean(body, 4000).replace(/(\d{1,2})(?:º)? de (\p{L}{3,12}) (?:de|del) (\d{4})/giu, '$1 $2 $3')
    // A heading that has the currency in it, or one line that gives it for the whole table.
    .replace(/\(\$(USD)\)\s*(?=\d)/g, '$1 ').replace(/\((Rs\.?|INR|₹|USD|\$|GBP|£|EUR|€)\)\s*[:|]*\s*(?=\d)/giu, '| $1 ').replace(/^(.*)all amounts (?:are )?in (INR|USD|GBP|EUR)\b/isu, (_, x: string, c: string) => `${x.replace(/(?<=\| )(?=\d[\d,]*\.\d{2}(?: (?:dr|cr))?(?: \||$))/giu, `${c} `)}all amounts in ${c}`), t = noPrint(every, p, sent), all = `${subject} | ${t}`, unread: Read = { is: 'unread' };
  for (const [why, re] of NOT) if (re.test(all)) return { is: 'nothing', why };
  const found = sums(t, p); const none = (): Read => (OWN.test(t) && moved(all) ? unread : { is: 'nothing', why: 'no money' }); if (!found.length) return none();

  // A statement of a card or a bill: what is owed, and by when.
  const owed = due(t, found, p); if (owed === 'due') return unread; if (owed && (TANGLED.test(all) || owed.loose && moved(t))) return unread; if (owed) return { is: 'bill', money: owed.money, day: owed.day, payee: '', ...where(t, issuer, p, 'out'), words: line(t, owed.at) };

  const before = (s: Sum, i: number) => t.slice(Math.max(sentence(t, s.at)[0], found[i - 1]?.to ?? 0, s.at - 48), s.at), cells = (s: Sum) => { const at = t.lastIndexOf(' | ', s.at - 1), from = t.lastIndexOf(' | ', at - 1); return s.at - at <= 5 && at > 0 ? t.slice(Math.max(from + 3, 0, at - 48), at) : ''; };
  const explained = (s: Sum, i: number) => { const near = `${cells(s)} ${before(s, i)}`, hits = [...near.matchAll(FIGURE)], last = hits.at(-1); if (last) { const rest = near.slice(last.index + last[0].length), then = t.slice(s.to, Math.min(sentence(t, s.at)[1], found[i + 1]?.at ?? t.length, s.to + 60)); if (!moved(rest) && !(ONLY.test(last[0]) && moved(then))) return true; } return new RegExp(`^\\s?${AFTER.source}`, 'iu').test(t.slice(s.to, s.to + 40)); };
  const some = found.filter((s) => s.money?.n !== 0), first1 = some.filter((s) => !explained(s, found.indexOf(s))), main = first1.length ? first1 : some.filter((s) => { const near = `${cells(s)} ${before(s, found.indexOf(s))}`; return ONLY.test(near) || ONLY.test(t.slice(s.to, s.to + 24)); }); if (!main.length) return none();
  if (main.some((s) => !s.money)) return unread;
  const different = [...new Map(main.map((s) => [`${s.money!.n}${s.money!.unit}`, s])).values()]; let sum = different[0], home: Money | undefined;
  if (different.length === 2) { const [a, b] = different, own = a.money!.unit === p.unit ? a : b, other = own === a ? b : a; if (own.money!.unit !== p.unit || other.money!.unit === p.unit) return unread; sum = other; home = own.money; }
  else if (different.length > 2) return unread;
  if (!sum.money!.n) return { is: 'nothing', why: 'no money' };
  const money = sum.money!, places = main.map((s) => sentence(t, s.at)), said = places.map(([a, b]) => t.slice(a, b));

  // To come, and not yet moved.
  const later = LATER.test(all);
  if (later) {
    if (credit(all) && said.every((s) => LATER.test(s))) return { is: 'nothing', why: 'no money' };
    if (!said.concat(subject).some((s) => AHEAD.test(s)) || credit(all)) return moved(subject) || said.some((s) => way(s)) ? unread : none();
    const day = dayIn(t, sum, p, sent, true); return day && (!sent || day >= sent) && !home ? { is: 'coming', money, day, payee: payee(t, sum, 'out'), ...where(t, issuer, p, 'out'), words: line(t, sum.at) } : unread;
  }
  if (ASIDE.test(every) || TANGLED.test(all) || LOOSE.test(all) || UNCREDIT.test(all) || THEIRS.test(t) || RETOLD.test(t) || SPLIT.test(t) || said.some(pockets)) return unread;
  // Which way: from the sentence with the sum, then from the subject and the headings, and never from two that disagree.
  const typed = /(?:transaction|txn|tran|entry)?\.? ?(?:type|nature|dr ?\/ ?cr)[ :|–-]+(credit|debit|cr|dr)(?![\p{L}])/iu.exec(t)?.[1].toLowerCase(), told = typed && (typed.startsWith('c') ? 'in' as const : 'out' as const);
  const ways = told ? [told] : said.map(way).filter((w) => w !== undefined);
  // A sentence that has the sum and no word for how it moved proves nothing, whatever stands elsewhere. Only a table says these apart.
  if (!ways.length && said.some((s) => s.split(' ').length > 8)) return unread;
  const signed = main.map((s) => /^[^\d]*([-–+])/u.exec(s.text)?.[1]).find(Boolean), wide = ways.length ? ways : definite([way(subject), way(t)]), first = wide[0] ?? (signed ? signed === '+' ? 'in' : 'out' : undefined); if (signed && first && (signed === '+') !== (first !== 'out')) return unread;
  if (!first) return OWN.test(t) || moved(all) ? unread : { is: 'nothing', why: 'no money' }; if (first === 'both' || wide.some((w) => w !== first)) return unread;
  // The rest of the mail must not say the opposite about the person's own side.
  if (first === 'out' && /credited (?:to|in|into) your|(?:gutgeschrieben|abonado en tu|abonado en su)/iu.test(t) && !/debited|abgebucht|cargado/iu.test(t)) return unread; if (first === 'in' && /debited from your/iu.test(t)) return unread;
  if (first === 'back' && (/(?:revers|storn)/iu.test(said.join(' ')) ? !/(?:credited|posted|refunded)/iu.test(t) : false)) return unread; if (first === 'back' && /(?:debited (?:from|to) your|deducted|we(?:['’]ve| have) (?:taken|charged)|charged to your)/iu.test(t)) return unread;
  if (first === 'in' && new RegExp(`(?:from|debited) (?:${YOURS} )?(?:\\p{L}+ ){0,3}(?:account|a/c) (?:ending |no\\.? )?[Xx*\\d]`, 'iu').test(t)) return unread;
  const day = dayIn(t, sum, p, sent, false); if (!day || (sent && (day > plus(sent, 1) || day < plus(sent, -3)))) return unread;
  const back = first === 'back', to = back ? 'in' : first, about = where(t, issuer, p, to), shaped = said.filter(prose); if (shaped.length && !shaped.some((s) => anchored(s, to))) return unread; const kind = kindOf(`${said.join(' ')} ${subject} ${[...t.matchAll(LABEL)].map((m) => m.groups!.p).join(' ')}`, t, to, back, about.on), who = payee(t, sum, to), ref = refIn(t), at = minuteIn(t);
  return { is: 'entry', money, ...(home ? { home } : {}), way: to, day, payee: who, ...about, ...(ref ? { ref } : {}), ...(at ? { at } : {}), kind, words: line(t, sum.at) };
}

// ---- the pieces
/** The minute of the payment, "14:05", when the mail prints one and no other. A mail that comes twice prints the same one, and two teas do not. */
function minuteIn(t: string): string | undefined {
  const all = new Set([...t.matchAll(/(?<![\d:])([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?(?![\d:])(?: ?([ap])\.?m(?!\p{L}))?/giu)].map(([, h, m, half]) => `${String(half ? (Number(h) % 12) + (half.toLowerCase() === 'p' ? 12 : 0) : Number(h)).padStart(2, '0')}:${m}`));
  const [one] = all; return all.size === 1 && one !== '00:00' ? one : undefined;                              // midnight to the minute is a clock nobody filled in
}
/** A mail that looks back at something told before: a question, a survey, a reminder of it. The first telling counts, this one does not. */
const RETOLD = /(?<!\p{L})(?:as (?:we|you|already|earlier|previously|before|said|told|mentioned)|already (?:told|wrote|said|informed)|we (?:wrote|told|said|informed)|earlier (?:mail|email|message|alert)|(?:please|kindly|to) rate|rate (?:us|our|your|this|it)|how (?:was|did|satisfied|happy)|(?:from )?(?:1|one) to (?:5|10|five|ten)|out of (?:5|10|five|ten)|survey|feedback|wie (?:zufrieden|war)|bewerte\p{L}*|wie bereits|comme (?:déjà|nous)|como (?:ya|te|le))(?!\p{L})/iu;
/** Two accounts of the person in one sentence: money that only changed its pocket, told from both ends. */
const pockets = (s: string): boolean => new Set([...s.matchAll(new RegExp(String.raw`${YOURS} (?:[\p{L}.&]+ ){0,5}?(?:account|acct|a\/c|ac|card|konto|karte|compte|carte|cuenta|tarjeta|rekening)[^|\d]{0,24}(\d{3,6})(?!\d)`, 'giu'))].map((m) => m[1])).size > 1;
/** A sum whose digits do not stand together, "19 99" or cents set small beside it, can be a hundred times wrong. */
const SPLIT = /\p{Sc} ?\d[\d,.]* \d\d(?![\d\-/.:,]|\.? (?:jan|feb|m[aä]r|apr|ma[iy]|jun|jul|aug|sep|o[ck]t|nov|de[cz]))/iu;
const OUTS = word(OUT), INS = word(IN), BACKS = word(BACK), NOTYET = new RegExp(`(?<!\\p{L})${YET} ?$`, 'iu');
const real = (s: string, re: RegExp) => [...s.matchAll(re)].filter((m) => !NOTYET.test(s.slice(Math.max(0, m.index - 40), m.index)));
const moved = (s: string) => real(s, OUTS).length + real(s, INS).length + real(s, BACKS).length > 0;
const credit = (s: string) => /(?:refund|credited|reversed|gutgeschrieben|erstattet|abonará)/iu.test(s);
/** The first verb speaks about the person's own side: "debited from your account and credited to Asha". Money given back is neither, whatever else the sentence says. */
function way(s: string): 'out' | 'in' | 'back' | 'both' | undefined {
  if (real(s, BACKS).length) return 'back';
  // "Credited to the beneficiary" is the far end of money that went out.
  if (FAR.test(s)) return 'out';
  const out = real(s, OUTS), into = real(s, INS); if (!out.length && !into.length) return undefined;
  // Somebody paid towards the person's own card or account.
  if (/paid [^|]{0,48}? (?:to|towards|into|on) your /iu.test(s) && !/(?:^|[^\p{L}])you(?:['’]ve| have)? paid|from your|debited/iu.test(s)) return 'in';
  // "Payment" is a noun and goes both ways: a bank thanks for the one that reached it, and tells of the one that left. Alone it needs a word that says which.
  if (out.length && out.every((m) => PAYMENT.test(m[0]))) {
    if (/(?:thank|receipt|received|posted|credited|acknowledge)/iu.test(s) && /\byour (?:\p{L}+ ){0,3}payment|payment (?:\S+ ){0,5}(?:received|credited|posted)/iu.test(s)) return 'in';
    if (!into.length) return /you(?:['’]ve| have| just)? paid|(?:payment|paid|made)[^|]{0,60}? (?:to|at|from your|using|via|with|through) |card payment|amount paid|(?:zahlung|pago|paiement|betaling|bezahlt|pagado|payée?|betaald)/iu.test(s) ? 'out' : 'both';
  }
  if (!into.length) return 'out'; if (!out.length) return 'in';
  const own = (m: RegExpMatchArray, w: 'out' | 'in') => new RegExp(`^${esc(m[0])}(?: \\p{L}+){0,2}? (?:${w === 'out' ? 'from|on|to|using|with|von|de|desde|van' : 'to|in|into|on|auf|en|sur|op'}) ${YOURS}`, 'iu').test(s.slice(m.index));
  const a = out.some((m) => own(m, 'out')), b = into.some((m) => own(m, 'in')); if (a !== b) return a ? 'out' : 'in';
  // "Payment of ... received" and "sent you" are one saying with two verbs in it.
  if (/(?:payment|transfer|zahlung|pago|paiement|betaling) (?:of |from |over |von |de |van )?.{0,60}?(?:received|erhalten|recibido|reçu|ontvangen|credited|gutgeschrieben)|received (?:a |your )?(?:\p{L}+ )?payment|(?:sent|paid) you|paid into|te ha enviado/iu.test(s)) return 'in';
  if (/credit card/iu.test(s) && out[0].index < into[0].index) return 'out';
  return out[0].index < into[0].index && /\band\b/iu.test(s.slice(out[0].index, into[0].index)) ? 'out' : 'both';
}
const FAR = /credited to (?:the |your )?(?:beneficiary|payee|recipient|receiver)|beneficiary(?:['’]s)? (?:account |a\/c )?(?:has been |was |is )?credited/iu, PAYMENT = /^(?:payment|paid$|zahlung|pago|paiement|betaling)/iu;
/** From the subject and the headings: what one of them leaves open, the other may say. Two that disagree still do. */
const definite = (ws: ReturnType<typeof way>[]) => { const said = ws.filter((w) => w !== undefined), sure = said.filter((w) => w !== 'both'); return sure.length ? sure : said; };
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Who did what to whom. In a sentence the words for paying are the same whichever way the money went, so the person's own side has to stand in the right place beside them:
 * debited FROM your account, credited TO your card, YOU spent, sent YOU. A cell of a table has no sentence, and there its heading says it.
 */
const MINE = String.raw`(?:(?:${YOURS}) (?:(?!(?:of|payee|beneficiary|recipient|merchant|customer|sender|receiver|other|payer)(?:['’]s)? |[\p{L}]+['’]s )[\p{L}.&'’]+ ){0,6}?(?:account|acct|a\/c|ac|card|konto|girokonto|kreditkarte|karte|compte|carte|cuenta|tarjeta|rekening|betaalrekening|betaalpas|bobcard|girocard|balance|wallet)|(?:(?:(?!(?:of|payee|beneficiary|recipient|merchant|customer|sender|receiver|other|payer) )\p{L}+ ){0,4}(?:account|acct|a\/c|ac|card))(?=[ .:]*(?:no\.? ?|number |ending (?:with |in )?)?[:(]*[Xx*•.…]*[ -]?\d))(?!['’]s)`;
const GOES = [
  new RegExp(String.raw`(?:debited|deducted|withdrawn|spent|charged|paid|transferred|sent|made|used|collected|recovered|taken|abgebucht|belastet|bezahlt|débité|effectué|prélevé|cargado|realizado|afgeschreven|betaald)(?:(?! to ${YOURS} |by you|credited)[^|]){0,110}? (?:from|on|using|with|via|von|mit|sur|avec|de|desde|con|van|met) (?:the )?${MINE}`, 'iu'),
  new RegExp(String.raw`(?:debited|charged|belastet)[^|]{0,20}? to ${MINE}`, 'iu'), new RegExp(String.raw`${MINE}[^|]{0,40}?[ ,](?:(?:has|have) been|is|was|were|wurde) (?:successfully )?(?:debited|charged|used|belastet)`, 'iu'),
  new RegExp(String.raw`${MINE}[^|]{0,30}? (?:debited|has a debit)|hat ${MINE}[^|]{0,60} belastet|(?:mit|von) ${MINE}[^|]{0,40} (?:abgehoben|bezahlt)`, 'iu'), /^\P{L}*(?:paid|sent) (?!to |by |from |you)/iu, /^\P{L}*an? (?:\P{L}+(?:debit card |card )?(?:transaction|charge|purchase) (?:to|at|with)|charge of .{0,20} at) (?!your)/iu,
  /(?:^|[^\p{L}])(?:you(?:['’]ve| have| just)?|du hast|sie haben|vous avez|je hebt|has|ha) (?:just |successfully )?(?:spent|paid|sent|withdrew|withdrawn|transferred|made|used|bought|\p{L}* ?.{0,60}(?:bezahlt|gezahlt|gesendet|überwiesen|payé|envoyé|pagado|betaald))/iu,
  new RegExp(String.raw`(?:thank you for |thanks for )using ${MINE}`, 'iu'), new RegExp(String.raw`(?<!received (?:your |a |the )?)(?:payment|purchase|transaction|withdrawal|transfer) of (?:(?! to ${MINE})[^|]){0,90}?(?:on|from|using|with|via) (?:the )?${MINE}`, 'iu'), new RegExp(String.raw`von ${MINE}|auf ${MINE}[^|]{0,60}(?:belast|abgebucht)|(?:lastschrift|umsatz(?!wecker)|zahlungsausgang)`, 'iu'),
], COMES = [
  new RegExp(String.raw`(?:credited|added|deposited|posted|received|refunded|returned|transferred|paid|sent|reversed|gutgeschrieben|eingegangen|crédité|versé|abonado|ingresado|bijgeschreven)(?:(?! from ${MINE}|by you)[^|]){0,60}? (?:to|in|into|on|towards|auf|sur|en|op) (?:the )?${MINE}`, 'iu'),
  new RegExp(String.raw`${MINE}[^|]{0,40}? (?:(?:has|have) been|is|was|were|wurde) (?:successfully )?(?:credited|refunded|gutgeschrieben)`, 'iu'), new RegExp(String.raw`(?:arrived|landed)(?: safely)? in ${MINE}`, 'iu'),
  /(?:^|[^\p{L}])(?:you(?:['’]ve| have| just)?|du hast|sie haben|vous avez|je hebt) (?:just )?(?:received|got|\p{L}* ?.{0,60}(?:erhalten|bekommen|reçu|ontvangen))/iu, /(?:sent|paid) you(?!\p{L})/iu, /we(?:['’]ve| have)? received (?:your |a |the )?(?:\p{L}+ )?(?:\P{L}{1,20})?payment/iu, /hat (?:dir|ihnen) .{0,60}(?:gesendet|überwiesen)/iu, new RegExp(String.raw`payment of[^|]{0,30} (?:towards|to|on) ${MINE}[^|]{0,30} has been received(?! by)`, 'iu'), /(?:thank you|thanks) for your (?:\p{L}+ )?payment/iu, new RegExp(String.raw`your (?:\p{L}+ )?payment (?:of )?.{0,40}(?:has been |was |is )?(?:received|posted)(?! (?:in|into|by|at|to) (?!${MINE}))`, 'iu'), /(?:gutschrift|zahlungseingang|geldeingang|hemos recibido|has recibido)/iu,
];
const anchored = (s: string, to: 'out' | 'in'): boolean => {
  const goes = GOES.some((x) => x.test(s)), comes = COMES.some((x) => x.test(s)); return to === 'out' ? goes && !comes : comes && !goes;
};
const prose = (s: string): boolean => words(s).length > 5;

function due(t: string, found: Sum[], p: Post): { money: Money; day: Day; at: number; loose: boolean } | 'due' | undefined {
  const label = word(String.raw`total (?:amount |payment )?due | total outstanding(?: due)? | (?:new |statement |current |closing )balance | amount due | total dues | (?:rechnungsbetrag|gesamtbetrag|abrechnungsbetrag|zu zahlender betrag) | (?:importe|total) a pagar | montant (?:total )?dû | te betalen bedrag`).exec(t), by = word(String.raw`(?:payment )?due (?:date|by|on) | (?:pay|paid) by | is due (?:on|by)? | due:? | fällig (?:am|zum)? | fälligkeit\p{L}* | wird am | fecha (?:de vencimiento|límite)(?: de pago)? | date d['’]échéance | vervaldatum | payable by`, 'giu');
  if (!label) return undefined; const sum = found.find((s) => s.at >= label.index && s.at - label.index - label[0].length < 40); if (!sum) return undefined;
  if (moved(t.slice(...sentence(t, sum.at)))) return undefined; const loose = /balance|outstanding/iu.test(label[0]);
  const day = [...t.matchAll(by)].flatMap((m) => { const d = new RegExp(`^[\\s:|]{0,6}(?:\\p{L}+,? )?(?<d>${DATE})`, 'iu').exec(t.slice(m.index + m[0].length, m.index + m[0].length + 45)); const x = d && dayOfText(d.groups!.d, p.dates); return x ? [x] : []; })[0];
  return sum.money?.n && day ? { money: sum.money, day, at: sum.at, loose } : loose || moved(t) ? undefined : 'due';
}

/** The card or the account this mail is about, and its last figures. Where two numbers stand in it, the person's own is the one that money left, or came into. A debit card is a way to the account, and its number is not the account's. */
const NUMBER = String.raw`(?:(?: |\/)(?:account|card|no|number|bank|savings|current|checking|ending|end|with|in|by|the|a\/c|konto|nr|mit|der|endziffern?|endend|auf|terminada|acabada|en|se|terminant|par|eindigend|op|member|cardmember)\.?)*[\s:|(]*(?:[Xx*•.…#]{1,14}[\s-]?|\d{0,6}[Xx*]{2,12})*(?<e>\d{3,6})(?![\d,.]\d|\d)`;
const NUMBERED = new RegExp(String.raw`(?<!\p{L})(?<what>(?<debit>debit |atm |debitkarte|girocard|tarjeta de débito|betaalpas|carte de débit)?(?:(?:bob)?card|karte|kreditkarte|tarjeta|carte|creditcard|kaart)|a\/c|acct|account|ac|konto|cuenta|compte|rekening|iban|(?<=from ?:? ?\|? ?)[\p{L} ]{2,24}?(?= [Xx*•]{2})|(?<=from ?:? ?\|? ?)(?=[Xx*•]{2})|ending)\.?${NUMBER}`, 'giu');
const CREDIT = word(String.raw`credit card | kreditkarte | tarjeta de crédito | carte de crédit | creditcard`, 'iu'), DEBIT = word(String.raw`debit card | debitkarte | girocard | tarjeta de débito | atm card | betaalpas | carte de débit`, 'iu');
function where(t: string, issuer: { card?: boolean }, p: Post, to: 'out' | 'in'): { on: 'account' | 'card'; ends?: string } {
  const all = [...t.matchAll(NUMBERED)].map((m) => {
    const before = t.slice(Math.max(0, m.index - 34), m.index), card = (/^ending/iu.test(m[0]) && CREDIT.test(t)) || /card|kar|tarjeta|carte|kaart/iu.test(m.groups!.what), own = to === 'out' ? /(?:from|debited|charged|spent|used|on|using|von|de|van)[^.]{0,22}$/iu : /(?:to|into|credited|received|on|auf|en|op)[^.]{0,22}$/iu, other = to === 'out' ? /(?:towards|to|for|of) (?:your |the )?[^.]{0,22}$/iu : /(?:from|by) [^.]{0,22}$/iu;
    return { ends: m.groups!.e.slice(-4), card, debit: !!m.groups!.debit, score: (own.test(before) ? 2 : 0) - (other.test(before) && !/(?:from|debited to) (?:your |the )?[^.]{0,22}$/iu.test(before) ? 2 : 0) - (/(?:loan|ppf|deposit|darlehen)[^.|]{0,30}$/iu.test(before) || /loan/iu.test(m[0]) ? 4 : 0), at: m.index };
  }).filter((x) => !x.debit).sort((a, b) => b.score - a.score || a.at - b.at), best = all[0], credit = CREDIT.test(t), debit = DEBIT.test(t);
  const ends = best && best.ends.length >= 3 ? { ends: best.ends.padStart(4, '0') } : {};
  if (issuer.card) return { on: 'card', ...(all.find((x) => x.card) ?? best ? { ends: (all.find((x) => x.card) ?? best).ends.padStart(4, '0') } : {}) };
  if (best && !best.card) return { on: 'account', ...ends };
  // "Card" alone is a credit card where people pay with those, and the account's own card elsewhere.
  if ((best?.card || !best) && credit) return { on: 'card', ...ends }; if (best?.card && !debit && (p.unit === 'INR' || p.unit === 'USD')) return { on: 'card', ...ends };
  return { on: 'account' };
}

/** The day that is printed near the sum. Two different ones that could both be meant leave it open, unless a word says which. */
function dayIn(t: string, sum: Sum, p: Post, sent: Day | undefined, ahead: boolean): Day | undefined {
  const all = [...t.matchAll(new RegExp(`(?<![\\p{L}\\d/.-])${DATE}(?![\\d/])`, 'giu'))].flatMap((m) => { const d = dayOfText(m[0].replace(/,$/, ''), p.dates, ahead ? sent && plus(sent, 300) : sent && plus(sent, 1)); return d ? [{ d, at: m.index }] : []; });
  if (!all.length) return ahead ? undefined : sent; const [a, b] = sentence(t, sum.at), here = all.filter((x) => x.at >= a && x.at < b), told = all.filter((x) => DAY_WORD.test(t.slice(Math.max(0, x.at - 22), x.at)));
  const pick = (xs: typeof all) => (new Set(xs.map((x) => x.d)).size === 1 ? xs[0].d : undefined), fit = (xs: typeof all) => xs.filter((x) => (ahead ? !sent || x.d >= sent : !sent || (x.d <= plus(sent, 1) && x.d >= plus(sent, -45))));
  if (new Set(fit(here).map((x) => x.d)).size > 1) return undefined;
  return pick(fit(here)) ?? pick(fit(told)) ?? pick(fit(all));
}

const STOP = String.raw`(?= (?:sur|erhalten|arrived|in the amount|a pending|on|dated|via|using|with|against|will|from|to (?:your|vpa)|ref|reference|upi|utr|imps|neft|umn|has|have|was|is|for|at \d|am|um|vom|mit|auf|el|con|le|avec|op|met|date|if|the available|available|avl|not you|txn|transaction|your|card)(?![\p{L}])|[.,;(]? \||[;|(]|\. |\.$|,? \d{1,2}[-/. ]| (?:₹|Rs\.?|INR|\$|£|€)|$)`;
/** Words that name the other side outright. */
const LABEL = new RegExp(String.raw`(?<!\p{L})(?:merchant(?: name)?|terminal owner name|payee(?: name)?|beneficiary(?: name)?|info|transaction info|details|reference details|particulars|description|narration|remarks?|recipient|sender(?: name)?|sent by|from merchant|sent to|received from|paid to|händler|empfänger|auftraggeber|verwendungszweck|comercio|concepto|beneficiario|ordenante|commerçant|bénéficiaire|libellé|winkel|naam|tegenpartij|omschrijving) ?(?:[:|-] ?\|?) ?(?<p>[^|]{2,80}?)(?= \||$|\. |\.$| (?:date|amount|ref\p{L}*|on|available|txn) ?[:.])`, 'giu');
const SIDE = (words: string) => new RegExp(String.raw`(?<!\p{L})(?:${words}) (?=(?:vpa \S+@\S+ (?!on |dated )\(?|merchant |the merchant )?(?<p>[^|]{2,80}?)${STOP})`, 'giu');
const TO = SIDE(String.raw`paid to|sent to|on account of|in favou?r of|at|to|towards|on|with|bei|an|en|a|chez|à|bij|aan|naar`), FROM = SIDE(String.raw`received from|sent by|from|by|von|de|van|towards|with`), PLAIN = new RegExp(String.raw`(?<!\p{L})(?:to|from|at|an|von|bei|where|shop|naar|van) ?(?:: ?\|?|\|) ?(?<p>[^|]{2,80}?)(?= \||$)`, 'giu');
function payee(t: string, sum: Sum, to: 'out' | 'in'): string {
  const [a, b] = sentence(t, sum.at), s = t.slice(a, b), take = (re: RegExp, x: string) => { for (const m of x.matchAll(re)) { const w = named(m.groups!.p); if (w) return w; } return ''; }, side = to === 'out' ? TO : FROM;
  // A cell with nothing but a name, right beside the sum.
  const beside = /\| ([\p{L}][\p{L}\p{N} .&'’*-]{2,40}) \| ?$/u.exec(t.slice(0, a))?.[1];
  return take(side, t.slice(sum.to, b)) || take(LABEL, t) || take(side, s) || take(side, t.slice(b, b + 160)) || take(PATH, t) || take(PLAIN, t) || (beside && /^\p{Lu}[\p{Lu}\p{N} .&'’*-]+$/u.test(beside) ? named(beside) : '');
}
/** The path of a transfer, wherever it stands. */
const PATH = /(?<![\p{L}\p{N}])(?<p>(?:UPI|IMPS|NEFT|RTGS)\/[^|()]{6,70}?)(?=[).|]| \| |$)/gu;
const NOBODY = new RegExp(`^(?:${YOURS}|the|a|an|this|our|us|me|you|any|be|vpa|inform|let|amount|der|die|das|dem|den|einem?|einer|la|el|los|le|les|de|het|una?|credit|debit|bank|account|a/c|ac|card|konto|cuenta|compte|rekening|online|behalf|time|date|successful|estimate|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\\p{L}* \\d|\\d|x{2,}|\\*)(?![\\p{L}])`, 'iu');
const CODE = /^(?:upi|p2[am]|imps|neft|rtgs|nach|ach|ecs|pos|pur|ecom|vps|mmt|inb|dr|cr|(?:neft|rtgs|imps|upi) ?[cd]r|atm(?:-cash)?|salary|[a-z]{2,8}|(?=.*\d)[a-z0-9]+)$/i;
/** A transfer's own path: UPI/P2M/600000000103/AIRTEL. The name is the longest part that has letters and is no code. */
function named(s: string): string {
  const whole = clean(s, 80), only = /^(\p{L}[\p{L}\p{N}._-]{2,40})@\p{L}+$/u.exec(whole.replace(/^vpa /i, '')); if (only) return calm(only[1]);
  let w = whole.replace(/^(?:neft|imps|rtgs|upi|salary)(?: salary)? (?=\p{L}{3})(?![cd]r[ -])/iu, '').replace(/\b\S+@\S+\s?/gu, '').replace(/^[\s:(*-]+|[\s:)*,.-]+$/g, '');
  const path = /^(?:neft|imps|rtgs|upi)[ -]/iu.test(w) ? /[/:-]/ : /^[A-Z0-9 ]{2,10}[/:-]|\/.*\//.test(w) ? /[/:]/ : undefined;
  if (path) { const parts = w.split(path).map((x) => x.trim()).filter((x) => /\p{L}{3}/u.test(x)); w = parts.find((x) => !CODE.test(x)) ?? parts.findLast((x) => !/^(?:upi|p2[am]|imps|neft|rtgs|nach|ach|ecs|pos|pur|atm|salary)$|\d/i.test(x)) ?? ''; }
  return NOBODY.test(w) || !/\p{L}{2}/u.test(w) || /(?:\b(?:rs|inr|usd|eur|gbp)\b\.?|[₹$£€]) ?\d/iu.test(w) ? '' : calm(w);
}
/** Twelve figures for UPI and IMPS, or a longer code that is called a reference. A short one repeats, and a repeated number must not join two payments. */
function refIn(t: string): string | undefined {
  const m = /(?:ref(?:erence)?(?: ?(?:no|number|id|#))?|utr(?: ?(?:no|number))?|rrn|transaction (?:id|number|reference)|txn (?:id|no)|upi(?:\/p2[am])?|imps|neft|rtgs)[\s.:#|/-]*(?:is |no\.? ?|number |: ?)*(?<r>(?=[A-Z]*\d)[A-Z]{0,6}\d{8,22})(?![\d\p{L}])/iu.exec(t); return m ? m.groups!.r : undefined;
}
function kindOf(s: string, t: string, to: 'out' | 'in', back: boolean, on: 'account' | 'card'): Kind {
  const has = (w: string, x = s) => word(w, 'iu').test(x);
  if (has(String.raw`cash ?back | cashback`) && to === 'in') return 'cashback';
  if (back) return 'refund';
  const bill = String.raw`credit card (?:bill|payment|dues|outstanding) | (?:towards|to|for) (?:your )?(?:\S+ ){0,3}credit card | card (?:bill|payment) | kreditkartenabrechnung | cred`;
  if (on === 'card' && to === 'in') return has(String.raw`payment | paid | autopay | zahlung | pago`, `${s} ${t}`) ? 'card-payment' : 'refund';
  if (to === 'in') return has(String.raw`salary(?! a) | payroll | gehalt\p{L}* | lohn | nómina | salaire | salaris | direct deposit`) ? 'salary' : has(String.raw`interest | int\.? pd | zinsen | intereses | intérêts | rente`) ? 'interest' : 'receive';
  if (on === 'account' && has(bill)) return 'card-payment';
  if (has(String.raw`atm | cash withdrawal | withdrawn | withdrawal | withdrew | abgehoben | abhebung | geldautomat\p{L}* | bargeld\p{L}* | cajero | retirada | retirado | retrait | distributeur | gepind | geldautomaat | geldopname | cash machine`)) return 'cash';
  if (has(String.raw`emi | loan | kredit\s?rate | darlehen | préstamo | hypothek | mortgage`) && on === 'account') return 'loan';
  if (has(String.raw`mutual fund | sip | nps | ppf | recurring deposit | fixed deposit | sparplan`)) return 'save';
  if (has(String.raw`annual fee | late (?:payment )?fee | service charge | finance charge | maintenance charge | sms charges? | kontoführung\p{L}* | gebühr\p{L}* | comisión | frais`)) return 'fee';
  return 'spend';
}
/** Whole phrases that banks put around every alert. As phrases they say nothing about the payment; their words by themselves might. */
const PHRASES = [
  /(?:you(?:['’]re| are) (?:receiving|getting) this|this (?:alert|email|message) was sent)[^.|]*/giu, /as (?:you )?requested,?(?: we are letting you know that)?/giu, /this is an alert to help you? ?manage your/giu, /authori[sz]ation code ?[:-]* ?\S*/giu,
  /(?:after|following) (?:the |this )?(?:above )?transaction,?/giu, /(?:which |that )?(?:is |was )?(?:above|over|more than|exceed(?:s|ed)) (?:the|your) (?:(?:\S+ )?amount |set |chosen |alert )*limit(?: you(?:['’]ve)? (?:set|chosen|specified))?/giu, /report (?:it|this|at once|suspicious)[^.|]*/giu,
  /(?:as )?per the details given below/giu, /diese nachricht wurde automatisch erstellt/giu, /for more details,? on the service/giu, /as per your standing instructions?/giu, /in the app/giu, /last (?:4|four) digits?(?: of (?:your )?(?:debit |credit )?card)?/giu, /we(?:['’]re| are) writing to (?:confirm|inform you|tell you|let you know)/giu,
];
/** The words of the news that are left when everything a plain alert has is taken out: the sums, days, hours, numbers, the names of both sides, and what is still available. */
export function leftOver(t: string, who: string, sender: string): string[] {
  const names = new Set([...words(who), ...words(sender)]), money = String.raw`(?:(?:rs\.?|inr|₹|\$|£|€|usd|gbp|eur)[ :.]?\s?[\d.,'’]+(?:\/-)?|[\d.,'’]+ ?(?:€|£|eur|euro|inr|usd|gbp))(?: ?(?:cr|dr|inr|usd|gbp|eur))?`;
  const rest = PHRASES.reduce((x, p) => x.replace(p, ' '), t)
    .replace(new RegExp(String.raw`(?<!\p{L})(?:(?:your|the|current|new|closing|total|clear|updated?) )*(?:(?:credit )?limit\*?|avail(?:able|bl)?\.?|avl\.?|bal\.?|balance|remaining|neuer kontostand|kontostand|verfügbar\p{L}*|saldo(?: disponible)?|solde|limit|credit limit)(?:(?! and (?!limit)| but )[^.|]){0,80}?(?: \| )?${money}\*?`, 'giu'), ' ')
    .replace(/(?:^|\| ?)(?:dear|hi|hello|hey|namaskar|hallo|guten tag|sehr geehrte\p{L}*|liebe\p{L}*|bonjour|hola|beste|estimad\p{L}*),?(?: [\p{L}./]+){0,6}?(?= ?[,!:|]|$)/giu, ' ').replace(new RegExp(money, 'giu'), ' ')
    .replace(new RegExp(LABEL.source, 'giu'), ' ').replace(new RegExp(PATH.source, 'giu'), ' ').replace(new RegExp(DATE, 'giu'), ' ').replace(/\S*@\S*/gu, ' ').replace(/\b\d{1,2}[:.]\d{2}(?:[:.]\d{2})? ?(?:[ap]m)? ?(?:uhr|ist|et|edt|est|pt|pst|pdt|gmt|bst|ct|cdt|mt)?(?!\p{L})/giu, ' ').replace(/\S*\d\S*/gu, ' ').replace(/[Xx*•]{2,}/gu, ' ');
  return words(rest).filter((w) => w.length > 1 && !names.has(w) && !isCurrency(w.toUpperCase()));
}
const words = (s: string): string[] => s.toLowerCase().match(/\p{L}[\p{L}\p{M}'’]*/gu) ?? [];
/** The one sentence it was read from. "Why do you think this?" shows it, and it is all that is kept of the mail. */
const line = (t: string, at: number): string => { const [a, b] = sentence(t, at), from = Math.max(a, at - 140); let s = t.slice(from, b); if (s.length < 40) s = t.slice(Math.max(0, from - 60), Math.min(t.length, b + 80)); return clean(s.replace(/ \| /g, ' '), 200); };
