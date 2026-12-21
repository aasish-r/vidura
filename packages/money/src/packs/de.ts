// Germany, small on purpose. It is here to prove that the code knows nothing local: a decimal comma, dates with points, S and H for out and in, other words everywhere.
// Statements work. Mail does not: no wording and no signing domain has been checked, so none is listed.
import type { Pack } from '../pack.ts';
import { columns, labels } from './english.ts';

export const DE: Pack = {
  country: 'DE', unit: 'EUR', decimal: ',',
  dates: { order: 'dmy', months: ['jan', 'feb', 'mär', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dez'] },
  symbols: { '€': 'EUR', $: null, '£': 'GBP' },
  columns: {
    other: [...columns.other, 'wert', 'wertstellung', 'valuta'], mark: ['s h', 'soll haben'],
    date: ['datum', 'buchungstag', 'buchung', 'date'], text: ['verwendungszweck', 'buchungstext', 'vorgang', 'text', 'umsatztext', 'description'],
    ref: ['referenz', 'beleg'], debit: ['soll', 'belastung', 'ausgang'], credit: ['haben', 'gutschrift', 'eingang'], balance: ['saldo', 'kontostand'], amount: ['betrag', 'umsatz', 'betrag eur', 'amount'],
  },
  labels: {
    ...labels, opening: ['alter saldo', 'anfangssaldo', 'alter kontostand'], closing: ['neuer saldo', 'endsaldo', 'neuer kontostand'], account: ['iban', 'konto', 'kontonummer', 'kartennummer'],
    holder: ['kontoinhaber', 'inhaber'], period: ['zeitraum', 'vom'], currency: ['währung'], total: ['summe', 'gesamt'], forward: ['übertrag'], noise: ['seite', 'bitte beachten'],
    previousDue: ['alter rechnungsbetrag', 'letzte abrechnung'], totalDue: ['neuer rechnungsbetrag', 'rechnungsbetrag', 'zu zahlender betrag'], leastDue: ['mindestbetrag'], dueBy: ['fällig am', 'zahlbar bis'],
  },
  out: ['s', 'soll'], in: ['h', 'haben'],
  kinds: [
    { kind: 'refund', words: ['erstattung', 'rückerstattung', 'storno'], way: 'in' },
    { kind: 'fee', words: ['entgelt', 'gebühr', 'sollzinsen'], way: 'out' },
    { kind: 'cash', words: ['bargeld', 'geldautomat', 'auszahlung'], way: 'out' },
    { kind: 'card-payment', words: ['kreditkartenabrechnung'], way: 'out', on: 'account' },
    { kind: 'save', words: ['sparplan', 'tagesgeld'], way: 'out' },
    { kind: 'loan', words: ['darlehen', 'kreditrate'], way: 'out', on: 'account' },
    { kind: 'salary', words: ['gehalt', 'lohn'], way: 'in', on: 'account' },
    { kind: 'interest', words: ['habenzinsen'], way: 'in', on: 'account' },
  ],
  payees: [{ text: '^(?:LASTSCHRIFT|KARTENZAHLUNG|SEPA-LASTSCHRIFT|DAUERAUFTRAG) (?<payee>.+)', person: true }, { text: '^(?:ÜBERWEISUNG|GUTSCHRIFT) (?<payee>.+)', person: true }],
  noise: ['gmbh', 'co', 'kg', 'ag', 'sagt', 'danke', 'filiale', 'sepa'],
  cards: ['karte', 'kreditkarte', 'card'],
  shops: [...['rewe', 'edeka', 'lidl', 'aldi'].map((word) => ({ word, line: 'food' as const })), ...['deutsche bahn', 'db vertrieb', 'bvg'].map((word) => ({ word, line: 'travel' as const })), ...['telekom', 'stadtwerke'].map((word) => ({ word, line: 'bills' as const }))],
  issuers: [], mails: [], refuse: [], verbs: { out: ['abgebucht'], in: ['gutgeschrieben'] }, figures: ['saldo', 'limit'],
  passwords: ['CUST', 'ACC', 'DD MM YYYY', 'DD MM YY'],
};
