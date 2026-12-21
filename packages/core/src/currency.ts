// How many digits the smallest unit of a currency has. A pinned ISO 4217 table and not `Intl`: Intl gives display habits
// (0 for HUF, IDR and IQD), and a browser update could silently change what a stored whole number means (R5).
const NOT_TWO: Record<number, string> = { 0: 'BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XOF XPF', 3: 'BHD IQD JOD KWD LYD OMR TND', 4: 'CLF UYW' };
const DIGITS = new Map(Object.entries(NOT_TWO).flatMap(([d, list]) => list.split(' ').map((c) => [c, Number(d)] as const)));
export const digitsOf = (currency: string): number => DIGITS.get(currency) ?? 2;
/** Units that are money are ISO codes; everything else a line can count is lower case. */
export const isMoney = (unit: string | undefined): unit is string => !!unit && /^[A-Z]{3}$/.test(unit);
