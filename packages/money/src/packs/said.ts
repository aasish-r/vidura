// What a payment that was only said needs of a country: its well-known shops and its banks by name. It is all of a pack that an opening fetches.
// Everything about a bank's own papers and mails stands in in.ts and de.ts, which come when one is handed over.
import type { SaidPack } from '../pack.ts';

export const IN_SAID: SaidPack = {
  country: 'IN', unit: 'INR',
  noise: ['upi', 'ltd', 'limited', 'pvt', 'private', 'india', 'payment', 'payments', 'bank', 'the', 'and', 'com', 'www', 'pos', 'neft', 'imps', 'transfer', 'bill', 'order', 'online', 'services', 'retail', 'technologies', 'mumbai', 'delhi', 'bengaluru', 'bangalore'],
  shops: [
    ...['swiggy', 'zomato', 'bigbasket', 'blinkit', 'zepto', 'blue tokai', 'third wave', 'dmart', 'nature basket', 'chaayos', 'dominos', 'kirana', 'supermarket', 'vegetables', 'bakery', 'restaurant', 'cafe', 'chai'].map((word) => ({ word, line: 'food' as const })),
    ...['uber', 'ola cabs', 'rapido', 'metro', 'irctc', 'indigo', 'fastag', 'redbus', 'makemytrip', 'petrol', 'fuel'].map((word) => ({ word, line: 'travel' as const })),
    ...['airtel', 'jio', 'bescom', 'tata power', 'hotstar', 'netflix', 'spotify', 'act fibernet', 'indane', 'vi postpaid'].map((word) => ({ word, line: 'bills' as const })),
    ...['zara', 'myntra', 'amazon', 'flipkart', 'nykaa', 'ikea', 'decathlon', 'croma'].map((word) => ({ word, line: 'shopping' as const })),
    ...['bookmyshow', 'pvr', 'inox'].map((word) => ({ word, line: 'outings' as const })),
    ...['lic of', 'hdfc ergo', 'star health', 'acko', 'insurance'].map((word) => ({ word, line: 'insurance' as const })),
    ...['apollo pharmacy', 'pharmeasy', 'netmeds', 'practo', 'pharmacy', 'chemist'].map((word) => ({ word, line: 'health' as const })),
  ],
  issuers: [
    { id: 'hdfc', name: 'HDFC', words: ['hdfc bank'] },
    { id: 'icici', name: 'ICICI', words: ['icici bank'] },
    { id: 'axis', name: 'Axis', words: ['axis bank'] },
    { id: 'sbicard', name: 'SBI Card', words: ['sbi card'] },
    { id: 'sbi', name: 'SBI', words: ['state bank of india'] },
    { id: 'kotak', name: 'Kotak', words: ['kotak mahindra'] },
    { id: 'yes', name: 'Yes Bank', words: ['yes bank'] },
  ],
};

export const DE_SAID: SaidPack = {
  country: 'DE', unit: 'EUR',
  noise: ['gmbh', 'co', 'kg', 'ag', 'sagt', 'danke', 'filiale', 'sepa'],
  shops: [...['rewe', 'edeka', 'lidl', 'aldi'].map((word) => ({ word, line: 'food' as const })), ...['deutsche bahn', 'db vertrieb', 'bvg'].map((word) => ({ word, line: 'travel' as const })), ...['telekom', 'stadtwerke'].map((word) => ({ word, line: 'bills' as const }))],
  issuers: [],
};
