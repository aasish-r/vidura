// Where a person lives, as far as a clock and a language can tell: it settles the money a bare "400" is in and whom the care page names.
// The clock comes first. Many phones in India are set to American English.
import { homeUnit, type Store } from '@vidura/core';
import { packs, type Pack } from '@vidura/money';

const ZONES: Record<string, string> = {
  'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Asia/Karachi': 'PK', 'Asia/Dhaka': 'BD', 'Asia/Colombo': 'LK', 'Asia/Kathmandu': 'NP', 'Asia/Katmandu': 'NP', 'Asia/Dubai': 'AE', 'Asia/Singapore': 'SG', 'Asia/Tokyo': 'JP', 'Asia/Jakarta': 'ID', 'Asia/Manila': 'PH', 'Asia/Kuala_Lumpur': 'MY', 'Africa/Lagos': 'NG', 'Africa/Johannesburg': 'ZA', 'America/Mexico_City': 'MX', 'Europe/Zurich': 'CH', 'Europe/Istanbul': 'TR', 'Africa/Nairobi': 'KE', 'America/Sao_Paulo': 'BR', 'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU', 'America/Toronto': 'CA', 'America/Vancouver': 'CA',
  'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US', 'America/Phoenix': 'US',
  'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Europe/Berlin': 'DE', 'Europe/Paris': 'FR', 'Europe/Madrid': 'ES', 'Europe/Rome': 'IT', 'Europe/Amsterdam': 'NL', 'Europe/Lisbon': 'PT', 'Europe/Vienna': 'AT', 'Europe/Brussels': 'BE', 'Europe/Helsinki': 'FI',
};
const MONEY: Record<string, string> = { IN: 'INR', PK: 'PKR', BD: 'BDT', LK: 'LKR', NP: 'NPR', AE: 'AED', SG: 'SGD', JP: 'JPY', KE: 'KES', BR: 'BRL', AU: 'AUD', CA: 'CAD', US: 'USD', GB: 'GBP', ID: 'IDR', PH: 'PHP', MY: 'MYR', NG: 'NGN', ZA: 'ZAR', MX: 'MXN', CH: 'CHF', TR: 'TRY' }, EURO = new Set(['IE', 'DE', 'FR', 'ES', 'IT', 'NL', 'PT', 'AT', 'BE', 'FI']);

export const countryOf = (locale: string, zone: string): string => ZONES[zone] ?? /-([A-Z]{2})\b/.exec(locale)?.[1] ?? '';
/** The currency of the account they use, and before there is one, of the country they are in. */
export function currencyOf(s: Store, locale: string, zone: string): string {
  const held = homeUnit(s); if (held) return held;
  const country = countryOf(locale, zone); return MONEY[country] ?? (EURO.has(country) ? 'EUR' : 'USD');
}
/** Is a dinner some tens there, and not some hundreds? By the money of the country, as above. */
const TENS = new Set(['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'NZD', 'SGD', 'CHF']);
export const inTens = (country: string): boolean => TENS.has(MONEY[country] ?? (EURO.has(country) ? 'EUR' : 'USD'));
/** The words of a country about money. Without a pack the lines are the same and no shop is known. */
export const packOf = (unit: string): Pack => Object.values(packs).find((p) => p.unit === unit) ?? { ...packs.IN, country: '', unit, shops: [], issuers: [], mails: [] };
