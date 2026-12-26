// Where a person lives, as far as a clock and a language can tell: it settles the money a bare "400" is in and whom the care page names.
// The clock comes first. Many phones in India are set to American English.
import { MONEY_RESTS, homeUnit, type Store } from '@vidura/core';
import { saidPacks, type SaidPack } from '@vidura/money';

const ZONES: Record<string, string> = {
  'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Asia/Karachi': 'PK', 'Asia/Dhaka': 'BD', 'Asia/Colombo': 'LK', 'Asia/Kathmandu': 'NP', 'Asia/Katmandu': 'NP', 'Asia/Dubai': 'AE', 'Asia/Singapore': 'SG', 'Asia/Tokyo': 'JP', 'Asia/Jakarta': 'ID', 'Asia/Manila': 'PH', 'Asia/Kuala_Lumpur': 'MY', 'Africa/Lagos': 'NG', 'Africa/Johannesburg': 'ZA', 'America/Mexico_City': 'MX', 'Europe/Zurich': 'CH', 'Europe/Istanbul': 'TR', 'Africa/Nairobi': 'KE', 'America/Sao_Paulo': 'BR', 'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU', 'America/Toronto': 'CA', 'America/Vancouver': 'CA',
  'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US', 'America/Phoenix': 'US',
  'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Europe/Berlin': 'DE', 'Europe/Paris': 'FR', 'Europe/Madrid': 'ES', 'Europe/Rome': 'IT', 'Europe/Amsterdam': 'NL', 'Europe/Lisbon': 'PT', 'Europe/Vienna': 'AT', 'Europe/Brussels': 'BE', 'Europe/Helsinki': 'FI',
};
const MONEY: Record<string, string> = { IN: 'INR', PK: 'PKR', BD: 'BDT', LK: 'LKR', NP: 'NPR', AE: 'AED', SG: 'SGD', JP: 'JPY', KE: 'KES', BR: 'BRL', AU: 'AUD', CA: 'CAD', US: 'USD', GB: 'GBP', ID: 'IDR', PH: 'PHP', MY: 'MYR', NG: 'NGN', ZA: 'ZAR', MX: 'MXN', CH: 'CHF', TR: 'TRY' }, EURO = new Set(['IE', 'DE', 'FR', 'ES', 'IT', 'NL', 'PT', 'AT', 'BE', 'FI']);

export const countryOf = (locale: string, zone: string): string => ZONES[zone] ?? /-([A-Z]{2})\b/.exec(locale)?.[1] ?? '';
/** Where a phone stands, for the countries whose numbers are in care.ts: every zone they have. `EU`: each country of the union, and Switzerland, which the same page names. */
const NEAR: Record<string, RegExp> = Object.fromEntries(Object.entries({
  IN: 'Asia/(?:Kolkata|Calcutta)', GB: 'Europe/(?:London|Belfast)|GB', IE: 'Europe/Dublin|Eire', SG: '(?:Asia/)?Singapore', AE: 'Asia/Dubai', AU: 'Australia/.+', NZ: 'Pacific/(?:Auckland|Chatham)|NZ|NZ-CHAT',
  US: 'US/(?!Samoa).+|Pacific/Honolulu|America/(?:New_York|Detroit|Chicago|Denver|Phoenix|Los_Angeles|Boise|Menominee|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak|Atka|Shiprock|Knox_IN|Louisville|Indianapolis|Fort_Wayne|(?:Indiana|Kentucky|North_Dakota)/.+)',
  CA: 'Canada/.+|America/(?:Toronto|Vancouver|Montreal|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Moncton|Glace_Bay|Goose_Bay|Blanc-Sablon|Nipigon|Thunder_Bay|Iqaluit|Pangnirtung|Atikokan|Coral_Harbour|Rainy_River|Resolute|Rankin_Inlet|Swift_Current|Cambridge_Bay|Yellowknife|Inuvik|Creston|Dawson_Creek|Fort_Nelson|Whitehorse|Dawson)',
  ES: 'Europe/Madrid|Atlantic/Canary|Africa/Ceuta', MX: 'Mexico/.+|America/(?:Mexico_City|Cancun|Merida|Monterrey|Matamoros|Chihuahua|Ciudad_Juarez|Ojinaga|Mazatlan|Bahia_Banderas|Hermosillo|Tijuana|Ensenada|Santa_Isabel)',
  EU: 'Europe/(?:Amsterdam|Athens|Berlin|Busingen|Bratislava|Brussels|Bucharest|Budapest|Copenhagen|Helsinki|Lisbon|Ljubljana|Luxembourg|Malta|Mariehamn|Paris|Prague|Riga|Rome|Sofia|Stockholm|Tallinn|Vienna|Vilnius|Warsaw|Zagreb|Zurich)|(?:Asia|Europe)/Nicosia|Asia/Famagusta|Atlantic/(?:Madeira|Azores)|Portugal|Poland',
  BR: 'Brazil/.+|America/(?:Sao_Paulo|Noronha|Belem|Fortaleza|Recife|Araguaina|Maceio|Bahia|Campo_Grande|Cuiaba|Santarem|Porto_Velho|Boa_Vista|Manaus|Eirunepe|Rio_Branco|Porto_Acre)',
}).map(([c, z]) => [c, new RegExp(`^(?:${z})$`)]));
/** The country whose emergency number counts: the clock alone says it, and the language only where the clock names no place (UTC). A place that is not listed is no country at all: a phone from India in Oslo is not told 112 because it is from India. */
export const nearby = (locale: string, zone: string): string => Object.keys(NEAR).find((c) => NEAR[c].test(zone)) ?? (!zone.includes('/') || zone.startsWith('Etc/') ? countryOf(locale, zone) : '');
/** The currency of the account they use, and before there is one, of the country they are in. */
export function currencyOf(s: Store, locale: string, zone: string): string {
  // Money for a plan in another currency ("200 dollars on the website") says nothing about what a bare "500" means the next time (packages/core/src/resting.ts).
  const first = s.find('account')?.line?.unit, held = MONEY_RESTS ? first ?? s.things('line').filter((t) => t.line!.kind === 'account' && !t.with).sort((x, y) => ((x.made ?? '9') + x.id < (y.made ?? '9') + y.id ? -1 : 1))[0]?.line?.unit : homeUnit(s); if (held) return held;
  const country = countryOf(locale, zone); return MONEY[country] ?? (EURO.has(country) ? 'EUR' : 'USD');
}
/** Is a dinner some tens there, and not some hundreds? By the money of the country, as above. */
const TENS = new Set(['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'NZD', 'SGD', 'CHF']);
export const inTens = (country: string): boolean => TENS.has(MONEY[country] ?? (EURO.has(country) ? 'EUR' : 'USD'));
/** The words of a country about money. Without a pack the lines are the same and no shop is known. */
export const packOf = (unit: string): SaidPack => Object.values(saidPacks).find((p) => p.unit === unit) ?? { country: '', unit, noise: saidPacks.IN_SAID.noise, shops: [], issuers: [] };
