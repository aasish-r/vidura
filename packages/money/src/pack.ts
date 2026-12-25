// Everything local is data in a country pack: words on a statement, date order, decimal mark, shops, how alerts are worded, who signs them, password shapes.
// The code knows none of it. A pack ships inside the app, because it decides who is believed about money.
import type { DateWords } from './dates.ts';

/** What a printed line is. Only 'spend', 'fee', 'refund' and 'cashback' touch the spending line. */
export type Kind = 'spend' | 'receive' | 'salary' | 'interest' | 'refund' | 'cashback' | 'fee' | 'card-payment' | 'own' | 'cash' | 'save' | 'loan' | 'emi-made' | 'emi-paid';

/** The facts that open statements. Sealed by the person, given to the reader for one file, never written down here. `card` is the last four digits only. */
export type Secret = 'born' | 'name' | 'pan' | 'card' | 'customer' | 'mobile' | 'account' | 'code';

export type Column = 'date' | 'text' | 'ref' | 'debit' | 'credit' | 'amount' | 'mark' | 'balance' | 'other';
export type Label = 'opening' | 'closing' | 'previousDue' | 'totalDue' | 'leastDue' | 'dueBy' | 'sent' | 'received' | 'account' | 'holder' | 'period' | 'currency' | 'total' | 'forward' | 'noise';

/** How one bank words one kind of alert. `text` is a regular expression with named groups: amount, cur, ends, payee, date, time, ref. `{A}` stands for a currency and an amount. */
export interface MailPattern { id: string; issuer: string; what: 'entry' | 'coming' | 'bill' | 'renews'; kind?: Kind; way?: 'out' | 'in'; on?: 'card'; text: string; seen: boolean }   // seen: confirmed on a real mail. Until then it is hearsay
export interface Issuer { id: string; name: string; words: string[]; signers: string[] }

/** The part of a pack that a payment needs which was only said. */
export type SaidPack = Pick<Pack, 'country' | 'unit' | 'noise' | 'shops' | 'issuers'>;

export interface Pack {
  country: string;
  unit: string;
  decimal: '.' | ',';
  dates: DateWords;
  /** Signs and short names of currencies. null: the sign alone does not say which currency it is. */
  symbols: Record<string, string | null>;
  columns: Record<Column, string[]>;
  labels: Record<Label, string[]>;
  /** What marks money out and money in beside an amount. */
  out: string[]; in: string[];
  /** Words in a printed line that say what it is. First match wins. `way`: only for money going that way. */
  kinds: { kind: Kind; words: string[]; way?: 'out' | 'in'; on?: 'card' | 'account' }[];
  /** Regular expressions with named groups payee, ref, ends, that pull a payee out of a bank's narration. `person`: it can be a person. `way`: the words say which way money went. */
  payees: { text: string; person?: true; way?: 'out' | 'in' }[];
  /** Words that say nothing about who was paid. */
  noise: string[];
  /** Words in the name of a line that say it is a card. */
  cards: string[];
  /** Well-known shops, by a word in their name. */
  shops: { word: string; name?: string; line: LineId }[];
  issuers: Issuer[];
  mails: MailPattern[];
  /** Mails that are never an entry, whatever figures they hold. */
  refuse: { why: 'code' | 'failed' | 'offer' | 'asked'; text: string }[];
  /** Verbs that say which way money went, for a mail no pattern fits. */
  verbs: { out: string[]; in: string[] };
  /** Words before a figure in a mail that is not the payment: a limit, a balance. */
  figures: string[];
  /** Password shapes, likeliest first. Pieces: N4 n4 (four letters of the name) DD MM YY YYYY PAN pan CARD CUST M4 M5 MOBILE ACC @. */
  passwords: string[];
}

/** The spending lines Vidura starts with. A line is a record like any other, so a person can make more. */
export const LINES = { food: 'Food', travel: 'Travel', bills: 'Bills', shopping: 'Shopping', rent: 'Rent', outings: 'Outings', insurance: 'Insurance', health: 'Health', gift: 'Gift', charges: 'Bank charges', cashback: 'Cashback', unsorted: 'Not sorted yet' } as const;
export type LineId = keyof typeof LINES;
