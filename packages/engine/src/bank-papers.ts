/** How the papers of a country's banks are written: columns, months, signs and the ways a payee is printed. A file of its own, fetched with the rules for a paper. A payment that was only said needs none of it (place.ts). */
import { packs, type Pack } from '@vidura/money';

/** Without a pack for that money the words are India's, which are English for the most part, and no shop, bank or mail is known. */
export const packFor = (unit: string): Pack => Object.values(packs).find((p) => p.unit === unit) ?? { ...packs.IN, country: '', unit, shops: [], issuers: [], mails: [] };
