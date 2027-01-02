// What a bank's mail says happened, worked out from its words and not from a form for each bank. Banks change their wording; the few things a mail has to say do not change:
// one sum, that money moved and has not merely been asked for, which way it went, and when. Each of these has to be proved. What cannot be proved is "unread", and is counted.
// Nothing here follows a mail: no link, no picture, no order. The payee is a stranger's text and only ever shown or compared.
import { cleanName, withoutAddress } from './clean-name.ts';
import type { Day } from '@vidura/core';
import { DATE, dayOfText, plus } from './dates.ts';
import { digitsOf, isCurrency, parseMinor, type Money } from './money.ts';
import type { Kind } from './pack.ts';
import { PLAIN as KNOWN } from './plain-words.ts';
import type { Post } from './posts.ts';
import { calm, clean } from './text.ts';

export type Read =
  | { is: 'entry'; money: Money; home?: Money; way: 'out' | 'in'; day: Day; payee: string; ends?: string; on: 'account' | 'card'; ref?: string; at?: string; kind: Kind; words: string; doubt?: Doubt }
  | { is: 'coming' | 'bill'; money: Money; day: Day; payee: string; ends?: string; on: 'account' | 'card'; words: string }
  | { is: 'nothing'; why: 'code' | 'failed' | 'offer' | 'asked' | 'no money' }
  | { is: 'unread'; why: Gave };
/** Why a payment that is most likely one is only filed with a question. words: the sentences about it say something that nobody here knows. side: it is not said beside the person's own account. back: a payment that failed was given back. day: two are named. sums: a table has several. */
export type Doubt = 'words' | 'side' | 'back' | 'day' | 'sums';
/** Which step gave up. Counted for each bank, and nothing of the mail goes with it. sum: none that can be told. sums: two. way: in or out. day. back: it was taken back, is on its way, or is told a second time. other: it is about somebody else's account, or between two of their own. */
export type Gave = 'sum' | 'sums' | 'way' | 'day' | 'back' | 'other';

const some = (words: string) => `(?:${words.trim().split(/\s+\|\s+/).join('|')})`;
/** A word by itself, in any script. */
const word = (words: string, flags = 'giu') => new RegExp(`(?<![\\p{L}\\p{N}])${some(words)}(?![\\p{L}\\p{N}])`, flags);

const YOURS = String.raw`(?:your|ihr\p{L}*|dein\p{L}*|su|tu|votre|uw|je|jouw)`;

// ---- what a mail must not be
/** The first that fits says why nothing is kept. They are looked for in the whole mail, the subject too: a mail that says "failed" anywhere is not taken for a payment. */
const NOT: [Extract<Read, { is: 'nothing' }>['why'], RegExp][] = [
  ['code', word(String.raw`(?:otp|one[- ]time (?:password|passcode|pin|code))[^|]{0,140}? (?:is|:) ?\d{4,8} | (?:is|as) (?:the|your) (?:\w+ ){0,3}(?:otp|one[- ]time (?:password|passcode|pin|code)|verification code|security code) | (?:your|the) (?:\w+ ){0,3}(?:otp|one[- ]time (?:password|passcode|pin|code)|verification code|security code)(?: \([^)]*\))?(?: \w+){0,8}? (?:is|:) ?\d[\d -]* | (?:use|enter) (?:\w+ ){0,3}(?:otp|code)?:? ?\d{4,8} | (?:otp|code) for (?:your |the )?(?:transaction|payment|login|purchase) | \d{4,8} (?:is|ist|es|est) (?:\p{L}+ ){1,4}(?:otp|code|tan|código|einmal\p{L}*) | (?:ihre|deine|ihr|dein) (?:tan|einmal\p{L}*|bestätigungscode)(?: \p{L}+){0,4}:? ?\d[\d -]* | (?:tan|code|código|einmal\p{L}*)(?: \p{L}+){0,3} ?(?:lautet|es|est|is|:) ?\d[\d -]*`, 'iu')],
  ['failed', word(String.raw`declined | unsuccessful | not (?:been )?(?:successful|processed|completed|authori[sz]ed|approved|go through) | (?:was|were|is|has been|couldn['’]?t be|could not be|can['’]?t be|cannot be) (?:rejected|refused|dishonou?red|bounced|blocked|cancelled|canceled) | (?:has|have) failed | failed | failure | could(?: not|n['’]t) (?:be )?(?:process|complete|debit|go through|take)\p{L}* | (?:cheque|check|payment|direct debit) (?:\S+ ){0,6}(?:was |has been |is )?(?:returned|dishonou?red|bounced) | returned (?:unpaid|for|due|because|as) | (?:cheque|check|instrument)(?:[^|]{0,160}?) (?:returned|dishonou?red|bounced) | returned by the | insufficient (?:funds|balance) | didn['’]t go through | abgelehnt | fehlgeschlagen | nicht (?:ausgeführt|erfolgreich|durchgeführt|eingelöst|möglich) | gescheitert | storniert | rechazad[oa]s? | denegad[oa]s? | no se ha podido | refusée? | rejetée? | échoué | geweigerd | mislukt | niet gelukt`, 'iu')],
  ['asked', word(String.raw`sent you an invoice | (?:is|are) asking (?:you )?for | here['’]s your invoice | (?:has|have|is|are) (?:requested|requesting|sent you a request) | requested (?:money|a payment|payment) | requests? (?:money|payment|you|₹|rs|\$|£|€) | (?:collect|payment|money) request | request(?:ed)? (?:of|for) (?:rs|inr|₹|\$|£|€|usd|gbp|eur) | approve (?:the |this )?(?:request|payment|transaction) (?:in|on|to) | möchte \p{L}+ erhalten | fordert | geldanforderung | zahlungsanforderung | solicita | betaalverzoek | demande de paiement`, 'iu')],
  ['offer', word(String.raw`pre-?approved | pre-?qualified | apply (?:now|today) | limited[- ]period | get up to | up to \S+ ?\S* (?:cashback|off|loan) | eligible for | (?:exclusive|special) offer | t&c apply | convert (?:it|this|your)(?: \p{L}+){0,4} (?:in)?to (?:easy |no[- ]cost |smart)?emis? now! | earn (?:up to|\d+%) | win \S* ?[\d₹$£€] | jetzt (?:beantragen|sichern) | bis zu \S+ (?:kredit|bonus) | solicita(?:lo)? ahora | hasta \S+ de (?:regalo|crédito)`, 'iu')],
];
/** Said of something that is to come, or may come. It stands before a verb for money moving, and then that verb is no proof. */
const YET = String.raw`(?:will|shall|would|may|might|can|could|to|must|should|if|when(?:ever)?|once|until|before|wird|werden|würde|kann|wenn|sobald|sera|será|serán|se cargará|wordt|zal|zullen|not|never|nicht|no|ne|niet)(?: (?:be|then|soon|automatically|also|shortly|have been|has been|am \S+|von \S+|\p{L}+ly))*`;
const LATER = word(String.raw`(?:will|shall) (?:\p{L}+ ){0,3}(?:be |get )?(?:\p{L}+ )?(?:auto-?)?(?:debited|charged|deducted|collected|taken|processed|paid|credited|refunded|reversed|renew|reflect\p{L}*|receive|send|pay|arrive|withdrawn) | we(?:['’]| wi)ll (?:\p{L}+ ){0,3}(?:charge|collect|take|debit|send|refund|credit|process|withdraw|add|pay) | (?:is|are|been|has been) (?:scheduled|initiated|due|set up) | scheduled (?:for|to|payment|transfer) | upcoming | (?:refund|payment) (?:request )?(?:is|has been) (?:being )?(?:processed shortly|raised|registered|accepted|initiated|requested) | in (?:the next )?\d+(?: ?(?:-|to|–) ?\d+)? (?:business |working |bank)?(?:days|hours) | within \d+ (?:business |working )?(?:days|hours) | wird (?:\S+ ){0,8}(?:abgebucht|eingezogen|belastet|gutgeschrieben|erstattet|ausgeführt|fällig) | (?:vorgemerkt|geplant|terminiert) | se (?:cargará|abonará|realizará|cobrará) | programad[oa] | sera (?:\p{L}+ ){0,2}(?:débité|prélevé|crédité|remboursé)e? | wordt (?:\S+ ){0,8}(?:afgeschreven|geïncasseerd|bijgeschreven)`, 'iu');
const AHEAD = word(String.raw`(?:will|shall) (?:\p{L}+ ){0,2}(?:be |get )?(?:\p{L}+ )?(?:auto-?)?(?:debited|charged|deducted|collected|taken|renew(?:ed)?|withdrawn) | we(?:['’]| wi)ll (?:\p{L}+ ){0,2}(?:charge|collect|take|debit|withdraw|send|pay) | (?:auto-?(?:pay|debit)|mandate|standing instruction|e-?mandate|subscription|direct debit|scheduled (?:payment|transfer)|upcoming (?:payment|debit)) (?:\S+ ){0,12}(?:is |are )?(?:scheduled|due|upcoming|set)(?: for| on)? | (?:is|are) (?:scheduled|due) (?:for|to be|on) | upcoming (?:auto-?(?:pay|debit)|mandate|payment|direct debit|debit|charge) | wird (?:\S+ ){0,8}(?:abgebucht|eingezogen|belastet) | se cargará | sera (?:\p{L}+ ){0,2}(?:débité|prélevé)e? | wordt (?:\S+ ){0,8}(?:afgeschreven|geïncasseerd)`, 'iu');

// ---- small print
/** Words of what holds in general, and not of what happened: conditions, advice, warnings, offers. */
const GENERAL = word(String.raw`if | never | always | any | unless | whenever | in case | please | kindly | do not | don['’]t | did you know | you can(?:not)? | to (?:dispute|report|know|stop|block|unsubscribe|view|manage|learn) | offer | t&c | terms | apply | earn | refer | voucher | bonus | disclaimer | confidential | liable | liability | need (?:funds|help|cash) | go green | not you | not done by you | having trouble | nicht richtig dargestellt | im browser | antworten sie nicht | spend rs | switch to | karte verloren | sperren sie | vous est adressé | write to | transaction reported late | view (?:it )?in | reply | call | sms | visit | subject to status | (?:is|are) authori[sz]ed by | member fdic | equal housing | you are getting this | thank you for (?:banking|using our) | greetings from | offer valid | message rates | arranged overdrafts | are protected | see something | lock your | as per rbi | p\.a | we['’]ll never | system generated | (?:is|are) \p{L}+ed every | illustration only | e\.g\. | bitte | nie | niemals | falls | wenn | jamais | en cas | nunca | no responda | nooit | als u | mocht u`, 'iu'), PRINT = /^\P{L}*(?:response time|get an? instant|download (?:your|our|the)|(?:alerts|refunds) (?:for disputed charges )?can |report it |forward (?:it|this) to|sign in to|for help|not sure this|do not recogni[sz]e|refer a friend|(?:interest-free|unarranged) overdraft|all rights reserved|nmls|dies ist eine automatische|bei fragen|mensaje automático|ayuda (?:y|en)|dit is een automatisch|vragen\?|message automatique|merci de ne pas|contestez|une opération inconnue|une question|an? (?:failed|declined|unsuccessful) (?:\p{L}+ ){0,2}(?:payment|transaction|transfer) is (?:returned|refunded|reversed|credited)|this is a service (?:message|mail|e-?mail)|(?:\p{L}+ ){1,4}may record|iets niet goed|je kunt|si no (?:ves?|puedes?)|puedes devolver|ábrelo|this refund will not be considered)/iu;
/** Whatever tells what became of this very payment is news, also between the advice. Only a plain "if" is not: "if your payment failed, call us". */
const ABOUT = /(?<!\p{L})(?:th(?:is|e|at|ese|ose)|your|its?|above|said|dies\p{L}*|die|der|ihre?|deine?|cett?e|votre|le|la|est[ae]|tu|su|el|deze|dit|uw|je|het)(?!\p{L})[^|]*(?<!\p{L})(?:declined|failed|unsuccessful|revers\p{L}*|return(?:ed|s)?|refunded|cancel\p{L}*|void\p{L}*|bounced|rejected|refused|(?:was|were|been|is) blocked|not (?:been )?(?:made|completed|processed|paid|gone|go|final|yours?|yet|happen\p{L}*|taken|charged|debited|credited|successful)|never (?:made|completed|left|went|arrived)|pending|on hold|test|example|sample only|abgelehnt|storniert|zurück\p{L}*|fehlgeschlagen|nicht (?:ausgeführt|gebucht|belastet)|refusé\p{L}*|annulé\p{L}*|remboursé\p{L}*|rejeté\p{L}*|rechazad\p{L}*|anulad\p{L}*|devuelt\p{L}*|cancelad\p{L}*|geweigerd|mislukt|geannuleerd|teruggeboekt|teruggestort)(?!\p{L})/iu;
const PERHAPS = /^\P{L}*(?:if|(?:do not|never) share|in case|when|whenever|unless|falls|wenn|sollte\p{L}*|si|en cas|als|indien|an? (?:failed|declined|unsuccessful) [^|]*? is |refunds |we (?:will )?never)(?!\p{L})/iu;
const OWN = /[Xx*•]{2,}[ -]?\d{3}|(?:ending|endet|endziffern|terminada en|terminant par)(?: in| with| on)? \d{3}|(?:a\/c|account|card|konto|compte|cuenta) (?:no\.? ?)?[Xx*•(]*\d{3,4}(?!\d)/iu, DAYS = new RegExp(`(?<![\\p{L}\\d/.-])${DATE}(?![\\d/])`, 'giu');
/** The mail without its small print. A sentence that has a day or an account of the person's in it is never small print, whatever else it says. */
function noPrint(t: string, p: Post, sent: Day | undefined): string {
  const near = (s: string) => [...s.matchAll(DAYS)].some((m) => { const d = dayOfText(m[0].replace(/,$/, ''), p.dates, sent); return !!d && (!sent || (d >= plus(sent, -45) && d <= plus(sent, 45))); });
  const all = pieces(t), shown = (s: string, i: number) => (i > 0 && SHOWS.test(all[i - 1])) || SHOWS.test(s.replace(/(?<=:)[\s|]*["“].*$/u, '')) || /(?:^|:)[\s|]*["“][^"”]*\d/u.test(s);
  return tidy(all.filter((s, i) => !shown(s, i)).filter((s) => !(GENERAL.test(s) || PRINT.test(s)) || ABOUT.test(surely(s)) && !PERHAPS.test(s) || OWN.test(s) || near(s)));
}
/** Sentences and cells, each with what ends it. */
function pieces(t: string): string[] {
  const out: string[] = []; let from = 0;
  for (const m of t.matchAll(/[.!?](?= )| \| |$/gu)) {
    if (m.index < from || (m[0] === '.' && goesOn(t, m.index))) continue;
    const to = m.index + (m[0] === ' | ' ? 3 : m[0].length); if (to > from) out.push(t.slice(from, to)); from = to;
  }
  return out;
}
/** Without what it says only for a case that may come: "interest is charged if the amount is not paid". */
const surely = (s: string): string => s.replace(/credited ?\/ ?debited|debited ?\/ ?credited/giu, 'booked').replace(/(?<!\p{L})(?:(?:the|your|updated|available|current|clear|total|credit) )*(?:balance|limits?)(?!\p{L})[^|]{0,60}?(?:subject to|will be|updated|within|not)[^|]*/iu, ' ').replace(/(?<=\p{L}[^|]{3,}),? (?:if|unless|in case|in the event|whenever|until|provided|so that|in order|to avoid|falls|sofern|si|als)(?!\p{L})[^|]*/iu, ' ');
const tidy = (all: string[]): string => all.reduce((t, s) => t + (t && !/\s$/.test(t) && !/^\s/.test(s) ? ' ' : '') + s, '').replace(/(?: \|)+ $/, '').replace(/^\s*\| /, '').trim();

// ---- what the mail is about
/** Does a sentence speak of this very payment? "This transaction", "the amount", "it". */
const POINTS = /(?<!\p{L})(?:money|yours|(?:this|that|these|dies\p{L}*|cett?e|ce|est[ae]|deze|dit)(?! (?:[\p{L}-]+ ){0,2}?(?:e-?mail|mail|message|communication|notification|mailbox|link|address|section|page|app|number|service)s?(?!\p{L}))|(?:the|your|said|above|same|die|der|das|ihre?|deine?|votre|le|la|tu|su|el|uw|je|het) (?:\p{L}+ ){0,2}?(?:transactions?|payments?|transfers?|purchases?|amounts?|debits?|credits?(?! card)|entry|money|sum|funds|txn|trxn|alert|refund|zahlung|betrag|überweisung|buchung|umsatz|paiement|montant|opération|virement|pago|importe|operación|compra|cargo|betaling|bedrag|transactie)|it|both|same|es|dies|cela|esto)(?!\p{L})/iu;
/** The same for a sentence that changes nothing that we know of: "it" has to do something in it. And what can or could be happens to nobody. */
const SAYS = new RegExp(POINTS.source.replace('|it|both|same|es|', '|(?:it|both|same) (?:is|was|were|are|has|have|had|did|does|will|goes|went|came|comes|stands)|'), 'iu'), MAYBE = /(?<!\p{L})(?:can|could|might|want to)(?!\p{L})/iu;
/** A mail that speaks of itself says nothing of the payment: generated by a machine, confidential, sent to the wrong person. Unless it says that none of it is real. */
const ITSELF = /(?<!\p{L})(?:this|the)(?: is an?)? (?:[\p{L}-]+ ){0,4}?(?:e-?mail|mail|message|communications?|notification|mailbox|advice|intimation|document|letter)(?!\p{L})/iu, UNREAL = /(?<!\p{L})(?:specimen|sample(?! [\p{Lu}])|example|demo|drill|practice|not real|fictitious|simulat\p{L}*|test)(?!\p{L})/u;
const dated = (s: string): boolean => [...s.matchAll(DAYS)].some((m) => /\d[-/.]\d{1,2}[-/.]\d|(?:jan|f[eé][bv]|ene|m[aä]r|maa|a[pvb]r|ma[iy]|mei|jui?[nl]|aug|aoû|ago|sep|o[ck]t|nov|d[eéi][czs])/iu.test(m[0]));      // "7 days" is none
/** A heading or a cell: it has no sentence, and it is said of all that stands below it. */
const short = (s: string): boolean => words(s).length <= 6;
/** It says what became of a payment: failed, taken back, still to come, told before. An offer is none of these. */
const ended = (x: string): boolean => { const s = surely(x); return NOT.some(([why, re]) => why !== 'offer' && re.test(s)) || ASIDE.test(s) || TANGLED.test(s) || UNCREDIT.test(s) || RETOLD.test(s) || LATER.test(s); };
/** What a payment is called. */
const PAYMENTS = `(?:transactions?|payments?|transfers?|purchases?|amounts?|debits?|credits?(?! cards?)|entry|entries|money|sum|funds|txn|trxn|charge|spend|withdrawal|refund|cheque|check|order|order value|sale|deposit|zahlung|betrag|überweisung|buchung|lastschrift|gutschrift|umsatz|paiement|montant|opération|virement|pago|importe|operación|compra|cargo|betaling|bedrag|transactie)`;
/** What takes one back, or keeps it from being one. */
const GONE = String.raw`(?:declined|failed|unsuccessful|rejected|refused|revers(?:ed|al)|return(?:ed|s)|refunded|cancell?ed|void(?:ed)?|bounced|dishonou?red|blocked|called (?:back|off)|taken back|(?:un|not )paid|stopped|withdrawn again|pending|on hold|(?:is|being|was) held|in progress|under (?:process|review|clearing)|being processed|disputed|provisional|temporary|initiated|(?:not|never|n['’]t)(?: \p{L}+)? (?:been |be |yet |actually )?(?:made|complete[ds]?|processed?|paid|gone|go|final|taken|charged|debited|credited|successful|authori[sz]ed|approved?|happen(?:ed)?|sent|booked|settled|received|arrived?|left|real|counted|honou?red?)|(?:will|shall) (?:\p{L}+ ){0,2}?be (?:credited|debited|refunded|reversed|processed|charged|collected|added|returned)|abgelehnt|storniert|zurück\p{L}*|fehlgeschlagen|nicht (?:\p{L}+ )?(?:ausgeführt|gebucht|belastet|bezahlt|zugerechnet|erfolgt)|refusée?|annulée?|remboursée?|rejetée?|rechazad[oa]|anulad[oa]|devuelt[oa]|cancelad[oa]|geweigerd|mislukt|geannuleerd|teruggeboekt|teruggestort)`;
const DENIES = [
  // "The amount has been reversed", "your payment to Kiran was not completed".
  new RegExp(String.raw`(?<!\p{L})(?:this|that|these|the|your|our|said|above|same|dies\p{L}*|die|der|das|ihre?|deine?|cett?e|ce|votre|le|la|est[ae]|tu|su|el|deze|dit|uw|je|het) (?:\p{L}+ ){0,3}?${PAYMENTS}(?!\p{L})[^|]{0,80}?(?<!\p{L})${GONE}(?!\p{L})`, 'iu'),
  // "It was taken back", "this is pending", "yours did not".
  new RegExp(String.raw`(?<!\p{L})(?:it|this|both|yours|sie|es|diese) (?:was|were|is|has|have|had|did|will|could|would|does|wurden?|wird|ist)(?!\p{L})[^|]{0,40}?(?<!\p{L})(?:${GONE}(?!\p{L})|(?:did|does) not(?=[,. |]|$))`, 'iu'), /(?<!\p{L})(?:yours did not|nothing (?:was|is|has been) (?:credited|debited|paid|taken|charged)|(?:it|this|that) (?:is|was) (?:a )?(?:fake|false|scam))(?!\p{L})|(?: will|['’]ll) (?:add|credit|refund|debit|charge|collect|take|pay) (?:it|this|the (?:amount|sum|money))(?!\p{L})/iu,
  // "A failed payment was returned to your account".
  new RegExp(String.raw`(?:been|was|were) (?:\p{L}+ )?(?:credited back|returned|reversed|refunded) (?:in)?to ${YOURS} `, 'iu'),
  // "We did not approve this charge".
  new RegExp(String.raw`(?:not|never|unable to|n['’]t|have|has) (?:approve|process|complete|authori[sz]e|accept|reversed|cancelled|stopped|blocked|declined|refused|rejected|returned)d?(?!\p{L}) [^|]{0,24}?${PAYMENTS}(?!\p{L})`, 'iu'),
];
/** A heading, or the cell of a table that says how it ended: "Payment failed", "Status: pending", "Declined". */
const HEADED = [new RegExp(String.raw`(?<!\p{L})${PAYMENTS}(?!\p{L})[^|]{0,30}?(?<!\p{L})${GONE}(?!\p{L})|(?<!\p{L})${GONE} ${PAYMENTS}(?!\p{L})`, 'iu'), new RegExp(String.raw`^\P{L}*(?:(?:status|result|remarks?|state) ?[:|-]? ?)?${GONE}\P{L}*$`, 'iu')];
/** Does this sentence say that the payment did not stand? Only what it says for certain, and only of a payment that it names: a "not" or a "failed" in a footer speaks of something else. */
const denies = (x: string): boolean => { const s = surely(x); return !asks(x) && !PERHAPS.test(x) && !(ITSELF.test(s) && !UNREAL.test(s)) && (DENIES.some((re) => re.test(s)) || (short(s) && HEADED.some((re) => re.test(s)))); };
/** It went back, or came back: "the amount has been reversed". */
const undone = (x: string): boolean => real(surely(x), BACKS).length > 0;
const turns = (x: string): boolean => ended(x) || undone(x) || LOOSE.test(surely(x));
/** "Images not showing?", "Need help?": a question tells nothing. */
const asks = (s: string): boolean => /\?[\s|]*$/u.test(s);
/** "The amount has been credited back to your account on 16-12-26": that the first payment failed is said as well, and this one came. */
const CAMEBACK = new RegExp(String.raw`(?:(?:has|have) been|was|is) (?:successfully )?(?:credited back|re-?credited|refunded|reversed|returned) (?:in)?to (?:${YOURS}|the same|the source) `, 'iu');
interface About { t: string; /** A sentence tells of it, and not only a table. */ told?: true; /** A sentence beside it says that it did not stand. */ denied?: true; /** The sentences about the payment: each word of them has to be understood. */ near: string[]; back?: true }
/**
 * The pieces that tell of the payment, and those that speak of it. Everything else in the mail is a footer, an offer, an address, a balance: whatever words stand there, they change nothing.
 * A sentence tells of it that has the sum, that money moved, and on which side of the person's. Where there is one, a sum elsewhere is an offer or a figure, and no second payment, unless it stands beside an account or a day as well.
 * Without such a sentence it is a table: the cells around the sum, and the sentence above them.
 */
function aboutIt(t: string, p: Post, subject = ''): About {
  const named = sums(subject, p).flatMap((s) => s.money ?? []);
  const all = pieces(t), found = sums(t, p), at: number[] = []; let n = 0; for (const s of all) { at.push(n); n += s.length; }
  const sum = all.map((s, i) => found.some((x) => x.at >= at[i] && x.at < at[i] + s.length)), tells = new Set(all.flatMap((s, i) => (sum[i] && !short(s) && !asks(s) && (moved(s) ? anchored(s, 'out') || anchored(s, 'in') : OWN.test(s) && dated(s) && !turns(s) && !!guess(s)) ? [i] : [])));
  const offer = NOT[3][1], later = (s: string) => !asks(s) && !offer.test(s) && (AHEAD.test(s) || (LATER.test(s) && (OWN.test(s) || dated(s)))) && (new RegExp(`(?<!\\p{L})${PAYMENTS}(?!\\p{L})`, 'iu').test(s) || OWN.test(s) || dated(s)), speaks = (s: string) => !tells.size && later(s), facts = (s: string) => !turns(s) && !asks(s) && (OWN.test(s) || dated(s) || new RegExp(LABEL.source, 'iu').test(s) || new RegExp(PATH.source, 'u').test(s) || !!refIn(s));
  const points = (s: string) => words(s).length > 2 && !/:[\s|]*$/.test(s) && !asks(s) && !offer.test(s) && SAYS.test(s) && !(MAYBE.test(s) && !turns(s)) && !ITSELF.test(s) || UNREAL.test(s) && /(?<!\p{L})(?:mail|message|alert)(?!\p{L})/iu.test(s);
  // What failed is told first, and then that it is back. Only the second is an entry, and its day is the one behind it.
  const back = all.flatMap((s, i) => (!asks(s) && CAMEBACK.test(s) && OWN.test(s) ? [i] : []));
  if (back.length === 1) { const s = all[back[0]], m = CAMEBACK.exec(s)!, rest = s.slice(m.index), own = new RegExp(String.raw`${YOURS} (?:\S+ ){0,4}?(?:account|a\/c|card)[^|]{0,24}?\d{3,6}(?!\d)`, 'iu').exec(s)?.[0], only = found.filter((x, i) => x.money?.n && !explained(t, found, i)), x = sum[back[0]] ? found.find((x) => x.at >= at[back[0]])! : new Set(only.map((x) => `${x.money!.n}${x.money!.unit}`)).size === 1 ? only[0] : undefined; if (x && dated(rest) && !turns(rest.replace(CAMEBACK, ''))) return { t: tidy([`${x.text} ${rest.replace(/credited back|re-?credited|returned/iu, 'refunded').replace(/the (?:same|source) account/iu, own ?? '$&')}`, ...all.filter((s, i) => i !== back[0] && !sum[i] && facts(s) && !dated(s))]), near: [], back: true }; }
  const denied = all.some((s, i) => !tells.has(i) && denies(s) && !(i && NARRATES.test(all[i - 1]))) ? { denied: true as const } : {};
  if (tells.size) return { ...denied, told: true, t: tidy(all.flatMap((s, i) => (tells.has(i) ? [s] : speaks(s) || (sum[i] ? (moved(s) && (OWN.test(s) || dated(s) || POINTS.test(s))) || (short(s) && moved(`${all[i - 1] ?? ''} ${s}`)) : facts(s) || (sum[i + 1] && short(s) && moved(s))) ? [surely(s)] : []))), near: [...tells].map((i) => all[i]).concat(all.filter((s, i) => !tells.has(i) && points(s)).map(surely)) };
  // The sum that the subject names, then one in a cell, then any.
  const may = found.flatMap((s, i) => (s.money?.n !== 0 && !explained(t, found, i) ? [i] : [])), piece = (i: number) => all[at.findLastIndex((x) => x <= found[i].at)], main = may.find((i) => named.some((n) => n.n === found[i].money?.n && n.unit === found[i].money?.unit)) ?? may.find((i) => !/(?<!\b(?:no|nos|ref))[.!]\s*(?:\| *)?$/i.test(piece(i))) ?? may[0] ?? -1, cell = main < 0 ? -1 : at.findLastIndex((x) => x <= found[main].at); if (cell < 0) return { t, near: all };
  let from = cell, to = cell; const inside = (i: number) => i >= 0 && i < all.length && !offer.test(all[i]) && !asks(all[i]) && (sum[i] ? (short(all[i]) && !/(?<!\b(?:no|nos|ref))[.!]\s*(?:\| *)?$/i.test(all[i])) || (moved(all[i]) && (OWN.test(all[i]) || dated(all[i]))) : (short(all[i]) && !/(?<!\b(?:no|nos|ref))[.!]\s*(?:\| *)?$/i.test(all[i])) || facts(all[i]) || (moved(all[i]) && !turns(all[i]))); while (inside(from - 1)) from--; while (inside(to + 1)) to++; if (from > 0 && !short(all[from - 1]) && !sum[from - 1] && !asks(all[from - 1])) from--;
  const box = (i: number) => i >= from && i <= to; return { ...denied, t: tidy(all.flatMap((s, i) => (box(i) ? [s] : speaks(s) && !sum[i] ? [surely(s)] : []))), near: all.filter((s, i) => (box(i) ? !short(s) || STATUS.test(s) : points(s))).map(surely) };
}
/** "Here is an example:" What stands behind it happened to nobody. */
const SHOWS = /(?<!\p{L})(?:example|specimen|sample|(?:look|looks|read|reads) like (?:this|these)|fake|scam)(?!\p{L})[^|]*:[\s|]*$/iu;
/**
 * No word here for how the money moved, as with a bank nobody has read before. Then the small words say it: from their account, or with their card at a shop, it went; to their account it came.
 * It is only ever good for an entry with a question.
 */
function guess(s: string): 'out' | 'in' | undefined {
  if (MAYBE.test(s) || LATER.test(s) || [OUTS, INS, BACKS].some((re) => [...s.matchAll(re)].some((m) => NOTYET.test(s.slice(Math.max(0, m.index - 40), m.index))))) return undefined;
  const from = new RegExp(`(?<!\\p{L})(?:from|using|with|by|via) (?:the )?${MINE}`, 'iu').test(s), to = new RegExp(`(?<!\\p{L})(?:to|into|in) (?:the )?${MINE}`, 'iu').test(s), shop = new RegExp(`(?<!(?:to|into|in) )${MINE}`, 'iu').test(s) && /card/iu.test(s) && /(?<!\p{L})at (?!\d)\p{L}/u.test(s);
  return from === to ? (!from && shop ? 'out' : undefined) : from ? 'out' : 'in';
}
/** What a cell says of how it ended. */
/** What stands behind these is somebody's own text. */
const NARRATES = /^\P{L}*(?:purpose|remarks?|narration|description|particulars|note)\P{L}*$/iu;
const STATUS = /(?<!\p{L})(?:status|result|remarks?|state|note)(?!\p{L}) ?[:|-]/iu;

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
const UNCREDIT = /(?:credit(?!\s?card)|refund|cashback|salary|(?<!recurring |fixed |term )deposit)[^|]{0,60}(?:revers|debited|taken|withdrawn|recover|deducted)|(?:revers|recover|withdr)\p{L}*[^|]{0,30}(?:credit(?!\s?card)|refund|cashback|salary)/iu;
/** Somebody else's account was credited. */
const THEIRS = /(?:account|a\/c|ac)(?: no\.?)? \S+ of (?!your)\p{L}|(?<!on )(?:account|a\/c) of (?!your)\p{L}/iu;

// ---- which way
const OUT = String.raw`debited | debiting | card (?:was|is|has been) (?:just )?used | debit of | deducted | spent | collected from | withdrawn | withdrawal(?: of)? | paid | payment (?:of|to) | you sent | sent | we have collected | transferred | your \p{L}+ transfer of | charged | charge of | purchase(?: of| at)? | (?:was|were|been) used (?:for|at|to) | used for | transaction (?:of|was made|made) | debit (?:transaction|alert) | transaction has been (?:carried out|made|done) | carried out using | thank you for using your | withdrew | was taken | card transaction | debit (?:by|for) | recovered | ihre überweisung | belastetes konto | made a (?:\S+ )?(?:transaction|purchase|payment) | bought | abgebucht | belastet | abbuchung | lastschrift | bezahlt | gezahlt | überwiesen | kartenzahlung | zahlung (?:von|über|an|bei) | ausgegeben | abgehoben | zahlungsausgang | gezahlt | abhebung | eingezogen | gesendet | umsatz | cargo | cargado | pagado | pago (?:de|con|en|a) | compra(?: de)? | retirada | retirado | enviado | transferido | adeudo | débitée? | prélevée? | prélèvement | payée? | paiement (?:de|par|à) | achat | retrait | envoyée? | afgeschreven | betaald | betaling | gepind | overgeboekt`;
const IN = String.raw`credited | credit (?:of|by|for|transaction|alert|was posted|has been posted) | deposited | deposit of | received | you['’]ve got | added to | added | arrived | reached your | has come in | landed | sent you | paid you | paid into | payment from | gutgeschrieben | gutschrift | erhalten | eingegangen | geldeingang | zahlungseingang | eingang | gehaltseingang | abonado | abono | ingresado | ingreso | recibido | te ha enviado | créditée? | reçue? | versée? | bijgeschreven | ontvangen`;
const BACK = String.raw`refund(?:ed)?(?: of)? | reversed | reversal(?: of)? | returned to your | erstattet | erstattung | rückerstattung | rückzahlung | zurückerstattet | reembolso | reembolsado | devolución | devuelto | remboursement | remboursée? | terugbetaling | terugbetaald | terugbetaald`;

// ---- figures that are not the payment
const FIGURE = word(String.raw`worth | original (?:payment|transaction|amount|purchase)(?: was| of)? | convenience fee | platform fee | gross(?: \p{L}+)? | tds | (?:crossing |total )?spends? of | avail(?:able|bl)?\.?(?: \p{L}+){0,3} | avl\.?(?: \p{L}+){0,2} | avl ?bal\.? | limit | balance | bal\.? | outstanding | minimum(?: \p{L}+){0,3} | min\.? | total (?:amount )?due | amount due | dues | saldo | kontostand | verfügbar\p{L}* | limit\p{L}* | disponible | solde | saldo (?:na|disponible) | reward points? | points | remaining | balance left | left to spend | threshold | alert (?:limit|amount|for (?:\p{L}+ )*(?:over|above)) | (?:more|greater|less) than | over | above | exceed\p{L}* | exceeds | mindestbetrag | gesamtbetrag fällig | savings? (?:so far|pot) | maturity (?:amount|value) | e\.g\.(?: on)? | for example(?: on)? | spent (?:so far |in total )?(?:today|this (?:week|month)) | (?:today|this (?:week|month))(?: you(?:['’]ve| have) spent)? | budget | up to | bis zu | fee(?:s)?(?: of)? | charges?(?: \(\S+ gst\))?(?: of)? | gst(?: of)? | gebühr\p{L}* | comisión | frais | tip(?: of)? | cashback(?: \p{L}+){0,2} | exchange rate(?: \S+){0,4} | rate | kurs | = | emi of`, 'giu');
/** "The available balance in your account ending XX1234 is": what it is stands far before the figure. */
const BALANCE = /(?<!\p{L})(?:balance|limit|outstanding)(?: (?:in|of|for|on|available)(?!\p{L})[^|]{0,90}?)?(?: as (?:of|on)[^|]{0,24}?)? (?:is|was|:)? ?(?:now )?(?:rs\.?|inr|₹)? ?$/iu;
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
  // "A/C X6021 debited by 275.0": a bank of this country names no other money.
  for (const m of t.matchAll(/(?<=(?:debited|credited) (?:by|with|for) )\d[\d,]*\.\d{1,2}(?![\d%])/giu)) { const n = parse(m[0].replace(/\.(\d)$/, '.$10'), p.unit, p.decimal); if (n !== null) out.push({ at: m.index, to: m.index + m[0].length, text: m[0], money: { n, unit: p.unit } }); }
  for (const m of t.matchAll(re)) {
    const g = m.groups!, mark = (g.a ?? g.b).replace(/[.:]$/, ''), unit = unitOf(mark, g.c, p); if (unit === null) continue;
    const figure = (g.n ?? g.m).replace(/[.,]$/, ''), n = unit ? parse(figure, unit, p.decimal) : null;
    // "Rs 1.5 lakh" is not one rupee fifty: the word behind the figure makes it another one.
    if (TIMES.test(t.slice(m.index + m[0].length, m.index + m[0].length + 14))) { out.push({ at: m.index, to: m.index + m[0].length, text: m[0] }); continue; }
    out.push({ at: m.index, to: m.index + m[0].length, text: m[0], ...(unit && n !== null ? { money: { n, unit } } : {}) });
  }
  return out.sort((a, b) => a.at - b.at);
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
/** A full stop that ends nothing: "A/C. No. XX1234". */
const goesOn = (t: string, at: number): boolean => NOT_END.test(t.slice(Math.max(0, at - 8), at)) && (/^(?:[Xx*]{2}|nos?\b)/iu.test(t.slice(at + 2, at + 6)) || !/\p{Lu}/u.test(t[at + 2] ?? ''));
/** The stretch around a place: from the last end of a sentence or cell to the next. */
function sentence(t: string, at: number): [number, number] {
  let from = 0, to = t.length;
  for (const m of t.matchAll(/[.!?](?= )| \| /gu)) { const bar = m[0] === ' | '; if (m[0] === '.' && goesOn(t, m.index)) continue; if (m.index < at) from = m.index + m[0].length; else { to = m.index; break; } }
  return [from, to];
}

/** What stands before a sum: the cell to its left, and its own sentence up to it. */
const besides = (t: string, found: Sum[], i: number): string => {
  const s = found[i], at = t.lastIndexOf(' | ', s.at - 1), from = t.lastIndexOf(' | ', at - 1);
  return `${s.at - at <= 5 && at > 0 ? t.slice(Math.max(from + 3, 0, at - 48), at) : ''} ${t.slice(Math.max(sentence(t, s.at)[0], found[i - 1]?.to ?? 0, s.at - 48), s.at)}`;
};
/** Is this sum something else than what was paid: a balance, a limit, a fee, a reward? */
function explained(t: string, found: Sum[], i: number): boolean {
  const s = found[i], near = besides(t, found, i), last = [...near.matchAll(FIGURE)].at(-1); if (BALANCE.test(t.slice(Math.max(sentence(t, s.at)[0], s.at - 140), s.at))) return true;
  if (last) { const rest = near.slice(last.index + last[0].length), then = t.slice(s.to, Math.min(sentence(t, s.at)[1], found[i + 1]?.at ?? t.length, s.to + 60)); if (!moved(rest) && !/(?<!\p{L})net(?!\p{L})/iu.test(rest) && !(ONLY.test(last[0]) && moved(then))) return true; }
  // "Rs.295.00 towards the yearly charge (Rs.250.00 + GST Rs.45.00)": what stands in brackets behind a sum are its parts.
  const [from] = sentence(t, s.at), open = t.lastIndexOf('(', s.at); if (open > from && t.lastIndexOf(')', s.at) < open && found.some((x) => x.at >= from && x.to <= open)) return true;
  return new RegExp(`^\\s?${AFTER.source}`, 'iu').test(t.slice(s.to, s.to + 40));
}

/** The words about the payment that nobody here knows. */
export function strange(body: string, subject: string, sent: Day | undefined, p: Post, payee: string, name: string): string[] {
  return leftOver(tidy(aboutIt(noPrint(tidied(body), p, sent), p, subject).near), payee, name).filter((w) => !KNOWN.has(w));
}
/** One way of writing for what is written in several: a day in Spanish, the number of a card in four groups. */
const tidied = (body: string): string => clean(body, 4000).replace(/(\d{1,2})(?:º)? de (\p{L}{3,12}) (?:de|del) (\d{4})/giu, '$1 $2 $3').replace(/(?<![\dXx*•])[\dXx*•]{4}[ -]?(?:[Xx*•]{2,4}[ -]?){2}(\d{4})(?!\d)/gu, 'XX$1').replace(/(?<![\p{L}\d])(\d{1,2})(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(\d{4}|\d{2})(?![\p{L}\d])/giu, '$1-$2-$3')
    .replace(/(?<=\d )dr\.? (?=from |to (?:your|a\/c))/giu, 'debited ').replace(/(?<=\d |and )cr\.? (?=to |in )/giu, 'credited ')
    .replace(/(?:authori[sz]ation|approval|auth|reference|ref|branch|ifsc|merchant|bank) code/giu, 'reference')
    .replace(/(?<!\p{L})returned (?=(?:rs\.?|inr|₹)[^|]{1,20} to your )/giu, 'refunded ')
    // A sentence that the page has cut in two beside its sum: "Your salary of | Rs.50.00 | from ... was credited".
    .replace(/(?<=(?<!\p{L})(?:of|for|is|by|with|paid|spent|received|sent|you)) \| (?=(?:rs\.?|inr|₹|\$|£|€) ?\d)/giu, ' ').replace(/(?<=(?:of|for|is|by|with|paid|spent|received|sent|you) (?:rs\.?|inr|₹|\$|£|€) ?[\d.,]+) \| (?=(?:from|to|on|at|has|was|is|for|via|with|by|towards)(?!\p{L}| ?[:|]))/giu, ' ')
    // A colon that stands in a cell of its own, between a label and its value.
    .replace(/ \| : \| /g, ': | ')
    .replace(/saved so far/giu, 'balance').replace(/\(?net of (?:tds|tax)\)?/giu, ' ')
    .replace(/ (?:against|for) (?:a|the|your) (?:\p{L}+ ){1,3}(?:that|which) (?:was|were|you) (?:returned|cancell?ed|sent back)(?: or (?:returned|cancell?ed))?/giu, '')
    // Why money came back says nothing of whether it did: "your refund for the cancelled ticket".
    .replace(/(?<=(?:refund|refunded|reversal|returned)[^|]{0,60} (?:for|of|against) (?:the |your |a |an )?)(?:cancell?ed|failed|declined|returned|disputed|duplicate) /giu, '')// A heading that has the currency in it, or one line that gives it for the whole table.
    .replace(/\(\$(USD)\)\s*(?=\d)/g, '$1 ').replace(/\((Rs\.?|INR|₹|USD|\$|GBP|£|EUR|€)\)[\s:|]*(?=\d)/giu, '| $1 ').replace(/^(.*)all amounts (?:are )?in (INR|USD|GBP|EUR)\b/isu, (_, x: string, c: string) => `${x.replace(/(?<=\| )(?=\d[\d,]*\.\d{2}(?: (?:dr|cr))?(?: \||$))/giu, `${c} `)}all amounts in ${c}`);
/** `subject` is part of what is read. `sent`: the day in the head of the mail, for one that prints none. */
export function readAlert(body: string, subject: string, sent: Day | undefined, p: Post, issuer: { app?: boolean; card?: boolean; name?: string }): Read {
  const got = judge(body, subject, sent, p, issuer); if (got.is === 'nothing' || got.is === 'unread') return got;
  // What is said of the payment has to be understood to the last word. If it is not, somebody has to look.
  if (!strange(body, subject, sent, p, got.payee, issuer.name ?? '').length) return got;
  return got.is === 'entry' ? { ...got, doubt: got.doubt ?? 'words' } : got;
}
function judge(body: string, subject: string, sent: Day | undefined, p: Post, issuer: { app?: boolean; card?: boolean }): Read {
  const every = tidied(body), told0 = noPrint(every, p, sent), { t, back: again, denied, told: says } = aboutIt(told0, p, subject), head = denies(subject) || NOT.some(([, re]) => re.test(subject)) ? subject : '', all = `${again ? '' : subject} | ${t}`.replace(/(?<=\| (?:purpose|narration|description|particulars) ?[:|][ |]*)[^|]+/giu, 'x '), no = (why: Gave): Read => ({ is: 'unread', why });
  for (const [why, re] of NOT) if (re.test(why === 'code' ? `${subject} | ${told0}` : all)) return { is: 'nothing', why };
  // "The daily limits on your card were changed. ATM: Rs. 25,000": what may be spent, and not what was.
  if (!says && !again && LIMITS.test(`${subject} | ${told0}`)) return { is: 'nothing', why: 'no money' };
  const found = sums(t, p); if (denied) return moved(t) ? no('back') : { is: 'nothing', why: 'failed' }; const none = (): Read => (tellsOf(`${subject} | ${t}`) ? no('sum') : { is: 'nothing', why: 'no money' }); if (!found.length) return none();

  // A statement of a card or a bill: what is owed, and by when.
  const owed = due(t, found, p); if (owed === 'due') return no('day'); if (owed && (TANGLED.test(all) || owed.loose && moved(t))) return no('back'); if (owed) return { is: 'bill', money: owed.money, day: owed.day, payee: '', ...where(t, issuer, p, 'out'), words: line(t, owed.at) };

  const some = found.filter((s) => s.money?.n !== 0), first1 = some.filter((s) => !explained(t, found, found.indexOf(s))); let main = first1.length ? first1 : some.filter((s) => { const near = besides(t, found, found.indexOf(s)); return ONLY.test(near) || ONLY.test(t.slice(s.to, s.to + 24)); }); if (!main.length) return none();
  const clear = main.filter((s) => s.money), dim = main.filter((s) => !s.money && (!clear.length || clear.some((x) => sentence(t, x.at)[0] === sentence(t, s.at)[0]))); if (dim.length) return no('sum'); main = clear;
  // A table with several sums: the one that is said to have moved, and the total before its parts.
  const label = (s: Sum) => besides(t, found, found.indexOf(s)), flat = main.every((s) => !prose(t.slice(...sentence(t, s.at)))), one = (xs: Sum[]) => new Set(xs.map((s) => `${s.money!.n}${s.money!.unit}`)).size === 1, hits = flat && !one(main) && new Set(main.map((s) => s.money!.unit)).size === 1 ? [main.filter((s) => moved(label(s))), main.filter((s) => moved(label(s)) && /net|total/iu.test(label(s)))].find(one) : undefined, picked = !!hits; if (hits) main = hits;
  const different = [...new Map(main.map((s) => [`${s.money!.n}${s.money!.unit}`, s])).values()]; let sum = different[0], home: Money | undefined;
  if (different.length === 2) { const [a, b] = different, own = a.money!.unit === p.unit ? a : b, other = own === a ? b : a; if (own.money!.unit !== p.unit || other.money!.unit === p.unit) return no('sums'); sum = other; home = own.money; }
  else if (different.length > 2) return no('sums');
  if (!sum.money!.n) return { is: 'nothing', why: 'no money' };
  const money = sum.money!, places = main.map((s) => sentence(t, s.at)), said = places.map(([a, b]) => t.slice(a, b));

  // To come, and not yet moved.
  const later = LATER.test(all); if (later && /(?<!\p{L})between /iu.test(t)) return no('day');
  if (later) {
    if (credit(all) && said.every((s) => LATER.test(s))) return { is: 'nothing', why: 'no money' };
    if (said.some((s) => PERHAPS.test(s))) return no('back'); if (!(said.some(prose) ? said.concat(subject) : [all]).some((s) => AHEAD.test(s)) || credit(all)) return moved(subject) || said.some((s) => way(s)) ? no('back') : none();
    const day = dayIn(t, sum, p, sent, true); return day && (!sent || day >= sent) && !home ? { is: 'coming', money, day, payee: payee(t, sum, 'out'), ...where(t, issuer, p, 'out'), words: line(t, sum.at) } : no('back');
  }
  const news = `${head} | ${t}`.replace(/(?<=\| (?:purpose|narration|description|particulars) ?[:|][ |]*)[^|]+/giu, 'x ');
  if (ASIDE.test(news) || TANGLED.test(news) || LOOSE.test(news) || UNCREDIT.test(news) || RETOLD.test(t) || (!again && EMIS.test(subject)) || (!again && RETOLD.test(subject)) || said.some((s) => asks(s))) return no('back'); if (SPLIT.test(t)) return no('sum'); if (THEIRS.test(t.replace(FARSIDE, '')) || said.some((x) => BYOTHER.test(x) && !/your/iu.test(x)) || said.some(pockets)) return no('other');
  // Which way: from the sentence with the sum, then from the subject and the headings, and never from two that disagree.
  const typed = (/\d (cr|dr)(?= ?(?:\||$))/iu.exec(said.join(' | ')) ?? /(?:transaction|txn|tran|entry)?\.? ?(?:type|nature|dr ?\/ ?cr)[ :|–-]+(credit|debit|cr|dr)(?![\p{L}])/iu.exec(t))?.[1].toLowerCase(), told = typed && (typed.startsWith('c') ? 'in' as const : 'out' as const);
  const sides = told ?? labelled(t), each = told ? [told] : definite(said.map(way)), ways = each.every((w) => w === 'both') && !said.some(prose) ? [] : each;
  // A sentence that has the sum and no word for how it moved proves nothing, whatever stands elsewhere. Only a table says these apart.
  if (!ways.length && said.some((s) => s.split(' ').length > 8) && !(said.length === 1 && guess(said[0]))) return no('way');
  const signed = main.map((s) => /^[^\d]*([-–+])/u.exec(s.text)?.[1]).find(Boolean), wide = ways.length ? ways : sides ? [sides] : definite([way(subject), way(t)]), guessed = !wide.length && !signed && said.length === 1 ? guess(said[0]) : undefined, first = wide[0] ?? (signed ? signed === '+' ? 'in' : 'out' : guessed); if (signed && first && (signed === '+') !== (first !== 'out')) return no('way');
  if (!first) return tellsOf(all) || OWN.test(said.join(' | ')) ? no('way') : { is: 'nothing', why: 'no money' }; if (first === 'both' || wide.some((w) => w !== first)) return no('way');
  // Another sentence says that it went back.
  if (first !== 'back' && !again && (undone(subject) || pieces(t).some((s) => undone(s) && !said.some((x) => s.includes(x))))) return no('back');
  // The rest of the mail must not say the opposite about the person's own side.
  if (first === 'out' && /credited (?:to|in|into) your|(?:gutgeschrieben|abonado en tu|abonado en su)/iu.test(t) && !/debited|abgebucht|cargado/iu.test(t)) return no('way'); if (first === 'in' && /debited from your/iu.test(t)) return no('way');
  if (first === 'back' && (/(?:revers|storn)/iu.test(said.join(' ')) ? !/(?:credited|posted|refunded)/iu.test(t) : false)) return no('way'); if (first === 'back' && /(?:debited (?:from|to) your|deducted|we(?:['’]ve| have) (?:taken|charged)|charged to your)/iu.test(t)) return no('way');
  if (first === 'in' && new RegExp(`(?:from|debited) (?:${YOURS} )?(?:\\p{L}+ ){0,3}(?:account|a/c) (?:ending |no\\.? )?[Xx*\\d]`, 'iu').test(t)) return no('way');
  const day = dayIn(t, sum, p, sent, false); if (!day || (sent && (day > plus(sent, 1) || day < plus(sent, -3)))) return no('day');
  const back = first === 'back', owes = first === 'in' && said.some((s) => OWES.test(s)), to = back ? 'in' : owes ? 'out' : first, about = where(t, issuer, p, to), shaped = said.filter(prose); const side = !owes && (shaped.length > 0 ? !shaped.some((s) => anchored(s, to)) : main.some((s) => { const [a, b] = sentence(t, s.at), x = t.slice(a, b); return moved(x) && !anchored(x, to) && !t.slice(a, s.at).includes(':'); })), days = new Set(pieces(t).filter((s) => moved(s) && !said.some((x) => s.includes(x))).flatMap((s) => [...s.matchAll(DAYS)].flatMap((m) => dayOfText(m[0].replace(/,$/, ''), p.dates, sent) ?? []))), two = [...days].some((d) => d !== day && d >= plus(day, -3) && d <= plus(day, 3)); if (side && (!OWN.test(t) || shaped.some((s) => against(s, to)))) return no('way'); const kind = kindOf(`${said.join(' ')} ${subject} ${[...t.matchAll(LABEL)].map((m) => m.groups!.p).join(' ')}`, t, to, back, about.on), who = payee(t, sum, to), ref = refIn(t), at = minuteIn(t);
  return { is: 'entry', money, ...(home ? { home } : {}), way: to, day, payee: who, ...about, ...(ref ? { ref } : {}), ...(at ? { at } : {}), kind, words: line(t, sum.at), ...(again ? { doubt: 'back' as const } : side || guessed ? { doubt: 'side' as const } : picked ? { doubt: 'sums' as const } : two ? { doubt: 'day' as const } : {}) };
}

// ---- the pieces
/** The minute of the payment, "14:05", when the mail prints one and no other. A mail that comes twice prints the same one, and two teas do not. */
function minuteIn(t: string): string | undefined {
  const all = new Set([...t.matchAll(/(?<![\d:])([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?(?![\d:])(?: ?([ap])\.?m(?!\p{L}))?/giu)].map(([, h, m, half]) => `${String(half ? (Number(h) % 12) + (half.toLowerCase() === 'p' ? 12 : 0) : Number(h)).padStart(2, '0')}:${m}`));
  const [one] = all; return all.size === 1 && one !== '00:00' ? one : undefined;                              // midnight to the minute is a clock nobody filled in
}
/** Is there a sentence that has the person's own account in it and a word for money that moved, or a heading with such a word? A mail without one tells of no payment: a balance, a limit, a letter. */
const tellsOf = (t: string): boolean => OWN.test(t) && pieces(t).some((s) => moved(s) && (short(s) || OWN.test(s)));
/** An offer to pay something in parts looks back at a payment that was told before. */
const EMIS = /(?<!\p{L})(?:convert|(?:in|into|to) (?:\p{L}+[ -]){0,3}(?:emis?|parts|instal?ments))(?!\p{L})/iu;
/** A mail that looks back at something told before: a question, a survey, a reminder of it. The first telling counts, this one does not. */
const RETOLD = /(?<!\p{L})(?:as (?:(?:we|you)(?! (?:have )?(?:asked|requested|instructed|wanted|chose|set))|already|earlier|previously|before|said|told|mentioned)|already (?:told|wrote|said|informed)|we (?:wrote|told|said|informed)|earlier (?:mail|email|message|alert)|(?:please|kindly|to) rate|rate (?:us|our|your|this|it)|how (?:was|did|satisfied|happy)|(?:from )?(?:1|one) to (?:5|10|five|ten)|out of (?:5|10|five|ten)|survey|feedback|wie (?:zufrieden|war)|bewerte\p{L}*|wie bereits|comme (?:déjà|nous)|como (?:ya|te|le))(?!\p{L})/iu;
/** Two accounts of the person in one sentence: money that only changed its pocket, told from both ends. */
const pockets = (s: string): boolean => new Set([...s.replace(/(?:debit|atm|debit ?\/ ?atm) card[^|]{0,20}?\d{3,6}/giu, 'card').matchAll(new RegExp(String.raw`${YOURS} (?:[\p{L}.&]+ ){0,5}?(?:account|acct|a\/c|ac|card|konto|karte|compte|carte|cuenta|tarjeta|rekening)[^|\d]{0,24}(?!20\d\d(?!\d))(\d{3,6})(?!\d)`, 'giu'))].map((m) => m[1])).size > 1;
/** A sum whose digits do not stand together, "19 99" or cents set small beside it, can be a hundred times wrong. */
const SPLIT = /(?:\p{Sc}|(?<!\p{L})(?:rs\.?|inr)) ?\d[\d,.]* \d\d(?![\d\-/.:,]|\.? (?:jan|feb|m[aä]r|apr|ma[iy]|jun|jul|aug|sep|o[ck]t|nov|de[cz]))/iu;
const OUTS = word(OUT), INS = word(IN), BACKS = word(BACK), NOTYET = new RegExp(`(?<!\\p{L})${YET} ?$`, 'iu');
const real = (s: string, re: RegExp) => [...s.matchAll(re)].filter((m) => !NOTYET.test(s.slice(Math.max(0, m.index - 40), m.index)));
const moved = (s: string) => real(s, OUTS).length + real(s, INS).length + real(s, BACKS).length > 0;
const credit = (s: string) => /(?:refund|credited|reversed|gutgeschrieben|erstattet|abonará)/iu.test(s);
/** The first verb speaks about the person's own side: "debited from your account and credited to Asha". Money given back is neither, whatever else the sentence says. */
function way(x: string): 'out' | 'in' | 'back' | 'both' | undefined {
  const s = x.replace(FARSIDE, '');
  if (real(s, BACKS).length) return 'back';
  // "Credited to the beneficiary" is the far end of money that went out.
  if (FAR.test(s)) return 'out';
  const out = real(s, OUTS), into = real(s, INS); if (!out.length && !into.length) return undefined;
  // Somebody paid towards the person's own card or account.
  if (/paid [^|]{0,48}? (?:to|towards|into|on) your /iu.test(s) && !/(?:^|[^\p{L}])you(?:['’]ve| have)? paid|from your|debited/iu.test(s)) return 'in';
  // "Payment" is a noun and goes both ways: a bank thanks for the one that reached it, and tells of the one that left. Alone it needs a word that says which.
  if (out.length && out.every((m) => PAYMENT.test(m[0]))) {
    if (/(?:thank|receipt|received|posted|credited|acknowledge)/iu.test(s) && /\byour (?:\p{L}+ ){0,3}payment|payment (?:\S+ ){0,5}(?:received|credited|posted)|payment of [^|]{0,40}? (?:towards|on|to) your [^|]{0,60}? received/iu.test(s)) return 'in';
    if (!into.length) return /you(?:['’]ve| have| just)? paid|(?:payment|paid|made)[^|]{0,140}? (?:to|at|from your|using|via|with|through) |card payment|(?:amount|toll|bill|fee|total|sum) paid|(?:zahlung|pago|paiement|betaling|bezahlt|pagado|payée?|betaald)/iu.test(s) ? 'out' : 'both';
  }
  if (!into.length) return 'out'; if (!out.length) return 'in';
  const own = (m: RegExpMatchArray, w: 'out' | 'in') => new RegExp(`^${esc(m[0])}(?: \\p{L}+){0,2}? (?:${w === 'out' ? 'from|on|to|using|with|von|de|desde|van' : 'to|in|into|on|auf|en|sur|op'}) ${YOURS}`, 'iu').test(s.slice(m.index));
  const a = out.some((m) => own(m, 'out')), b = into.some((m) => own(m, 'in')); if (a !== b) return a ? 'out' : 'in';
  // "Payment of ... received" and "sent you" are one saying with two verbs in it.
  if (/(?:payment|transfer|zahlung|pago|paiement|betaling) (?:of |from |over |von |de |van )?.{0,60}?(?:received|erhalten|recibido|reçu|ontvangen|credited|gutgeschrieben)|received (?:a |your )?(?:\p{L}+ )?payment|(?:sent|paid) you|paid into|te ha enviado/iu.test(s)) return 'in';
  if (/credit card/iu.test(s) && out[0].index < into[0].index) return 'out';
  return out[0].index < into[0].index && /\band\b/iu.test(s.slice(out[0].index, into[0].index)) ? 'out' : 'both';
}
/** Somebody set how much may be spent. */
const LIMITS = /(?<!\p{L})limits?(?!\p{L})[^|]{0,70}? (?:was|were|has been|have been|is now|are now) (?:changed|updated|set|raised|increased|reduced|modified|enabled|revised)(?!\p{L})/iu;
/** What a card's bank adds to the card is owed, and is no money that came. */
const OWES = /(?<!\p{L})(?:interest|fees?|charges?|tax|gst)(?!\p{L})[^|]{0,60} (?:added|posted|applied) to (?:your )?(?:\p{L}+ ){0,4}credit card/iu;
/** A table that names both ends: from an account of the person's to somebody, or from somebody to their account. */
function labelled(t: string): 'out' | 'in' | undefined {
  const cell = (x: string) => new RegExp(String.raw`(?:^|\| )(?:${x}) ?[:|-]`, 'iu').test(t), out = cell(String.raw`(?:from|debit(?:ed)?|source|remitter) (?:your )?(?:account|a\/c|ac|card)(?: no\.?| number)?|(?:account|a\/c) debited|paid from|debited from`) && cell('(?:paid|sent|transferred) to|payee(?: name)?|beneficiary(?: name| account)?|merchant(?: name)?|to|biller(?: name)?'), into = cell(String.raw`(?:to|credit(?:ed)?) (?:your )?(?:account|a\/c|ac)(?: no\.?| number)?|(?:account|a\/c) credited|credited to`) && cell('(?:received|sent|paid) (?:from|by)|sender(?: name)?|remitter(?: name)?|from');
  const number = '(?:\\p{L}+ ){0,3}(?:account|a/c|card)?(?: no\\.?)?[ :|]*[^|:]{0,30}[Xx*•]{2}[Xx*• -]*\\d{3}', from = new RegExp(`(?:^|\\| |debit(?:ed)? )(?:paid |debited )?from ${number}`, 'iu').test(t), to = new RegExp(`(?:^|\\| |credit(?:ed)? )to ${number}`, 'iu').test(t); if (from !== to) return from ? 'out' : 'in';
  if (from === to && /(?:^|\| )(?:payment (?:method|mode)|paid (?:using|with|via|by)) ?[:|][ |]*[^|]{0,60}?(?:ending (?:in |with )?|[Xx*•]{2,} ?)\d{3}/iu.test(t)) return 'out';
  return out === into ? undefined : out ? 'out' : 'in';
}
/** Somebody else paid, and nothing of it is this person's. */
const BYOTHER = /(?<!\p{L})[Pp]aid by:? (?!you(?!\p{L}))(?!UPI|NEFT|IMPS|CRED)\p{Lu}/u;
const FAR = /credited to (?:the |your )?(?:beneficiary|payee|recipient|receiver)|beneficiary(?:['’]s)? (?:account |a\/c )?(?:has been |was |is )?credited/iu, PAYMENT = /^(?:payment|paid$|zahlung|pago|paiement|betaling)/iu;
/** From the subject and the headings: what one of them leaves open, the other may say. Two that disagree still do. */
const definite = (ws: ReturnType<typeof way>[]) => { const said = ws.filter((w) => w !== undefined), sure = said.filter((w) => w !== 'both'); return sure.length ? sure : said; };
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Who did what to whom. In a sentence the words for paying are the same whichever way the money went, so the person's own side has to stand in the right place beside them:
 * debited FROM your account, credited TO your card, YOU spent, sent YOU. A cell of a table has no sentence, and there its heading says it.
 */
const MINE = String.raw`(?:(?:${YOURS}) (?:(?!(?:of|payee|beneficiary|recipient|merchant|customer|sender|receiver|other|payer)(?:['’]s)? |[\p{L}]+['’]s )[\p{L}.&'’/]+ ){0,6}?(?:account|acct|a\/c|ac|card|konto|girokonto|kreditkarte|karte|compte|carte|cuenta|tarjeta|rekening|betaalrekening|betaalpas|\p{L}{2,12}card|girocard|balance|wallet)|(?:(?:(?!(?:of|payee|beneficiary|recipient|merchant|customer|sender|receiver|other|payer) )\p{L}+ ){0,4}(?:account|acct|a\/c|ac|card))(?=[ .:]*(?:no\.? ?|number |ending (?:with |in )?)?[:(]*[Xx*•.…]*[ -]?\d)|[Xx*]{2,}\d{3,6}(?!\d))(?!['’]s)`;
const GOES = [
  new RegExp(String.raw`(?:debited|deducted|withdrawn|spent|charged|paid|transferred|sent|made|used|collected|recovered|taken|abgebucht|belastet|bezahlt|débité|effectué|prélevé|cargado|realizado|afgeschreven|betaald)(?:(?! to ${YOURS} |by you|credited)[^|]){0,110}? (?:from|on|using|with|via|von|mit|sur|avec|de|desde|con|van|met) (?:the )?${MINE}`, 'iu'),
  new RegExp(String.raw`(?:debited|charged|belastet)[^|]{0,20}? to ${MINE}`, 'iu'), new RegExp(String.raw`(?:we|have) (?:have )?(?:debited|charged) ${MINE}`, 'iu'), new RegExp(String.raw`${MINE}[^|]{0,40}?[ ,](?:(?:has|have) been|is|was|were|stands|wurde) (?:successfully )?(?:debited|charged|used|belastet)`, 'iu'),
  new RegExp(String.raw`${MINE}[^|]{0,30}? (?:debited|has a debit)|hat ${MINE}[^|]{0,60} belastet|(?:mit|von) ${MINE}[^|]{0,40} (?:abgehoben|bezahlt)`, 'iu'), /^\P{L}*(?:paid|sent) (?!to |by |from |you)/iu, /^\P{L}*an? (?:\P{L}+(?:debit card |card )?(?:transaction|charge|purchase) (?:to|at|with)|charge of .{0,20} at) (?!your)/iu,
  /(?:^|[^\p{L}])(?:you(?:['’]ve| have| just)?|du hast|sie haben|vous avez|je hebt|has|ha) (?:just |successfully )?(?:spent|paid(?! you(?!\p{L}))|sent(?! you(?!\p{L}))|withdrew|withdrawn|transferred|made|used|bought|\p{L}* ?.{0,60}(?:bezahlt|gezahlt|gesendet|überwiesen|payé|envoyé|pagado|betaald))/iu,
  new RegExp(String.raw`(?:thank you for |thanks for )using ${MINE}`, 'iu'), new RegExp(String.raw`(?<!received (?:your |a |the )?)(?:payment|purchase|transaction|withdrawal|transfer) of (?:(?! to ${MINE})[^|]){0,90}?(?:on|from|using|with|via) (?:the )?${MINE}`, 'iu'), new RegExp(String.raw`von ${MINE}|auf ${MINE}[^|]{0,60}(?:belast|abgebucht)|(?:lastschrift|umsatz(?!wecker)|zahlungsausgang)`, 'iu'),
], COMES = [
  new RegExp(String.raw`(?:credited|added|deposited|posted|received|refunded|returned|transferred|paid|sent|reversed|gutgeschrieben|eingegangen|crédité|versé|abonado|ingresado|bijgeschreven)(?:(?! from ${MINE}|by you)[^|]){0,60}? (?:to|in|into|on|towards|auf|sur|en|op) (?:the )?${MINE}`, 'iu'),
  new RegExp(String.raw`${MINE}[^|]{0,40}? (?:(?:has|have) been|is|was|were|stands|wurde) (?:successfully )?(?:credited|refunded|gutgeschrieben)`, 'iu'), new RegExp(String.raw`(?:(?:arrived|landed)(?: safely)? in|reached|(?<!${YOURS} [^|]{0,40})credited) ${MINE}`, 'iu'),
  /(?:^|[^\p{L}])(?:you(?:['’]ve| have| just)?|du hast|sie haben|vous avez|je hebt) (?:just )?(?:received|got|\p{L}* ?.{0,60}(?:erhalten|bekommen|reçu|ontvangen))/iu, /(?:sent|paid) you(?!\p{L})/iu, /we(?:['’]ve| have)? received (?:your |a |the )?(?:\p{L}+ )?(?:\P{L}{1,20})?payment/iu, /hat (?:dir|ihnen) .{0,60}(?:gesendet|überwiesen)/iu, new RegExp(String.raw`payment of[^|]{0,30} (?:towards|to|on) ${MINE}[^|]{0,30} has been received(?! by)`, 'iu'), /(?:thank you|thanks) for your (?:\p{L}+ )?payment/iu, new RegExp(String.raw`(?:thank you|thanks) for the payment of [^|]{0,40}? on ${MINE}`, 'iu'), new RegExp(String.raw`your (?:\p{L}+ )?payment (?:of )?.{0,40}(?:has been |was |is )?(?:received|posted)(?! (?:in|into|by|at|to) (?!${MINE}))`, 'iu'), /(?:gutschrift|zahlungseingang|geldeingang|hemos recibido|has recibido)/iu,
];
/** "Debited from your account and credited to the account ending 9921": what comes after is the other side's, and says nothing about the person's own. */
const FARSIDE = new RegExp(String.raw`(?<=(?:debited|deducted|transferred|sent|paid)[^|]{0,60}? from ${YOURS} [^|]{0,160}?)(?:,| and| &)? (?:(?:has|have) been |was |is )?credited to (?!${YOURS} )[^|]*|(?<=debited[^|]{0,90}?); ?(?!${YOURS} )[^|;]{2,50} credited`, 'giu');
const anchored = (x: string, to: 'out' | 'in'): boolean => {
  const s = x.replace(FARSIDE, ''), goes = GOES.some((x) => x.test(s)), comes = COMES.some((x) => x.test(s)); return to === 'out' ? goes && !comes : comes && !goes;
};
/** It stands beside the person's own side, and says the other way. */
const against = (s: string, to: 'out' | 'in'): boolean => anchored(s, to === 'out' ? 'in' : 'out') || new RegExp(`(?<!\\p{L})(?:${to === 'out' ? '(?<!debited |charged )(?:to|into|in)' : 'from'}) (?:the )?${MINE}`, 'iu').test(s);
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
const NUMBERED = new RegExp(String.raw`(?<!\p{L})(?<what>(?<debit>debit |atm |debitkarte|girocard|tarjeta de débito|betaalpas|carte de débit)?(?:(?:bob)?card|karte|kreditkarte|tarjeta|carte|creditcard|kaart)|a\/c|acct|account|ac|konto|cuenta|compte|rekening|iban|(?<=from ?:? ?\|? ?)[\p{L} ]{2,24}?(?= [Xx*•]{2})|(?<=(?:from|to) ?:? ?\|? ?)(?=[Xx*•]{2})|ending)\.?${NUMBER}`, 'giu');
const CREDIT = word(String.raw`credit card | kreditkarte | tarjeta de crédito | carte de crédit | creditcard`, 'iu'), DEBIT = word(String.raw`debit card | debitkarte | girocard | tarjeta de débito | atm card | betaalpas | carte de débit`, 'iu');
function where(t: string, issuer: { card?: boolean }, p: Post, to: 'out' | 'in'): { on: 'account' | 'card'; ends?: string } {
  /** "HDFC Bank •••• 5678" in a table that has no other number like it. */
  const alone = () => { const x = new Set([...t.matchAll(/[Xx*•]{2,}[ -]?(\d{4})(?!\d)/gu)].map((m) => m[1])); return x.size === 1 ? { ends: [...x][0], card: CREDIT.test(t), debit: false, score: 0, at: 0 } : undefined; };
  const all = [...t.matchAll(NUMBERED)].map((m) => {
    const before = t.slice(Math.max(0, m.index - 34), m.index), card = (/^ending/iu.test(m[0]) && CREDIT.test(t)) || /card|kar|tarjeta|carte|kaart/iu.test(m.groups!.what), own = to === 'out' ? /(?:from|debited|charged|spent|used|on|using|von|de|van)[^.]{0,22}$/iu : /(?:to|into|credited|received|on|auf|en|op)[^.]{0,22}$/iu, other = to === 'out' ? /(?:towards|to|for|of) (?:your |the )?[^.]{0,22}$/iu : /(?:from|by) [^.]{0,22}$/iu;
    return { ends: m.groups!.e.slice(-4), card, debit: !!m.groups!.debit, score: (own.test(before) ? 2 : 0) - (other.test(before) && !/(?:from|debited to) (?:your |the )?[^.]{0,22}$/iu.test(before) ? 2 : 0) - (/(?:loan|ppf|deposit|darlehen)[^.|]{0,30}$/iu.test(before) || /loan/iu.test(m[0]) ? 4 : 0), at: m.index };
  }).filter((x) => !x.debit).sort((a, b) => b.score - a.score || a.at - b.at), best = all[0] ?? alone(), credit = CREDIT.test(t), debit = DEBIT.test(t) || (!credit && /(?<!\p{L})(?:atm|cash withdrawal)(?!\p{L})/iu.test(t));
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
const LABEL = /(?<!\p{L})(?:merchant(?: name)?|terminal owner name|payee(?: name)?|beneficiary(?: name)?|info|transaction info|details|reference details|particulars|description|narration|remarks?|recipient|sender(?: name)?|sent by|from merchant|sent to|received from|paid to|händler|empfänger|auftraggeber|verwendungszweck|comercio|concepto|beneficiario|ordenante|commerçant|bénéficiaire|libellé|winkel|naam|tegenpartij|omschrijving) ?(?:[:|-] ?\|?) ?(?<p>[^|]{2,80}?)(?= \||$|\. |\.$| (?:date|amount|ref\p{L}*|on|available|txn) ?[:.])/giu;
const SIDE = (words: string) => new RegExp(String.raw`(?<!\p{L})(?:${words}) (?=(?:vpa \S+@\S+ (?!on |dated )\(?|merchant |the merchant )?(?<p>[^|]{2,80}?)${STOP})`, 'giu');
const TO = SIDE(String.raw`paid to|sent to|on account of|in favou?r of|at|to|towards|on|with|bei|an|en|a|chez|à|bij|aan|naar`), FROM = SIDE(String.raw`received from|by sender|sent by|from|by|von|de|van|towards|with`), PLAIN = /(?<!\p{L})(?:to|from|at|an|von|bei|where|shop|naar|van) ?(?:: ?\|?|\|) ?(?<p>[^|]{2,80}?)(?= \||$)/giu;
function payee(t: string, sum: Sum, to: 'out' | 'in'): string {
  const [a, b] = sentence(t, sum.at), s = t.slice(a, b), take = (re: RegExp, x: string) => { for (const m of x.matchAll(re)) { const w = named(m.groups!.p ?? m.groups!.q ?? ''); if (w) return w; } return ''; }, side = to === 'out' ? TO : FROM;
  // A cell with nothing but a name, right beside the sum.
  const beside = /\| ([\p{L}][\p{L}\p{N} .&'’*-]{2,40}) \| ?$/u.exec(t.slice(0, a))?.[1];
  // "for Rs 1120.00 in MORE MEGASTORE on", and "Meera has sent you".
  const more = to === 'out' ? /(?<!\p{L})in (?<p>[\p{Lu}\d][\p{Lu}\d .&'*-]{2,60}?)(?= on |[.|]|$)|; ?(?<q>[^|;]{2,40}?) credited/gu : /(?:^|[.|] )(?<p>\p{Lu}[^|.,@]{1,60}?)(?:, \S+@\S+,)? (?:has |have |just )?(?:sent|paid|transferred) you(?!\p{L})/gu;
  return take(more, s) || take(side, t.slice(sum.to, b)) || take(LABEL, t) || take(side, s) || take(side, t.slice(b, b + 160)) || take(PATH, t) || take(PLAIN, t) || (beside && /^\p{Lu}[\p{Lu}\p{N} .&'’*-]+$/u.test(beside) ? named(beside) : '');
}
/** The path of a transfer, wherever it stands. */
const PATH = /(?<![\p{L}\p{N}])(?<p>(?:UPI|IMPS|NEFT|RTGS)\/[^|()]{6,70}?)(?=[).|]| \| |$)/gu;
const NOBODY = new RegExp(`(?:^|\\s)(?:credit|debit|savings)$|^(?:${YOURS}|the|a|an|this|our|us|me|you|any|be|vpa|dear|hi|hello|hey|charge|view|inform|let|amount|der|die|das|dem|den|einem?|einer|la|el|los|le|les|de|het|una?|credit|debit|bank|account|a/c|ac|card|konto|cuenta|compte|rekening|online|behalf|time|date|successful|estimate|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\\p{L}* \\d|\\d|x{2,}|\\*)(?![\\p{L}])`, 'iu');
const CODE = /^(?:upi|p2[am]|imps|neft|rtgs|nach|ach|ecs|pos|pur|ecom|vps|mmt|inb|dr|cr|(?:neft|rtgs|imps|upi) ?[cd]r|atm(?:-cash)?|salary|[a-z]{2,8}|(?=.*\d)[a-z0-9]+)$/i;
/** A transfer's own path: UPI/P2M/600000000103/AIRTEL. The name is the longest part that has letters and is no code. */
function named(s: string): string {
  const whole = withoutAddress(clean(s, 80)).replace(new RegExp(`(?<=\\p{L}{2}[^|]*)[ ,]+${DATE}.*$`, 'iu'), '').replace(/^(?:(?:neft|imps|rtgs|upi) )?(?:by )?sender:? /iu, '').replace(/, (?:ifsc|upi|ref)(?!\p{L}).*$/iu, ''), only = /^(\p{L}[\p{L}\p{N}._-]{2,40})@\p{L}+$/u.exec(whole.replace(/^vpa /i, '')); if (only) return calm(only[1]);
  let w = whole.replace(/^(?:neft|imps|rtgs|upi|salary)(?: salary)? (?=\p{L}{3})(?![cd]r[ -])/iu, '').replace(/\b\S+@\S+\s?/gu, '').replace(/^[\s:(*-]+|[\s:)*,.-]+$/g, '');
  w = cleanName(w); const path = /^(?:neft|imps|rtgs|upi)[ -]/iu.test(w) ? /[/:-]/ : /^[A-Z0-9 ]{2,10}[/:-]|\/.*\//.test(w) ? /[/:]/ : undefined;
  if (path) { const parts = w.split(path).map((x) => x.trim()).filter((x) => /\p{L}{3}/u.test(x)); w = parts.find((x) => !CODE.test(x)) ?? parts.findLast((x) => !/^(?:upi|p2[am]|imps|neft|rtgs|nach|ach|ecs|pos|pur|atm|salary)$|\d/i.test(x)) ?? ''; }
  return NOBODY.test(w) || !/\p{L}{2}/u.test(w) || /(?:\b(?:rs|inr|usd|eur|gbp)\b\.?|[₹$£€]) ?\d/iu.test(w) ? '' : calm(w);
}
/** Twelve figures for UPI and IMPS, or a longer code that is called a reference. A short one repeats, and a repeated number must not join two payments. */
function refIn(t: string): string | undefined {
  const m = /(?:ref(?:erence)?(?: ?(?:no|number|id|#))?|utr(?: ?(?:no|number))?|rrn|transaction (?:id|number|reference)|txn (?:id|no)|upi(?:\/p2[am])?|imps|neft|rtgs)[\s.:#|/-]*(?:is |no\.? ?|number |: ?)*(?<r>(?=[A-Z]*\d)[A-Z]{0,6}\d{8,22})(?![\d\p{L}])/iu.exec(t); return m ? m.groups!.r : undefined;
}
function kindOf(s: string, t: string, to: 'out' | 'in', back: boolean, on: 'account' | 'card'): Kind {
  s = s.replace(/debit ?\/ ?atm card|atm ?\/ ?debit card|atm[- ]cum[- ]debit card/giu, 'debit card'); const has = (w: string, x = s) => word(w, 'iu').test(x);
  if (has(String.raw`cash ?back | cashback`) && to === 'in') return 'cashback';
  if (back) return 'refund';
  const bill = String.raw`credit card (?:bill|payment|dues|outstanding) | (?:towards|to|for) (?:your )?(?:\S+ ){0,3}credit card | card (?:bill|payment) | kreditkartenabrechnung | cred`;
  if (on === 'card' && to === 'in') return has(String.raw`payment | paid | autopay | zahlung | pago`, `${s} ${t}`) ? 'card-payment' : 'refund';
  if (to === 'in') return has(String.raw`salary(?! a) | \p{L}*\d*\p{L}*salary | payroll | gehalt\p{L}* | lohn | nómina | salaire | salaris | direct deposit`) ? 'salary' : has(String.raw`interest | int\.? ?pd(?:\b.*)? | zinsen | intereses | intérêts | rente`) ? 'interest' : 'receive';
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
  /(?:as )?per the details given below/giu, /you (?:have )?asked (?:us )?to (?:tell|alert|notify|inform)[^.|]*/giu, /diese nachricht wurde automatisch erstellt/giu, /for more details,? on the service/giu, /as per your standing instructions?/giu, /in the app/giu, /last (?:4|four) digits?(?: of (?:your )?(?:debit |credit )?card)?/giu, /we(?:['’]re| are) writing to (?:confirm|inform you|tell you|let you know)/giu,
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
