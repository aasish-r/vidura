// Whose mails are read at all, by country: the domains that a bank, a card or a payment app signs with, and how that country writes a sum and a day.
// Nobody else's mail is opened. A domain on which strangers can have words of their own signed is not here: google.com signs forms and shared papers, amazon.in what sellers write.
// None of these is confirmed on a real mail yet. A wrong or missing domain means that a mail is not read, and never that a stranger is believed.
import type { DateWords } from './dates.ts';

export interface Sender { id: string; name: string; signers: string[];
  /** A payment app or a purse: it tells of a payment that the bank tells of as well, so by itself it never makes an entry. */ app?: true;
  /** It has cards and nothing else. */ card?: true }
export interface Post { country: string; unit: string; decimal: '.' | ','; dates: DateWords; senders: Sender[] }

const s = (id: string, name: string, signers: string, more: Pick<Sender, 'app' | 'card'> = {}): Sender => ({ id, name, signers: signers.split(' '), ...more });
const APP = { app: true as const }, CARD = { card: true as const };
const paypal = (domains: string) => s('paypal', 'PayPal', domains, APP), amex = s('amex', 'American Express', 'americanexpress.com aexp.com', CARD);
const months = (m: string) => m.split(' ');

export const POSTS: Post[] = [
  { country: 'IN', unit: 'INR', decimal: '.', dates: { order: 'dmy' }, senders: [
    s('hdfc', 'HDFC', 'hdfcbank.net hdfcbank.com hdfcbank.bank.in hdfc.bank.in'), s('icici', 'ICICI', 'icicibank.com icici.bank.in'), s('sbi', 'SBI', 'sbi.co.in sbi.bank.in alerts.sbi.bank.in'), s('sbicard', 'SBI Card', 'sbicard.com', CARD),
    s('axis', 'Axis', 'axisbank.com axis.bank.in'), s('kotak', 'Kotak', 'kotak.com kotak.bank.in'), s('yes', 'Yes Bank', 'yesbank.in yes.bank.in'), s('idfc', 'IDFC FIRST', 'idfcfirstbank.com idfcfirst.bank.in'), s('indusind', 'IndusInd', 'indusind.com indusind.bank.in'),
    s('federal', 'Federal', 'federalbank.co.in federal.bank.in'), s('rbl', 'RBL', 'rblbank.com rbl.bank.in'), s('au', 'AU', 'aubank.in au.bank.in'), s('pnb', 'PNB', 'pnb.co.in pnb.bank.in punjabnationalbank.in'),
    s('bob', 'Bank of Baroda', 'bankofbaroda.com bankofbaroda.co.in bankofbaroda.bank.in'), s('bobcard', 'BOBCARD', 'bobcard.co.in bobcard.in bobfinancial.com', CARD), s('canara', 'Canara', 'canarabank.com canarabank.in canarabank.bank.in'),
    s('union', 'Union Bank', 'unionbankofindia.com unionbankofindia.co.in unionbankofindia.bank.in'), s('hsbc-in', 'HSBC', 'hsbc.co.in hsbc.bank.in'), s('sc-in', 'Standard Chartered', 'sc.com sc.bank.in'), amex, s('onecard', 'OneCard', 'getonecard.app', CARD),
    s('paytm', 'Paytm', 'paytm.com paytmbank.com', APP), s('phonepe', 'PhonePe', 'phonepe.com', APP), s('amazonpay', 'Amazon Pay', 'amazonpay.in', APP), s('cred', 'CRED', 'cred.club', APP) ] },
  { country: 'US', unit: 'USD', decimal: '.', dates: { order: 'mdy' }, senders: [
    s('chase', 'Chase', 'chase.com'), s('bofa', 'Bank of America', 'bankofamerica.com'), s('wells', 'Wells Fargo', 'wellsfargo.com'), s('citi', 'Citi', 'citi.com citibank.com'), s('capitalone', 'Capital One', 'capitalone.com'), amex, s('discover', 'Discover', 'discover.com', CARD),
    paypal('paypal.com'), s('venmo', 'Venmo', 'venmo.com', APP) ] },
  { country: 'GB', unit: 'GBP', decimal: '.', dates: { order: 'dmy' }, senders: [
    s('barclays', 'Barclays', 'barclays.co.uk barclays.com'), s('hsbc-uk', 'HSBC', 'hsbc.co.uk'), s('lloyds', 'Lloyds', 'lloydsbank.co.uk lloydsbank.com'), s('natwest', 'NatWest', 'natwest.com'), s('monzo', 'Monzo', 'monzo.com'), s('starling', 'Starling', 'starlingbank.com'),
    s('revolut', 'Revolut', 'revolut.com'), paypal('paypal.co.uk') ] },
  { country: 'DE', unit: 'EUR', decimal: ',', dates: { order: 'dmy', months: months('jan feb mär apr mai jun jul aug sep okt nov dez') }, senders: [
    s('n26', 'N26', 'n26.com'), s('ing-de', 'ING', 'ing.de ing-diba.de'), s('db', 'Deutsche Bank', 'deutsche-bank.de db.com'), s('sparkasse', 'Sparkasse', 'sparkasse.de'), s('commerzbank', 'Commerzbank', 'commerzbank.de commerzbank.com'), paypal('paypal.de paypal.com') ] },
  { country: 'FR', unit: 'EUR', decimal: ',', dates: { order: 'dmy', months: months('jan fév mar avr mai juin juil aoû sep oct nov déc') }, senders: [s('bnp', 'BNP Paribas', 'bnpparibas.net bnpparibas.com mabanque.bnpparibas')] },
  { country: 'ES', unit: 'EUR', decimal: ',', dates: { order: 'dmy', months: months('ene feb mar abr may jun jul ago sep oct nov dic') }, senders: [s('santander', 'Santander', 'santander.es gruposantander.es bancosantander.es')] },
  { country: 'NL', unit: 'EUR', decimal: ',', dates: { order: 'dmy', months: months('jan feb maa apr mei jun jul aug sep okt nov dec') }, senders: [s('ing-nl', 'ING', 'ing.nl')] },
];
/** Every domain there is, for the search. */
export const DOMAINS = [...new Set(POSTS.flatMap((p) => p.senders.flatMap((x) => x.signers)))];

/** Banks and cards that are named in these words, by the names they have on our list: "SBI" in "SBI account". `loose`: in any case, for the name of an account. */
export function banksIn(words: string, loose = false): { id: string; name: string }[] {
  const all = POSTS.flatMap((p) => p.senders.filter((x) => !x.app && new RegExp(`(?<![\\p{L}\\d])${x.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, loose ? 'iu' : 'u').test(words)));
  // "SBI Card" is no word about SBI.
  return [...new Map(all.filter((x) => !all.some((y) => y.name !== x.name && y.name.includes(x.name))).map((x) => [x.id, { id: x.id, name: x.name }])).values()];
}

/** Whose domains these are, each once, and whether all of theirs are among them. */
export const sendersOf = (domains: string[]): { id: string; name: string; whole: boolean }[] => [...new Map(POSTS.flatMap((p) => p.senders).filter((x) => x.signers.some((d) => domains.includes(d))).map((x) => [x.id, { id: x.id, name: x.name, whole: x.signers.every((d) => domains.includes(d)) }])).values()];
