// What a country calls its shops, for a payment that was said. It is data, and the code knows none of it.
/** `noise`: words that say nothing about who was paid. `shops`: well-known ones, by a word in their name. */
export interface SaidPack { country: string; unit: string; noise: string[]; shops: { word: string; name?: string; line: LineId }[]; issuers: { id: string; name: string; words: string[]; signers: string[] }[] }

/** The spending lines Vidura starts with. A line is a record like any other, so a person can make more. */
export const LINES = { food: 'Food', travel: 'Travel', bills: 'Bills', shopping: 'Shopping', rent: 'Rent', outings: 'Outings', insurance: 'Insurance', health: 'Health', gift: 'Gift', charges: 'Bank charges', cashback: 'Cashback', unsorted: 'Not sorted yet' } as const;
export type LineId = keyof typeof LINES;
