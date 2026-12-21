// India. The wording of alerts comes from public descriptions, not from the banks (docs/research/r5-money.md, section 11). `seen` turns true when a real mail has matched.
import type { Pack } from '../pack.ts';
import { columns, labels } from './english.ts';

const E = String.raw;
const DAY = E`(?<date>\d{1,2}[-/ ](?:\d{2}|\w{3}),?[-/ ]\d{2,4}|\w{3} \d{1,2}, \d{4})`;
const TIME = E`(?<time>\d\d:\d\d)(?::\d\d)?`;
const REF = E`(?:reference (?:number is|no\.?:?)|ref\.? ?(?:no\.?)?:?)\s*(?<ref>\d{12})`;

export const IN: Pack = {
  country: 'IN', unit: 'INR', decimal: '.',
  dates: { order: 'dmy', months: ['जन', 'फ़र', 'मार्च', 'अप्र', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'] },
  symbols: { '₹': 'INR', rs: 'INR', 'rs.': 'INR', $: null, '€': 'EUR', '£': 'GBP' },
  columns: { ...columns, date: [...columns.date, 'दिनांक', 'तारीख'], text: [...columns.text, 'विवरण'], debit: [...columns.debit, 'नामे'], credit: [...columns.credit, 'जमा'], balance: [...columns.balance, 'शेष'] },
  labels,
  out: ['dr', 'd', 'debit', 'dr.', 'paid'], in: ['cr', 'c', 'credit', 'cr.', 'received'],
  kinds: [
    { kind: 'emi-made', words: ['emi conversion', 'converted to emi', 'emi booking'], way: 'in', on: 'card' },
    { kind: 'emi-paid', words: ['emi principal', 'principal amount'], way: 'out', on: 'card' },
    { kind: 'card-payment', words: ['payment received', 'autopay', 'thank you', 'bbps payment', 'netbanking payment', 'payment thank'], way: 'in', on: 'card' },
    { kind: 'cashback', words: ['cashback', 'cash back'], way: 'in' },
    { kind: 'refund', words: ['refund', 'reversal', 'reversed', 'rev upi', 'upi rev'], way: 'in' },
    { kind: 'fee', words: ['gst', 'igst', 'cgst', 'finance charge', 'late fee', 'annual fee', 'emi interest', 'interest amount', 'markup', 'service charge', 'sms chrg', 'amc'], way: 'out' },
    { kind: 'card-payment', words: ['credit card bill', 'cc payment', 'credit card payment', 'card bill payment', 'cc billpay'], way: 'out', on: 'account' },
    { kind: 'cash', words: ['atm', 'atw', 'nwd', 'eaw', 'cash wdl', 'cash withdrawal'], way: 'out' },
    { kind: 'save', words: ['mutual fund', 'sip', 'nps', 'ppf', 'recurring deposit', 'fixed deposit', 'indian clearing corp', 'bse star'], way: 'out' },
    { kind: 'loan', words: ['emi', 'loan'], way: 'out', on: 'account' },
    { kind: 'salary', words: ['salary', 'sal credit', 'payroll'], way: 'in', on: 'account' },
    { kind: 'interest', words: ['int pd', 'interest paid', 'credit interest', 'interest credit', 'int cr'], way: 'in', on: 'account' },
  ],
  payees: [
    // Payment apps print a block for each payment: who, the reference, and which account.
    { text: E`^Paid to (?<payee>.+?) UPI Transaction ID:? ?(?<ref>\d{12})(?:.*? (?<ends>\d{4})(?!\d))?`, person: true, way: 'out' },
    { text: E`^Received from (?<payee>.+?) UPI Transaction ID:? ?(?<ref>\d{12})(?:.*? (?<ends>\d{4})(?!\d))?`, person: true, way: 'in' },
    { text: E`^UPI/P2A/(?<ref>\d{12})/(?<payee>[^/]+)`, person: true },
    { text: E`^UPI/P2M/(?<ref>\d{12})/(?<payee>[^/]+)` },
    { text: E`^(?:(?:TO|BY) TRANSFER-)?UPI/(?:DR|CR)/(?<ref>\d{12})/(?<payee>[^/]+)`, person: true },
    { text: E`^UPI/(?<payee>[^/\d][^/]*)/(?<ref>\d{12})`, person: true },
    { text: E`^UPI/(?<ref>\d{12})/[^/]*/(?<payee>[^/@]+)@`, person: true },
    { text: E`^(?:REV-)?UPI-(?:REFUND-)?(?<payee>[^-]+?)(?:-[^ @]*@\w+)?(?:-[A-Z]{4}0\w{6})?(?:-(?<ref>\d{12}))?(?:-.*)?$`, person: true },
    { text: E`^IMPS-(?<ref>\d{12})-(?<payee>[^-]+)(?:-[^-]*-X*(?<ends>\d{4}))?`, person: true },
    { text: E`^MMT/IMPS/(?<ref>\d{12})/[^/]*/(?<payee>[^/]+)`, person: true },
    { text: E`^(?:NEFT|RTGS)(?: ?[CD]R)?[-/](?:[A-Z]{4}0\w{6}[-/])?(?:(?<ref>\w*\d{8,}\w*)[-/])?(?<payee>[^-/]+)`, person: true },
    { text: E`^(?:ACH|NACH|ECS) ?D?R?[-/ ]+(?<payee>[^-/]+)(?:[-/](?<ref>\w*\d{6,}\w*))?` },
    { text: E`^(?:POS|ECOM|VPS|IPS) (?:[\dX*]{12,19} )?(?<payee>.+)` },
    { text: E`^BIL/(?:ONL|BPAY|INFT)/(?:\w*\d+\w*/)?(?<payee>[^/]+)` },
  ],
  noise: ['upi', 'ltd', 'limited', 'pvt', 'private', 'india', 'payment', 'payments', 'bank', 'the', 'and', 'com', 'www', 'pos', 'neft', 'imps', 'transfer', 'bill', 'order', 'online', 'services', 'retail', 'technologies', 'mumbai', 'delhi', 'bengaluru', 'bangalore'],
  cards: ['card', 'कार्ड'],
  shops: [
    ...['swiggy', 'zomato', 'bigbasket', 'blinkit', 'zepto', 'blue tokai', 'third wave', 'dmart', 'nature basket', 'chaayos', 'dominos'].map((word) => ({ word, line: 'food' as const })),
    ...['uber', 'ola cabs', 'rapido', 'metro', 'irctc', 'indigo', 'fastag', 'redbus', 'makemytrip'].map((word) => ({ word, line: 'travel' as const })),
    ...['airtel', 'jio', 'bescom', 'tata power', 'hotstar', 'netflix', 'spotify', 'act fibernet', 'indane', 'vi postpaid'].map((word) => ({ word, line: 'bills' as const })),
    ...['zara', 'myntra', 'amazon', 'flipkart', 'nykaa', 'ikea', 'decathlon', 'croma'].map((word) => ({ word, line: 'shopping' as const })),
    ...['bookmyshow', 'pvr', 'inox'].map((word) => ({ word, line: 'outings' as const })),
    ...['lic of', 'hdfc ergo', 'star health', 'acko'].map((word) => ({ word, line: 'insurance' as const })),
    ...['apollo pharmacy', 'pharmeasy', 'netmeds', 'practo'].map((word) => ({ word, line: 'health' as const })),
  ],
  // Old and new domains both: banks moved to .bank.in in 2025. The domain that signs the mail is what counts, never the name it shows.
  issuers: [
    { id: 'hdfc', name: 'HDFC', words: ['hdfc bank'], signers: ['hdfcbank.net', 'hdfcbank.com', 'hdfcbank.bank.in', 'hdfc.bank.in'] },
    { id: 'icici', name: 'ICICI', words: ['icici bank'], signers: ['icicibank.com', 'icici.bank.in'] },
    { id: 'axis', name: 'Axis', words: ['axis bank'], signers: ['axisbank.com', 'axis.bank.in'] },
    { id: 'sbicard', name: 'SBI Card', words: ['sbi card'], signers: ['sbicard.com'] },
    { id: 'sbi', name: 'SBI', words: ['state bank of india'], signers: ['sbi.co.in', 'sbi.bank.in'] },
    { id: 'kotak', name: 'Kotak', words: ['kotak mahindra'], signers: ['kotak.com', 'kotak.bank.in'] },
    { id: 'yes', name: 'Yes Bank', words: ['yes bank'], signers: ['yesbank.in', 'yes.bank.in'] },
  ],
  mails: [
    { id: 'hdfc.upi.out', issuer: 'hdfc', what: 'entry', way: 'out', seen: false, text: E`{A} (?:has been|is) debited from (?:your )?account (?:ending )?(?<ends>[*X\d]+) (?:to|towards) VPA \S+ \(?(?<payee>.+?)\)? on ${DAY}\b.*?${REF}` },
    { id: 'hdfc.upi.in', issuer: 'hdfc', what: 'entry', way: 'in', seen: false, text: E`{A} (?:has been|is) (?:successfully )?credited to (?:your )?account (?<ends>[*X\d]+) (?:from|by) VPA \S+ (?<payee>.+?) on ${DAY}\b.*?${REF}` },
    { id: 'hdfc.card.out', issuer: 'hdfc', what: 'entry', way: 'out', on: 'card', seen: false, text: E`{A} (?:is|has been) debited from your HDFC Bank Credit Card ending (?<ends>\d{4}) (?:towards|at) (?<payee>.+?) on ${DAY} at ${TIME}` },
    { id: 'hdfc.debit.out', issuer: 'hdfc', what: 'entry', way: 'out', seen: false, text: E`{A} (?:is|has been) debited from your HDFC Bank Debit Card ending \d{4} (?:towards|at) (?<payee>.+?) on ${DAY} at ${TIME}` },
    { id: 'hdfc.card.back', issuer: 'hdfc', what: 'entry', way: 'in', on: 'card', kind: 'refund', seen: false, text: E`transaction reversal of {A} has been initiated to your HDFC Bank Credit Card ending (?<ends>\d{4})\. From Merchant ?: ?(?<payee>.+?) Date Time ?: ?${DAY} at ${TIME}` },
    { id: 'icici.card.out', issuer: 'icici', what: 'entry', way: 'out', on: 'card', seen: false, text: E`ICICI Bank Credit Card (?<ends>[X\d]+) has been used for a transaction of {A} on ${DAY} at ${TIME}(?::\d\d)?\. Info: (?<payee>.+?)\. The Available` },
    { id: 'icici.card.paid', issuer: 'icici', what: 'entry', way: 'in', on: 'card', kind: 'card-payment', seen: false, text: E`received payment of {A} on your ICICI Bank Credit Card account (?<ends>[X\d]+) on ${DAY}` },
    { id: 'axis.upi.out', issuer: 'axis', what: 'entry', way: 'out', seen: false, text: E`Amount Debited: {A} Account Number: (?<ends>[X\d]+) Date & Time: ${DAY}, ${TIME} IST Transaction Info: UPI/P2[MA]/(?<ref>\d{12})/(?<payee>.+?)(?: If this|$)` },
    { id: 'sbicard.out', issuer: 'sbicard', what: 'entry', way: 'out', on: 'card', seen: false, text: E`{A} spent on your SBI Credit Card ending (?<ends>\d{4}) at (?<payee>.+?) on ${DAY}` },
    { id: 'yes.out', issuer: 'yes', what: 'entry', way: 'out', seen: false, text: E`An amount of {A} has been debited to your A/C\. No\. (?<ends>[X\d]+) on ${DAY} ${TIME}(?::\d\d)? on account of (?<payee>.+?) Available Balance` },
    // Not money that moved. Something is committed, so it can be drawn below now.
    { id: 'mandate', issuer: '*', what: 'coming', way: 'out', seen: false, text: E`{A} (?:towards|to|for) (?<payee>.+?) will be debited (?:from|to) your (?:.*? )??(?<on>Credit Card |Card |)(?:.*? )??(?<ends>[X*]*\d{4}) on ${DAY}` },
    { id: 'bill.card', issuer: '*', what: 'bill', way: 'out', on: 'card', seen: false, text: E`(?:Card (?:ending|number|no\.?) ?(?<ends>[X*\d ]+).*?)?Total Amount Due:? {A}.*?Payment Due Date:? ${DAY}` },
  ],
  refuse: [
    { why: 'code', text: E`\b(?:\d{4,8} is (?:the|your) (?:OTP|one[- ]time)|your OTP is|OTP for|one[- ]time password)` },
    { why: 'failed', text: E`\b(?:declined|was not successful|unsuccessful|has failed|could not be processed)\b` },
    { why: 'asked', text: E`\b(?:has requested|is requesting|requested money|collect request)\b` },
    { why: 'offer', text: E`\b(?:pre-?approved|get up to|apply now|limited period offer)\b` },
  ],
  verbs: { out: ['debited', 'spent', 'paid', 'withdrawn', 'used for', 'charged'], in: ['credited', 'received', 'refunded', 'reversed'] },
  figures: ['available', 'limit', 'balance', 'minimum', 'outstanding'],
  passwords: ['N4 DD MM', 'n4 DD MM', 'CUST', 'DD MM YYYY', 'PAN', 'M5 DD MM YY', 'N4 CARD', 'n4 CARD', 'DD MM YYYY CARD', 'CARD DD MM', 'DD MM CARD', 'DD MM', 'MM YYYY', 'DD MM YY', 'N4 DD MM YY', 'n4 DD MM YY',
    'N4 CUST', 'CUST DD MM YYYY', 'CUST @ DD MM YYYY', 'DD MM @ M4', 'MOBILE', 'ACC', 'pan', 'PAN DD MM YYYY', 'pan DD MM YYYY', 'N4 DD MM YYYY', 'n4 DD MM YYYY', 'YYYY MM DD', 'MM DD', 'N4 YYYY', 'n4 YYYY'],
};
